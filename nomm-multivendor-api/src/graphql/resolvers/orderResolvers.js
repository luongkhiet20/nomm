const { GraphQLError } = require('graphql')
const { withFilter } = require('graphql-subscriptions')
const {
  Order,
  Restaurant,
  Rider,
  Review,
  Coupon,
  ChatMessage,
  SupportTicket,
  TicketMessage,
  Activity
} = require('../../models')
const { requireAuth, assertValidObjectId } = require('../../utils/auth')
const { pubsub, EVENTS } = require('../pubsub')

const ACTIVE_STATUSES = ['PENDING', 'ACCEPTED', 'ASSIGNED', 'PICKED']
const PAST_STATUSES = ['DELIVERED', 'COMPLETED', 'CANCELLED', 'CANCELLEDBYREST']

const populateOrder = (query) =>
  query
    .populate('restaurant')
    .populate('user', '_id name email phone')
    .populate('rider', '_id name email username phone image location available isActive')
    .populate('review')

const orderResolvers = {
  Query: {
    order: async (_, { id }, context) => {
      requireAuth(context)
      assertValidObjectId(id, 'order ID')
      const order = await populateOrder(Order.findById(id)).lean()
      if (!order) return null
      if (
        context.role !== 'ADMIN' &&
        String(order.user?._id || order.user) !== String(context.userId) &&
        String(order.rider?._id || order.rider) !== String(context.userId)
      ) {
        throw new GraphQLError('Access denied to this order', { extensions: { code: 'FORBIDDEN' } })
      }
      return order
    },

    orders: async (_, { offset = 0 }, context) => {
      requireAuth(context)
      return populateOrder(
        Order.find({ user: context.userId })
          .sort({ createdAt: -1 })
          .skip(Math.max(0, offset))
          .limit(30)
      ).lean()
    },

    getUsersActiveOrders: async (_, { page = 1, limit = 10, offset = 0 }, context) => {
      requireAuth(context)
      const skip = offset > 0 ? offset : (Math.max(1, page) - 1) * limit
      return populateOrder(
        Order.find({ user: context.userId, orderStatus: { $in: ACTIVE_STATUSES } })
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(Math.min(50, limit))
      ).lean()
    },

    getUsersPastOrders: async (_, { page = 1, limit = 10, offset = 0 }, context) => {
      requireAuth(context)
      const skip = offset > 0 ? offset : (Math.max(1, page) - 1) * limit
      return populateOrder(
        Order.find({ user: context.userId, orderStatus: { $in: PAST_STATUSES } })
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(Math.min(50, limit))
      ).lean()
    },

    orderTracking: async (_, { id }, context) => {
      requireAuth(context)
      assertValidObjectId(id, 'order ID')
      const order = await Order.findById(id).populate('rider').lean()
      if (!order) {
        throw new GraphQLError('Order not found', { extensions: { code: 'BAD_USER_INPUT' } })
      }
      if (
        context.role !== 'ADMIN' &&
        String(order.user) !== String(context.userId) &&
        String(order.rider?._id || '') !== String(context.userId)
      ) {
        throw new GraphQLError('Access denied', { extensions: { code: 'FORBIDDEN' } })
      }
      const coords = order.rider?.location?.coordinates
      return {
        orderId: order._id,
        status: order.orderStatus,
        riderLocation: coords
          ? {
              longitude: coords[0],
              latitude: coords[1],
              accuracy: 10,
              heading: 0,
              speed: 0,
              recordedAt: new Date().toISOString()
            }
          : null,
        eta: order.eta || null
      }
    },

    rider: async (_, { id }, context) => {
      requireAuth(context)
      if (!id) return null
      assertValidObjectId(id, 'rider ID')
      return Rider.findById(id).select('_id name phone image location available isActive').lean()
    },

    chat: async (_, { order: orderId }, context) => {
      requireAuth(context)
      assertValidObjectId(orderId, 'order ID')
      const order = await Order.findById(orderId).lean()
      if (!order) return []
      if (
        context.role !== 'ADMIN' &&
        String(order.user) !== String(context.userId) &&
        String(order.rider || '') !== String(context.userId)
      ) {
        throw new GraphQLError('Access denied to chat', { extensions: { code: 'FORBIDDEN' } })
      }
      const messages = await ChatMessage.find({ order: orderId, isActive: true })
        .sort({ createdAt: 1 })
        .lean()
      return messages.map((m) => ({
        id: m._id,
        message: m.message,
        image: m.image,
        user: m.user,
        createdAt: m.createdAt?.toISOString()
      }))
    },

    getSingleUserSupportTickets: async (_, { input }, context) => {
      requireAuth(context)
      const page = Math.max(1, input.page || 1)
      const limit = Math.min(50, Math.max(1, input.limit || 10))
      const filter = { user: context.userId }
      if (input.status) filter.status = input.status

      const [tickets, docsCount] = await Promise.all([
        SupportTicket.find(filter)
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .populate('user', '_id name email')
          .lean(),
        SupportTicket.countDocuments(filter)
      ])
      return {
        tickets,
        docsCount,
        totalPages: Math.ceil(docsCount / limit) || 1,
        currentPage: page
      }
    },

    getSingleSupportTicket: async (_, { ticketId }, context) => {
      requireAuth(context)
      assertValidObjectId(ticketId, 'ticket ID')
      const ticket = await SupportTicket.findById(ticketId)
        .populate('user', '_id name email phone')
        .lean()
      if (!ticket) return null
      if (context.role !== 'ADMIN' && String(ticket.user?._id) !== String(context.userId)) {
        throw new GraphQLError('Access denied', { extensions: { code: 'FORBIDDEN' } })
      }
      return ticket
    },

    getTicketMessages: async (_, { input }, context) => {
      requireAuth(context)
      assertValidObjectId(input.ticket, 'ticket ID')
      const ticket = await SupportTicket.findById(input.ticket).populate('user', '_id name').lean()
      if (!ticket) {
        throw new GraphQLError('Ticket not found', { extensions: { code: 'BAD_USER_INPUT' } })
      }
      if (context.role !== 'ADMIN' && String(ticket.user?._id) !== String(context.userId)) {
        throw new GraphQLError('Access denied', { extensions: { code: 'FORBIDDEN' } })
      }
      const page = Math.max(1, input.page || 1)
      const limit = Math.min(50, Math.max(1, input.limit || 20))
      const [messages, docsCount] = await Promise.all([
        TicketMessage.find({ ticket: input.ticket })
          .sort({ createdAt: 1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        TicketMessage.countDocuments({ ticket: input.ticket })
      ])
      return {
        messages,
        ticket,
        page,
        totalPages: Math.ceil(docsCount / limit) || 1,
        docsCount
      }
    }
  },

  Mutation: {
    coupon: async (_, { coupon: code, restaurantId }) => {
      assertValidObjectId(restaurantId, 'restaurant ID')
      const found = await Coupon.findOne({
        title: code.trim().toUpperCase(),
        enabled: true,
        $or: [{ restaurantId: null }, { restaurantId }]
      }).lean()
      if (!found) {
        return { coupon: null, message: 'Invalid or expired coupon', success: false }
      }
      return { coupon: found, message: 'Coupon applied', success: true }
    },

    placeOrder: async (_, args, context) => {
      requireAuth(context)
      assertValidObjectId(args.restaurant, 'restaurant ID')

      const restaurant = await Restaurant.findById(args.restaurant)
      if (!restaurant || !restaurant.isActive) {
        throw new GraphQLError('Restaurant not found or inactive', {
          extensions: { code: 'BAD_USER_INPUT' }
        })
      }

      if (!Array.isArray(args.orderInput) || args.orderInput.length === 0) {
        throw new GraphQLError('Order must contain at least one item', {
          extensions: { code: 'BAD_USER_INPUT' }
        })
      }

      const allFoods = (restaurant.categories || []).flatMap((c) => c.foods || [])
      const optionsById = new Map((restaurant.options || []).map((o) => [String(o._id), o]))
      const addonsById = new Map((restaurant.addons || []).map((a) => [String(a._id), a]))

      let itemsSubtotal = 0
      const orderItems = args.orderInput.map((item) => {
        const food = allFoods.find((f) => String(f._id) === String(item.food))
        if (!food) {
          throw new GraphQLError('One or more food items are no longer available', {
            extensions: { code: 'BAD_USER_INPUT' }
          })
        }
        const variation = (food.variations || []).find((v) => String(v._id) === String(item.variation))
        if (!variation) {
          throw new GraphQLError('Invalid food variation selected', {
            extensions: { code: 'BAD_USER_INPUT' }
          })
        }
        const qty = Math.max(1, Number(item.quantity) || 1)
        let unitPrice = Number(variation.price) || 0

        const resolvedAddons = (item.addons || []).map((addonInput) => {
          const addonDoc = addonsById.get(String(addonInput._id))
          const resolvedOptions = (addonInput.options || [])
            .map((optId) => optionsById.get(String(optId)))
            .filter(Boolean)
            .map((opt) => {
              unitPrice += Number(opt.price) || 0
              return {
                title: opt.title,
                description: opt.description || '',
                price: opt.price
              }
            })
          return {
            title: addonDoc?.title || 'Addon',
            description: addonDoc?.description || '',
            quantityMinimum: addonDoc?.quantityMinimum || 0,
            quantityMaximum: addonDoc?.quantityMaximum || 1,
            options: resolvedOptions
          }
        })

        itemsSubtotal += unitPrice * qty

        return {
          title: food.title,
          food: String(food._id),
          description: food.description || '',
          image: food.image || '',
          quantity: qty,
          variation: {
            title: variation.title,
            price: variation.price,
            discounted: variation.discounted || 0
          },
          addons: resolvedAddons,
          specialInstructions: item.specialInstructions || ''
        }
      })

      let discountAmount = 0
      if (args.couponCode) {
        const couponDoc = await Coupon.findOne({
          title: args.couponCode.trim().toUpperCase(),
          enabled: true,
          $or: [{ restaurantId: null }, { restaurantId: restaurant._id }]
        }).lean()
        if (couponDoc) {
          discountAmount = Number(((itemsSubtotal * couponDoc.discount) / 100).toFixed(2))
        }
      }

      const deliveryCharges = args.isPickedUp ? 0 : Math.max(0, Number(args.deliveryCharges) || 0)
      const tipping = Math.max(0, Number(args.tipping) || 0)
      const taxationAmount = Math.max(0, Number(args.taxationAmount) || 0)
      const orderAmount = Math.max(
        0,
        Number((itemsSubtotal - discountAmount + deliveryCharges + tipping + taxationAmount).toFixed(2))
      )

      restaurant.orderId = (restaurant.orderId || 0) + 1
      await restaurant.save()

      const displayOrderId = `${restaurant.orderPrefix || 'NOM'}-${restaurant.orderId}`
      const order = await Order.create({
        orderId: displayOrderId,
        restaurant: restaurant._id,
        user: context.userId,
        deliveryAddress: {
          deliveryAddress: args.address.deliveryAddress,
          details: args.address.details || '',
          label: args.address.label || '',
          id: args.address._id || '',
          location: {
            type: 'Point',
            coordinates: [
              Number(args.address.longitude) || 0,
              Number(args.address.latitude) || 0
            ]
          }
        },
        items: orderItems,
        paymentMethod: args.paymentMethod || 'COD',
        paymentStatus: 'PENDING',
        orderStatus: 'PENDING',
        status: 'PENDING',
        orderAmount,
        deliveryCharges,
        tipping,
        taxationAmount,
        discountAmount,
        couponCode: args.couponCode || null,
        isPickedUp: Boolean(args.isPickedUp),
        instructions: args.instructions || '',
        orderDate: args.orderDate ? new Date(args.orderDate) : new Date(),
        expectedTime: new Date(Date.now() + (restaurant.deliveryTime || 30) * 60 * 1000)
      })

      const populated = await populateOrder(Order.findById(order._id)).lean()
      await pubsub.publish(EVENTS.ORDER_STATUS_CHANGED, {
        orderStatusChanged: {
          userId: String(context.userId),
          origin: 'new',
          order: populated
        }
      })

      return populated
    },

    abortOrder: async (_, { id }, context) => {
      requireAuth(context)
      assertValidObjectId(id, 'order ID')
      const order = await Order.findById(id)
      if (!order) {
        throw new GraphQLError('Order not found', { extensions: { code: 'BAD_USER_INPUT' } })
      }
      if (context.role !== 'ADMIN' && String(order.user) !== String(context.userId)) {
        throw new GraphQLError('You can only cancel your own orders', {
          extensions: { code: 'FORBIDDEN' }
        })
      }
      if (!['PENDING', 'ACCEPTED'].includes(order.orderStatus)) {
        throw new GraphQLError('Order can no longer be cancelled', {
          extensions: { code: 'BAD_USER_INPUT' }
        })
      }
      order.orderStatus = 'CANCELLED'
      order.status = 'CANCELLED'
      order.cancelledAt = new Date()
      await order.save()

      const populated = await populateOrder(Order.findById(order._id)).lean()
      await pubsub.publish(EVENTS.SUBSCRIPTION_ORDER, { subscriptionOrder: populated })
      await pubsub.publish(EVENTS.ORDER_STATUS_CHANGED, {
        orderStatusChanged: {
          userId: String(order.user),
          origin: 'update',
          order: populated
        }
      })
      return populated
    },

    reviewOrder: async (_, { reviewInput }, context) => {
      requireAuth(context)
      assertValidObjectId(reviewInput.order, 'order ID')
      const order = await Order.findById(reviewInput.order)
      if (!order) {
        throw new GraphQLError('Order not found', { extensions: { code: 'BAD_USER_INPUT' } })
      }
      if (String(order.user) !== String(context.userId)) {
        throw new GraphQLError('You can only review your own orders', {
          extensions: { code: 'FORBIDDEN' }
        })
      }

      const review = await Review.findOneAndUpdate(
        { order: order._id },
        {
          order: order._id,
          restaurant: order.restaurant,
          user: context.userId,
          rating: Math.min(5, Math.max(1, reviewInput.rating)),
          description: reviewInput.description || '',
          isActive: true
        },
        { upsert: true, new: true }
      )

      order.review = review._id
      await order.save()

      // Recalculate restaurant rating summary
      const stats = await Review.aggregate([
        { $match: { restaurant: order.restaurant, isActive: true } },
        { $group: { _id: '$restaurant', avg: { $avg: '$rating' }, count: { $sum: 1 } } }
      ])
      if (stats[0]) {
        const avg = Number(stats[0].avg.toFixed(2))
        await Restaurant.findByIdAndUpdate(order.restaurant, {
          rating: avg,
          reviewAverage: avg,
          reviewCount: stats[0].count
        })
      }

      return populateOrder(Order.findById(order._id)).lean()
    },

    sendChatMessage: async (_, { orderId, message }, context) => {
      requireAuth(context)
      assertValidObjectId(orderId, 'order ID')
      const order = await Order.findById(orderId).lean()
      if (!order) {
        throw new GraphQLError('Order not found', { extensions: { code: 'BAD_USER_INPUT' } })
      }
      if (
        context.role !== 'ADMIN' &&
        String(order.user) !== String(context.userId) &&
        String(order.rider || '') !== String(context.userId)
      ) {
        throw new GraphQLError('Access denied to chat', { extensions: { code: 'FORBIDDEN' } })
      }
      const created = await ChatMessage.create({
        order: orderId,
        message: message.message || '',
        image: message.image || null,
        user: {
          id: String(context.userId),
          name: message.user?.name || ''
        }
      })
      const payload = {
        id: created._id,
        message: created.message,
        image: created.image,
        user: created.user,
        createdAt: created.createdAt.toISOString()
      }
      await pubsub.publish(EVENTS.SUBSCRIPTION_NEW_MESSAGE, {
        orderId: String(orderId),
        subscriptionNewMessage: payload
      })
      return { success: true, message: 'Message sent', data: payload }
    },

    uploadImageToS3: async (_, { image }, context) => {
      requireAuth(context)
      if (!image || typeof image !== 'string') {
        throw new GraphQLError('Image payload is required', {
          extensions: { code: 'BAD_USER_INPUT' }
        })
      }
      // Validate image size (max ~5MB base64)
      if (image.length > 7 * 1024 * 1024) {
        throw new GraphQLError('Image exceeds maximum allowed size (5MB)', {
          extensions: { code: 'BAD_USER_INPUT' }
        })
      }
      throw new GraphQLError(
        'Object storage (S3/R2/Cloudinary) is not configured yet. Configure S3 environment variables to enable uploads.',
        { extensions: { code: 'SERVICE_UNAVAILABLE' } }
      )
    },

    createActivity: async (_, { groupId, module: mod, screenPath, type, details }, context) => {
      await Activity.create({
        groupId,
        module: mod,
        screenPath,
        type,
        details,
        user: context.userId || null
      })
      return true
    },

    createSupportTicket: async (_, { ticketInput }, context) => {
      requireAuth(context)
      const ticket = await SupportTicket.create({
        user: context.userId,
        title: ticketInput.title,
        description: ticketInput.description,
        category: ticketInput.category || 'general',
        orderId: ticketInput.orderId || null,
        otherDetails: ticketInput.otherDetails || ''
      })
      return SupportTicket.findById(ticket._id).populate('user', '_id name email').lean()
    },

    createMessage: async (_, { messageInput }, context) => {
      requireAuth(context)
      assertValidObjectId(messageInput.ticket, 'ticket ID')
      const ticket = await SupportTicket.findById(messageInput.ticket).lean()
      if (!ticket) {
        throw new GraphQLError('Ticket not found', { extensions: { code: 'BAD_USER_INPUT' } })
      }
      if (context.role !== 'ADMIN' && String(ticket.user) !== String(context.userId)) {
        throw new GraphQLError('Access denied', { extensions: { code: 'FORBIDDEN' } })
      }
      return TicketMessage.create({
        ticket: messageInput.ticket,
        content: messageInput.content,
        senderType: context.role === 'ADMIN' ? 'admin' : 'user'
      })
    }
  },

  Subscription: {
    subscriptionOrder: {
      subscribe: withFilter(
        () => pubsub.asyncIterator([EVENTS.SUBSCRIPTION_ORDER]),
        (payload, variables) => String(payload?.subscriptionOrder?._id) === String(variables.id)
      )
    },
    subscriptionOrderTracking: {
      subscribe: withFilter(
        () => pubsub.asyncIterator([EVENTS.SUBSCRIPTION_ORDER_TRACKING]),
        (payload, variables) =>
          String(payload?.subscriptionOrderTracking?.orderId) === String(variables.id)
      )
    },
    subscriptionRiderLocation: {
      subscribe: withFilter(
        () => pubsub.asyncIterator([EVENTS.SUBSCRIPTION_RIDER_LOCATION]),
        (payload, variables) =>
          String(payload?.subscriptionRiderLocation?._id) === String(variables.riderId)
      )
    },
    orderStatusChanged: {
      subscribe: withFilter(
        () => pubsub.asyncIterator([EVENTS.ORDER_STATUS_CHANGED]),
        (payload, variables, context) =>
          Boolean(context?.isAuth) &&
          String(context.userId) === String(variables.userId) &&
          String(payload?.orderStatusChanged?.userId) === String(variables.userId)
      )
    },
    subscriptionNewMessage: {
      subscribe: withFilter(
        () => pubsub.asyncIterator([EVENTS.SUBSCRIPTION_NEW_MESSAGE]),
        (payload, variables) => String(payload?.orderId) === String(variables.order)
      )
    }
  }
}

module.exports = orderResolvers
