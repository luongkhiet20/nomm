const {
  Restaurant,
  Zone,
  ShopType,
  Cuisine,
  SubCategory,
  Offer,
  Section,
  Banner,
  Review,
  Order,
  User,
  Configuration,
  Tax,
  Tip,
  AppVersion,
  CountryCity
} = require('../../models')
const { requireAuth, assertValidObjectId } = require('../../utils/auth')

const buildNearbyFilter = ({ latitude, longitude, shopType }) => {
  const filter = { isActive: true }
  if (shopType && shopType.toLowerCase() !== 'all') {
    filter.shopType = new RegExp(`^${shopType}$`, 'i')
  }
  if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
    filter.location = {
      $near: {
        $geometry: { type: 'Point', coordinates: [longitude, latitude] },
        $maxDistance: 50000 // 50km radius
      }
    }
  }
  return filter
}

const findNearbyRestaurants = async ({ latitude, longitude, shopType, page, limit }) => {
  const filter = buildNearbyFilter({ latitude, longitude, shopType })
  let query = Restaurant.find(filter).populate('zone').populate('owner', '_id email')
  if (limit && limit > 0) {
    const safePage = Math.max(1, page || 1)
    query = query.skip((safePage - 1) * limit).limit(limit)
  }
  try {
    return await query.lean()
  } catch {
    // Fallback if geospatial index is not ready
    delete filter.location
    return Restaurant.find(filter).populate('zone').populate('owner', '_id email').lean()
  }
}

