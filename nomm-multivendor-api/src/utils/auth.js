const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const mongoose = require('mongoose')
const { GraphQLError } = require('graphql')
const config = require('../config/env')

const BCRYPT_ROUNDS = 12

const hashPassword = async (plainText) => {
  if (!plainText || plainText.length < 6) {
    throw new GraphQLError('Password must be at least 6 characters long', {
      extensions: { code: 'BAD_USER_INPUT' }
    })
  }
  return bcrypt.hash(plainText, BCRYPT_ROUNDS)
}

const comparePassword = async (plainText, hash) => {
  if (!plainText || !hash) return false
  return bcrypt.compare(plainText, hash)
}

const signUserToken = ({ userId, email, role = 'CUSTOMER' }) => {
  const token = jwt.sign(
    { userId: String(userId), email: email || '', role },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  )
  const decoded = jwt.decode(token)
  const tokenExpiration = decoded?.exp ? decoded.exp - decoded.iat : 604800
  return { token, tokenExpiration }
}

const verifyUserToken = (token) => {
  if (!token) return null
  try {
    return jwt.verify(token, config.jwtSecret)
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return { expired: true }
    }
    return { invalid: true }
  }
}

const signPublicToken = (nonce = '') => {
  const token = jwt.sign(
    { scope: 'public', nonce },
    config.publicTokenSecret,
    { expiresIn: config.publicTokenExpiresIn }
  )
  const decoded = jwt.decode(token)
  const expiryIso = decoded?.exp
    ? new Date(decoded.exp * 1000).toISOString()
    : new Date(Date.now() + 3600 * 1000).toISOString()
  return { token, expiryIso }
}

const verifyPublicToken = (token) => {
  if (!token) return false
  try {
    const decoded = jwt.verify(token, config.publicTokenSecret)
    return decoded?.scope === 'public'
  } catch {
    return false
  }
}

const parseBearer = (headerValue = '') => {
  if (!headerValue || typeof headerValue !== 'string') return ''
  const parts = headerValue.trim().split(' ')
  if (parts.length === 2 && /^bearer$/i.test(parts[0])) {
    return parts[1]
  }
  return ''
}

const extractAuthContext = (headers = {}) => {
  const authHeader = headers.authorization || headers.Authorization || ''
  const bopHeader = headers['bop-auth'] || headers['Bop-Auth'] || ''
  const userToken = parseBearer(authHeader)
  const publicToken = parseBearer(bopHeader)

  const ctx = {
    isAuth: false,
    userId: null,
    email: null,
    role: null,
    tokenError: null,
    publicAccessValid: verifyPublicToken(publicToken)
  }

  if (userToken) {
    const decoded = verifyUserToken(userToken)
    if (decoded?.expired) {
      ctx.tokenError = 'TOKEN_EXPIRED'
    } else if (decoded?.invalid) {
      ctx.tokenError = 'INVALID_TOKEN'
    } else if (decoded?.userId) {
      ctx.isAuth = true
      ctx.userId = decoded.userId
      ctx.email = decoded.email || null
      ctx.role = decoded.role || 'CUSTOMER'
    }
  }

  return ctx
}

const requireAuth = (context, allowedRoles = null) => {
  if (context.tokenError === 'TOKEN_EXPIRED') {
    throw new GraphQLError('Session expired. Please sign in again.', {
      extensions: { code: 'TOKEN_EXPIRED' }
    })
  }
  if (context.tokenError === 'INVALID_TOKEN' || !context.isAuth || !context.userId) {
    throw new GraphQLError('Authentication required.', {
      extensions: { code: 'UNAUTHENTICATED' }
    })
  }
  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    if (!allowedRoles.includes(context.role)) {
      throw new GraphQLError('You do not have permission to perform this action.', {
        extensions: { code: 'FORBIDDEN' }
      })
    }
  }
  return context
}

const assertValidObjectId = (id, label = 'ID') => {
  if (!id || !mongoose.Types.ObjectId.isValid(String(id))) {
    throw new GraphQLError(`Invalid ${label}`, {
      extensions: { code: 'BAD_USER_INPUT' }
    })
  }
  return String(id)
}

module.exports = {
  hashPassword,
  comparePassword,
  signUserToken,
  verifyUserToken,
  signPublicToken,
  verifyPublicToken,
  extractAuthContext,
  requireAuth,
  assertValidObjectId
}
