const { Review } = require('../../models')
const authResolvers = require('./authResolvers')
const restaurantResolvers = require('./restaurantResolvers')
const orderResolvers = require('./orderResolvers')

const resolvers = {
  Query: {
    ...authResolvers.Query,
    ...restaurantResolvers.Query,
    ...orderResolvers.Query
  },
  Mutation: {
    ...authResolvers.Mutation,
    ...restaurantResolvers.Mutation,
    ...orderResolvers.Mutation
  },
  Subscription: {
    ...orderResolvers.Subscription
  },
  Order: {
    id: (parent) => parent.id || parent._id
  },
  Address: {
    id: (parent) => parent.id || parent._id
  },
  OrderItem: {
    id: (parent) => parent.id || parent._id
  },
  Variation: {
    id: (parent) => parent.id || parent._id
  },
  Addon: {
    id: (parent) => parent.id || parent._id
  },
  OrderAddon: {
    id: (parent) => parent.id || parent._id
  },
  Option: {
    id: (parent) => parent.id || parent._id
  },
  Restaurant: {
    reviewData: async (parent) => {
      if (parent.reviewData) return parent.reviewData
      const reviews = await Review.find({ restaurant: parent._id, isActive: true })
        .sort({ createdAt: -1 })
        .limit(20)
        .populate({ path: 'order', populate: { path: 'user', select: '_id name email' } })
        .lean()
      const total = parent.reviewCount ?? reviews.length
      const ratings = parent.reviewAverage ?? parent.rating ?? 0
      return { reviews, ratings, total }
    }
  }
}

module.exports = resolvers
