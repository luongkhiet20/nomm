const crypto = require('crypto')
const { GraphQLError } = require('graphql')
const { User, Otp } = require('../../models')
const {
  hashPassword,
  comparePassword,
  signUserToken,
  signPublicToken,
  requireAuth,
  assertValidObjectId
} = require('../../utils/auth')

const generateOtpCode = () => String(crypto.randomInt(100000, 999999))

const hashOtp = (otp) => crypto.createHash('sha256').update(String(otp)).digest('hex')

const parseCoordinate = (value, min, max, fieldName) => {
  if (value === undefined || value === null || String(value).trim() === '') {
    return null
  }
  const num = Number(value)
  if (!Number.isFinite(num) || num < min || num > max) {
    throw new GraphQLError(`Invalid ${fieldName}. Must be a number between ${min} and ${max}.`, {
      extensions: { code: 'BAD_USER_INPUT' }
    })
  }
  return num
}

const normalizeAddressText = (value = '') => String(value).trim().replace(/\s+/g, ' ').toLowerCase()

const isSameCoordinate = (a, b) => Math.abs(Number(a) - Number(b)) < 0.0001

const authResolvers = {
  Query: {
    users: async (_, __, context) => {
      requireAuth(context, ['ADMIN'])
      return User.find().select('-password').lean()
    },

    profile: async (_, __, context) => {
      requireAuth(context)
      const user = await User.findById(context.userId).select('-password').lean()
      if (!user) {
        throw new GraphQLError('User not found', { extensions: { code: 'UNAUTHENTICATED' } })
      }
      return user
    }
  },

  Mutation: {
    metricsGeneral: async (_, __, context) => {
      const { token, expiryIso } = signPublicToken(context.nonce || '')
      return {
        excellence: 'ok',
        topgun: 'ok',
        experience: token,
        skydiver: 'ok',
        rider: 'ok',
        haha: 'ok',
        hehe: expiryIso,
        huhu: 'ok',
        yoyo: 'ok',
        turu: 'ok'
      }
    },

    emailExist: async (_, { email }) => {
      if (!email) return false
      const exists = await User.exists({ email: email.trim().toLowerCase() })
      return Boolean(exists)
    },

    phoneExist: async (_, { phone }) => {
      if (!phone) return false
      const exists = await User.exists({ phone: phone.trim() })
      return Boolean(exists)
    },

    createUser: async (_, { userInput }) => {
      const normalizedEmail = userInput.email ? userInput.email.trim().toLowerCase() : null
      if (normalizedEmail) {
        const existing = await User.findOne({ email: normalizedEmail })
        if (existing) {
          throw new GraphQLError('Email already registered', {
            extensions: { code: 'BAD_USER_INPUT' }
          })
        }
      }

      const passwordHash = userInput.password ? await hashPassword(userInput.password) : undefined

      const user = await User.create({
        name: userInput.name || '',
        email: normalizedEmail || undefined,
        phone: userInput.phone ? userInput.phone.trim() : undefined,
        password: passwordHash,
        notificationToken: userInput.notificationToken || null,
        appleId: userInput.appleId || undefined,
        emailIsVerified: Boolean(userInput.emailIsVerified),
        phoneIsVerified: Boolean(userInput.isPhoneExists),
        userType: userInput.appleId ? 'apple' : 'default',
        isActive: true
      })

      const { token, tokenExpiration } = signUserToken({
        userId: user._id,
        email: user.email,
        role: 'CUSTOMER'
      })

      return {
        userId: user._id,
        token,
        tokenExpiration,
        isActive: user.isActive,
        name: user.name,
        email: user.email,
        phone: user.phone,
        isNewUser: true
      }
    },

    login: async (_, { email, password, type, appleId, name, notificationToken }) => {
      const normalizedEmail = email ? email.trim().toLowerCase() : null
      let user = null
      let isNewUser = false

      if (type === 'apple' && appleId) {
        user = await User.findOne({ appleId })
        if (!user && normalizedEmail) {
          user = await User.findOne({ email: normalizedEmail })
        }
        if (!user) {
          user = await User.create({
            appleId,
            email: normalizedEmail || undefined,
            name: name || 'Apple User',
            userType: 'apple',
            emailIsVerified: true,
            isActive: true,
            notificationToken: notificationToken || null
          })
          isNewUser = true
        }
      } else if (type === 'google' && normalizedEmail) {
        user = await User.findOne({ email: normalizedEmail })
        if (!user) {
          user = await User.create({
            email: normalizedEmail,
            name: name || 'Google User',
            userType: 'google',
            emailIsVerified: true,
            isActive: true,
            notificationToken: notificationToken || null
          })
          isNewUser = true
        }
      } else {
        if (!normalizedEmail || !password) {
          throw new GraphQLError('Email and password are required', {
            extensions: { code: 'BAD_USER_INPUT' }
          })
        }
        user = await User.findOne({ email: normalizedEmail }).select('+password')
        if (!user || !user.password) {
          throw new GraphQLError('Invalid credentials', {
            extensions: { code: 'UNAUTHENTICATED' }
          })
        }
        const valid = await comparePassword(password, user.password)
        if (!valid) {
          throw new GraphQLError('Invalid credentials', {
            extensions: { code: 'UNAUTHENTICATED' }
          })
        }
      }

      if (!user.isActive) {
        throw new GraphQLError('Account is deactivated', {
          extensions: { code: 'FORBIDDEN' }
        })
      }

      if (notificationToken) {
        user.notificationToken = notificationToken
        await user.save()
      }

      const { token, tokenExpiration } = signUserToken({
        userId: user._id,
        email: user.email,
        role: 'CUSTOMER'
      })

      return {
        userId: user._id,
        token,
        tokenExpiration,
        isActive: user.isActive,
        name: user.name,
        email: user.email,
        phone: user.phone,
        isNewUser
      }
    },

    updateUser: async (_, { updateUserInput }, context) => {
      requireAuth(context)
      const updateFields = { name: updateUserInput.name }
      if (typeof updateUserInput.phone === 'string') updateFields.phone = updateUserInput.phone
      if (typeof updateUserInput.phoneIsVerified === 'boolean') {
        updateFields.phoneIsVerified = updateUserInput.phoneIsVerified
      }
      if (typeof updateUserInput.emailIsVerified === 'boolean') {
        updateFields.emailIsVerified = updateUserInput.emailIsVerified
      }
      return User.findByIdAndUpdate(context.userId, updateFields, {
        new: true,
        runValidators: true
      }).select('-password')
    },

    changePassword: async (_, { oldPassword, newPassword }, context) => {
      requireAuth(context)
      const user = await User.findById(context.userId).select('+password')
      if (!user) {
        throw new GraphQLError('User not found', { extensions: { code: 'UNAUTHENTICATED' } })
      }
      const valid = await comparePassword(oldPassword, user.password)
      if (!valid) {
        throw new GraphQLError('Current password is incorrect', {
          extensions: { code: 'BAD_USER_INPUT' }
        })
      }
      user.password = await hashPassword(newPassword)
      await user.save()
      return true
    },

    sendOtpToEmail: async (_, { email }) => {
      const normalized = email.trim().toLowerCase()
      const otp = generateOtpCode()
      await Otp.deleteMany({ email: normalized })
      await Otp.create({
        email: normalized,
        otpHash: hashOtp(otp),
        expiresAt: new Date(Date.now() + 10 * 60 * 1000)
      })
      return { result: true }
    },

    sendOtpToPhoneNumber: async (_, { phone }) => {
      const normalized = phone.trim()
      const otp = generateOtpCode()
      await Otp.deleteMany({ phone: normalized })
      await Otp.create({
        phone: normalized,
        otpHash: hashOtp(otp),
        expiresAt: new Date(Date.now() + 10 * 60 * 1000)
      })
      return { result: true }
    },

    verifyOtp: async (_, { otp, email, phone }) => {
      const query = email
        ? { email: email.trim().toLowerCase() }
        : { phone: (phone || '').trim() }
      const record = await Otp.findOne(query).select('+otpHash')
      if (!record || record.expiresAt < new Date()) {
        return { result: false }
      }
      const matched = record.otpHash === hashOtp(otp)
      if (matched) {
        await Otp.deleteOne({ _id: record._id })
      }
      return { result: matched }
    },

    forgotPassword: async (_, { email }) => {
      const normalized = email.trim().toLowerCase()
      const user = await User.findOne({ email: normalized })
      if (user) {
        const otp = generateOtpCode()
        await Otp.deleteMany({ email: normalized })
        await Otp.create({
          email: normalized,
          otpHash: hashOtp(otp),
          expiresAt: new Date(Date.now() + 10 * 60 * 1000)
        })
      }
      // Always return true to prevent email enumeration
      return { result: true }
    },

    resetPassword: async (_, { password, email, otp }) => {
      const normalized = email.trim().toLowerCase()
      const record = await Otp.findOne({ email: normalized }).select('+otpHash')
      if (!record || record.expiresAt < new Date() || record.otpHash !== hashOtp(otp)) {
        throw new GraphQLError('Invalid or expired OTP', {
          extensions: { code: 'BAD_USER_INPUT' }
        })
      }
      const user = await User.findOne({ email: normalized })
      if (!user) {
        throw new GraphQLError('User not found', { extensions: { code: 'BAD_USER_INPUT' } })
      }
      user.password = await hashPassword(password)
      await user.save()
      await Otp.deleteOne({ _id: record._id })
      return { result: true }
    },

    Deactivate: async (_, { isActive, email }, context) => {
      requireAuth(context)
      const user = await User.findById(context.userId)
      if (!user) {
        throw new GraphQLError('User not found', { extensions: { code: 'UNAUTHENTICATED' } })
      }
      if (context.role !== 'ADMIN' && user.email !== email.trim().toLowerCase()) {
        throw new GraphQLError('You can only modify your own account status', {
          extensions: { code: 'FORBIDDEN' }
        })
      }
      user.isActive = isActive
      await user.save()
      return user
    },

    pushToken: async (_, { token }, context) => {
      requireAuth(context)
      return User.findByIdAndUpdate(
        context.userId,
        { notificationToken: token || null },
        { new: true }
      ).select('-password')
    },

    updateNotificationStatus: async (_, { offerNotification, orderNotification }, context) => {
      requireAuth(context)
      return User.findByIdAndUpdate(
        context.userId,
        {
          isOfferNotification: offerNotification,
          isOrderNotification: orderNotification
        },
        { new: true }
      ).select('-password')
    },

    createAddress: async (_, { addressInput }, context) => {
      requireAuth(context)
      if (!addressInput || typeof addressInput !== 'object') {
        throw new GraphQLError('Address input is required', {
          extensions: { code: 'BAD_USER_INPUT' }
        })
      }

      const deliveryAddress = String(addressInput.deliveryAddress || '').trim()
      if (!deliveryAddress) {
        throw new GraphQLError('Delivery address is required', {
          extensions: { code: 'BAD_USER_INPUT' }
        })
      }
      if (deliveryAddress.length > 500) {
        throw new GraphQLError('Delivery address is too long (max 500 characters)', {
          extensions: { code: 'BAD_USER_INPUT' }
        })
      }

      const label = String(addressInput.label || 'Home').trim().slice(0, 50) || 'Home'
      const details = String(addressInput.details || '').trim().slice(0, 300)

      const parsedLng = parseCoordinate(addressInput.longitude, -180, 180, 'longitude')
      const parsedLat = parseCoordinate(addressInput.latitude, -90, 90, 'latitude')
      if ((parsedLng === null) !== (parsedLat === null)) {
        throw new GraphQLError('Both latitude and longitude must be provided together', {
          extensions: { code: 'BAD_USER_INPUT' }
        })
      }
      const coordinates = parsedLng !== null && parsedLat !== null ? [parsedLng, parsedLat] : [0, 0]

      const user = await User.findById(context.userId)
      if (!user) throw new GraphQLError('User not found', { extensions: { code: 'UNAUTHENTICATED' } })

      const normAddr = normalizeAddressText(deliveryAddress)
      const normLabel = normalizeAddressText(label)
      const normDetails = normalizeAddressText(details)

      const existingDuplicate = user.addresses.find((a) => {
        const coords = a.location?.coordinates || [0, 0]
        return (
          normalizeAddressText(a.deliveryAddress) === normAddr &&
          normalizeAddressText(a.label) === normLabel &&
          normalizeAddressText(a.details) === normDetails &&
          isSameCoordinate(coords[0], coordinates[0]) &&
          isSameCoordinate(coords[1], coordinates[1])
        )
      })

      user.addresses.forEach((a) => {
        a.selected = false
      })

      if (existingDuplicate) {
        existingDuplicate.selected = true
      } else {
        user.addresses.push({
          label,
          deliveryAddress,
          details,
          location: {
            type: 'Point',
            coordinates
          },
          selected: true
        })
      }

      try {
        await user.save()
      } catch (err) {
        if (err.name === 'ValidationError' || err.name === 'CastError') {
          throw new GraphQLError(err.message || 'Invalid address data', {
            extensions: { code: 'BAD_USER_INPUT' }
          })
        }
        throw err
      }
      return user
    },

    editAddress: async (_, { addressInput }, context) => {
      requireAuth(context)
      if (!addressInput || typeof addressInput !== 'object') {
        throw new GraphQLError('Address input is required', {
          extensions: { code: 'BAD_USER_INPUT' }
        })
      }
      assertValidObjectId(addressInput._id, 'address ID')

      const user = await User.findById(context.userId)
      if (!user) throw new GraphQLError('User not found', { extensions: { code: 'UNAUTHENTICATED' } })

      const addr = user.addresses.id(addressInput._id)
      if (!addr) {
        throw new GraphQLError('Address not found', { extensions: { code: 'BAD_USER_INPUT' } })
      }

      if (addressInput.deliveryAddress !== undefined) {
        const deliveryAddress = String(addressInput.deliveryAddress || '').trim()
        if (!deliveryAddress) {
          throw new GraphQLError('Delivery address is required', {
            extensions: { code: 'BAD_USER_INPUT' }
          })
        }
        if (deliveryAddress.length > 500) {
          throw new GraphQLError('Delivery address is too long (max 500 characters)', {
            extensions: { code: 'BAD_USER_INPUT' }
          })
        }
        addr.deliveryAddress = deliveryAddress
      }

      if (addressInput.label !== undefined) {
        const label = String(addressInput.label || '').trim().slice(0, 50)
        if (label) addr.label = label
      }

      if (addressInput.details !== undefined) {
        addr.details = String(addressInput.details || '').trim().slice(0, 300)
      }

      if (addressInput.longitude !== undefined || addressInput.latitude !== undefined) {
        const parsedLng = parseCoordinate(addressInput.longitude, -180, 180, 'longitude')
        const parsedLat = parseCoordinate(addressInput.latitude, -90, 90, 'latitude')
        if (parsedLng === null || parsedLat === null) {
          throw new GraphQLError('Both latitude and longitude must be valid numbers', {
            extensions: { code: 'BAD_USER_INPUT' }
          })
        }
        addr.location = {
          type: 'Point',
          coordinates: [parsedLng, parsedLat]
        }
      }

      user.addresses.forEach((a) => {
        a.selected = String(a._id) === String(addr._id)
      })

      try {
        await user.save()
      } catch (err) {
        if (err.name === 'ValidationError' || err.name === 'CastError') {
          throw new GraphQLError(err.message || 'Invalid address data', {
            extensions: { code: 'BAD_USER_INPUT' }
          })
        }
        throw err
      }
      return user
    },

    deleteAddress: async (_, { id }, context) => {
      requireAuth(context)
      assertValidObjectId(id, 'address ID')
      const user = await User.findById(context.userId)
      if (!user) throw new GraphQLError('User not found', { extensions: { code: 'UNAUTHENTICATED' } })

      user.addresses = user.addresses.filter((a) => String(a._id) !== String(id))
      await user.save()
      return user
    },

    deleteBulkAddresses: async (_, { ids }, context) => {
      requireAuth(context)
      const idSet = new Set(ids.map((id) => assertValidObjectId(id, 'address ID')))
      const user = await User.findById(context.userId)
      if (!user) throw new GraphQLError('User not found', { extensions: { code: 'UNAUTHENTICATED' } })

      user.addresses = user.addresses.filter((a) => !idSet.has(String(a._id)))
      await user.save()
      return user
    },

    selectAddress: async (_, { id }, context) => {
      requireAuth(context)
      assertValidObjectId(id, 'address ID')
      const user = await User.findById(context.userId)
      if (!user) throw new GraphQLError('User not found', { extensions: { code: 'UNAUTHENTICATED' } })

      let found = false
      user.addresses.forEach((a) => {
        const match = String(a._id) === String(id)
        a.selected = match
        if (match) found = true
      })
      if (!found) {
        throw new GraphQLError('Address not found', { extensions: { code: 'BAD_USER_INPUT' } })
      }
      await user.save()
      return user
    },

    addFavourite: async (_, { id }, context) => {
      requireAuth(context)
      const restId = assertValidObjectId(id, 'restaurant ID')
      const user = await User.findById(context.userId)
      if (!user) throw new GraphQLError('User not found', { extensions: { code: 'UNAUTHENTICATED' } })

      const exists = user.favourite.some((fav) => String(fav) === restId)
      if (exists) {
        user.favourite = user.favourite.filter((fav) => String(fav) !== restId)
      } else {
        user.favourite.push(restId)
      }
      await user.save()
      return user
    }
  }
}

module.exports = authResolvers