const restaurantResolvers = {
  Query: {
    configuration: async () => {
      const cfg = await Configuration.findOne().lean()
      return (
        cfg || {
          _id: 'default',
          currency: 'VND',
          currencySymbol: '₫',
          deliveryRate: 15000,
          costType: 'perKM',
          twilioEnabled: false,
          skipMobileVerification: true,
          skipEmailVerification: true,
          enableCustomerDemoMode: false
        }
      )
    },

    taxes: async () => {
      const tax = await Tax.findOne().lean()
      return tax || { _id: 'default', taxationCharges: 0, enabled: true }
    },

    tips: async () => {
      const tip = await Tip.findOne().lean()
      return tip || { _id: 'default', tipVariations: [10000, 20000, 30000], enabled: true }
    },

    zones: async () => Zone.find({ isActive: true }).lean(),

    banners: async () => Banner.find({ isActive: true }).lean(),

    cuisines: async () => Cuisine.find({ isActive: true }).lean(),

    getVersions: async () => {
      const ver = await AppVersion.findOne().lean()
      return (
        ver || {
          customerAppVersion: { android: '1.0.0', ios: '1.0.0' },
          riderAppVersion: { android: '1.0.0', ios: '1.0.0' },
          restaurantAppVersion: { android: '1.0.0', ios: '1.0.0' }
        }
      )
    },

    getCountryByIso: async (_, { iso }) => {
      const doc = await CountryCity.findOne({ iso: (iso || '').toUpperCase() }).lean()
      return { cities: doc?.cities || [] }
    },

    subCategories: async () => SubCategory.find().lean(),

    subCategoriesByParentId: async (_, { parentCategoryId }) =>
      SubCategory.find({ parentCategoryId }).lean(),

    fetchAllShopTypes: async () => {
      const data = await ShopType.find({ isActive: true }).lean()
      return { data }
    },

    nearByRestaurants: async (_, args) => {
      const [restaurants, offers, sections] = await Promise.all([
        findNearbyRestaurants(args),
        Offer.find({ enabled: true }).lean(),
        Section.find({ enabled: true }).lean()
      ])
      return { offers, sections, restaurants }
    },

    nearByRestaurantsPreview: async (_, args) => {
      const [restaurants, offers, sections] = await Promise.all([
        findNearbyRestaurants(args),
        Offer.find({ enabled: true }).lean(),
        Section.find({ enabled: true }).lean()
      ])
      return { offers, sections, restaurants }
    },

    nearByRestaurantsCuisines: async (_, { shopType }) => {
      const filter = { isActive: true }
      if (shopType && shopType.toLowerCase() !== 'all') {
        filter.shopType = new RegExp(`^${shopType}$`, 'i')
      }
      return Cuisine.find(filter).lean()
    },

    restaurant: async (_, { id }) => {
      if (!id) return null
      assertValidObjectId(id, 'restaurant ID')
      return Restaurant.findById(id).populate('zone').populate('owner', '_id email').lean()
    },

    userFavourite: async (_, __, context) => {
      requireAuth(context)
      const user = await User.findById(context.userId).lean()
      if (!user || !user.favourite?.length) return []
      return Restaurant.find({ _id: { $in: user.favourite }, isActive: true }).lean()
    },

    topRatedVendors: async (_, args) => {
      const list = await findNearbyRestaurants(args)
      return list.sort((a, b) => (b.reviewAverage || b.rating || 0) - (a.reviewAverage || a.rating || 0)).slice(0, 10)
    },

    topRatedVendorsPreview: async (_, args) => {
      const list = await findNearbyRestaurants(args)
      return list.sort((a, b) => (b.reviewAverage || b.rating || 0) - (a.reviewAverage || a.rating || 0)).slice(0, 10)
    },

    recentOrderRestaurants: async (_, args, context) => {
      if (!context.isAuth) return findNearbyRestaurants({ ...args, limit: 10 })
      const orders = await Order.find({ user: context.userId })
        .sort({ createdAt: -1 })
        .limit(20)
        .select('restaurant')
        .lean()
      const ids = [...new Set(orders.map((o) => String(o.restaurant)))]
      if (!ids.length) return []
      return Restaurant.find({ _id: { $in: ids }, isActive: true }).lean()
    },

    recentOrderRestaurantsPreview: async (_, args, context) => {
      if (!context.isAuth) return []
      const orders = await Order.find({ user: context.userId })
        .sort({ createdAt: -1 })
        .limit(20)
        .select('restaurant')
        .lean()
      const ids = [...new Set(orders.map((o) => String(o.restaurant)))]
      if (!ids.length) return []
      return Restaurant.find({ _id: { $in: ids }, isActive: true }).lean()
    },

    mostOrderedRestaurants: async (_, args) => findNearbyRestaurants({ ...args, limit: 10 }),

    mostOrderedRestaurantsPreview: async (_, args) =>
      findNearbyRestaurants({ ...args, limit: args.limit || 10 }),

    popularFoodItems: async (_, { restaurantId }) => {
      assertValidObjectId(restaurantId, 'restaurant ID')
      const rest = await Restaurant.findById(restaurantId).lean()
      if (!rest) return []
      return (rest.categories || []).flatMap((c) => c.foods || []).slice(0, 10)
    },

    popularItems: async (_, { restaurantId }) => {
      assertValidObjectId(restaurantId, 'restaurant ID')
      const rest = await Restaurant.findById(restaurantId).lean()
      if (!rest) return []
      return (rest.categories || [])
        .flatMap((c) => c.foods || [])
        .slice(0, 10)
        .map((f) => ({ id: f._id, count: 1 }))
    },

    relatedItems: async (_, { itemId, restaurantId }) => {
      assertValidObjectId(restaurantId, 'restaurant ID')
      const rest = await Restaurant.findById(restaurantId).lean()
      if (!rest) return []
      return (rest.categories || [])
        .flatMap((c) => c.foods || [])
        .filter((f) => String(f._id) !== String(itemId))
        .slice(0, 5)
        .map((f) => String(f._id))
    },

    fetchCategoryDetailsByStoreIdForMobile: async (_, { storeId }) => {
      assertValidObjectId(storeId, 'store ID')
      const rest = await Restaurant.findById(storeId).lean()
      if (!rest) return []
      return (rest.categories || []).map((c) => ({
        id: c._id,
        category_name: c.title,
        url: c.foods?.[0]?.image || rest.image || '',
        food_id: c.foods?.[0]?._id ? String(c.foods[0]._id) : ''
      }))
    },

    reviewsByRestaurant: async (_, { restaurant }) => {
      assertValidObjectId(restaurant, 'restaurant ID')
      const reviews = await Review.find({ restaurant, isActive: true })
        .sort({ createdAt: -1 })
        .populate({ path: 'order', populate: { path: 'user', select: '_id name email' } })
        .populate('restaurant', '_id name')
        .lean()
      const total = reviews.length
      const ratings = total
        ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / total).toFixed(2))
        : 0
      return { reviews, ratings, total }
    }
  }
}

module.exports = restaurantResolvers
