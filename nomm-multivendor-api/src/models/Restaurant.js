const mongoose = require('mongoose')
const { geoPointSchema, geoPolygonSchema } = require('./sharedSchemas')

const variationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    discounted: { type: Number, default: 0, min: 0 },
    addons: { type: [String], default: [] },
    isOutOfStock: { type: Boolean, default: false }
  },
  { timestamps: false }
)

const foodSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    image: { type: String, default: '' },
    subCategory: { type: String, default: '' },
    variations: { type: [variationSchema], default: [] },
    isActive: { type: Boolean, default: true },
    isOutOfStock: { type: Boolean, default: false }
  },
  { timestamps: true }
)

const categorySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    foods: { type: [foodSchema], default: [] }
  },
  { timestamps: true }
)

const optionSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    price: { type: Number, required: true, min: 0 }
  },
  { timestamps: false }
)

const addonSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    options: { type: [String], default: [] },
    quantityMinimum: { type: Number, default: 0, min: 0 },
    quantityMaximum: { type: Number, default: 1, min: 0 }
  },
  { timestamps: false }
)

const timeSlotSchema = new mongoose.Schema(
  {
    startTime: { type: [String], default: ['00', '00'] },
    endTime: { type: [String], default: ['23', '59'] }
  },
  { _id: false }
)

const openingTimeSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
      required: true
    },
    times: { type: [timeSlotSchema], default: [] }
  },
  { _id: false }
)

const restaurantSchema = new mongoose.Schema(
  {
    orderId: { type: Number, default: 1 },
    orderPrefix: { type: String, trim: true, default: 'NOM' },
    name: { type: String, required: true, trim: true },
    slug: { type: String, trim: true, lowercase: true, unique: true, sparse: true },
    username: { type: String, trim: true, unique: true, sparse: true },
    password: { type: String, select: false },
    image: { type: String, default: '' },
    logo: { type: String, default: '' },
    address: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    postCode: { type: String, trim: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    commissionRate: { type: Number, default: 0, min: 0, max: 100 },
    bussinessDetails: {
      bankName: { type: String, trim: true, default: '' },
      accountName: { type: String, trim: true, default: '' },
      accountCode: { type: String, trim: true, default: '' },
      accountNumber: { type: String, trim: true, default: '' },
      bussinessRegNo: { type: String, trim: true, default: '' },
      companyRegNo: { type: String, trim: true, default: '' },
      taxRate: { type: Number, default: 0, min: 0 }
    },
    restaurantUrl: { type: String, trim: true, default: '' },
    location: { type: geoPointSchema, required: true },
    deliveryBounds: { type: geoPolygonSchema },
    zone: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', index: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'Owner', index: true },
    categories: { type: [categorySchema], default: [] },
    options: { type: [optionSchema], default: [] },
    addons: { type: [addonSchema], default: [] },
    deliveryTime: { type: Number, default: 30, min: 0 },
    minimumOrder: { type: Number, default: 0, min: 0 },
    tax: { type: Number, default: 0, min: 0 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    reviewAverage: { type: Number, default: 0, min: 0, max: 5 },
    shopType: { type: String, default: 'restaurant', index: true },
    cuisines: { type: [String], default: [] },
    tags: { type: [String], default: [] },
    sections: { type: [String], default: [] },
    openingTimes: { type: [openingTimeSchema], default: [] },
    isActive: { type: Boolean, default: true, index: true },
    isAvailable: { type: Boolean, default: true, index: true },
    // QUAL-012 required filter flags
    freeDelivery: { type: Boolean, default: false, index: true },
    acceptVouchers: { type: Boolean, default: false, index: true },
    stripeDetailsSubmitted: { type: Boolean, default: false },
    notificationToken: { type: String, default: null },
    enableNotification: { type: Boolean, default: true }
  },
  { timestamps: true, collection: 'restaurants' }
)

restaurantSchema.index({ location: '2dsphere' })
restaurantSchema.index({ deliveryBounds: '2dsphere' }, { sparse: true })
restaurantSchema.index({ isActive: 1, isAvailable: 1, shopType: 1 })
restaurantSchema.index({ name: 'text', cuisines: 'text', tags: 'text' })

module.exports = mongoose.model('Restaurant', restaurantSchema)
