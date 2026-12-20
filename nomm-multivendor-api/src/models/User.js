const mongoose = require('mongoose')
const { geoPointSchema } = require('./sharedSchemas')

const addressSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, default: 'Home' },
    deliveryAddress: { type: String, required: true, trim: true },
    details: { type: String, trim: true, default: '' },
    location: { type: geoPointSchema, default: () => ({ type: 'Point', coordinates: [0, 0] }) },
    selected: { type: Boolean, default: false }
  },
  { timestamps: true }
)

const userSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, default: '' },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      sparse: true,
      unique: true
    },
    emailIsVerified: { type: Boolean, default: false },
    phone: {
      type: String,
      trim: true,
      sparse: true,
      index: true
    },
    phoneIsVerified: { type: Boolean, default: false },
    password: { type: String, select: false },
    appleId: { type: String, sparse: true, index: true },
    userType: {
      type: String,
      enum: ['default', 'google', 'apple', 'facebook', 'CUSTOMER'],
      default: 'default'
    },
    isActive: { type: Boolean, default: true },
    status: {
      type: String,
      enum: ['active', 'blocked', 'deactivated'],
      default: 'active'
    },
    notes: { type: String, default: '' },
    notificationToken: { type: String, default: null },
    isOrderNotification: { type: Boolean, default: true },
    isOfferNotification: { type: Boolean, default: true },
    addresses: { type: [addressSchema], default: [] },
    favourite: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant' }],
    stripe_plan_id: { type: String, default: null }
  },
  { timestamps: true, collection: 'users' }
)

userSchema.index({ isActive: 1, createdAt: -1 })

module.exports = mongoose.model('User', userSchema)
