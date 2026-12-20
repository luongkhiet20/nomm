const mongoose = require('mongoose')
const { geoPointSchema } = require('./sharedSchemas')

const orderOptionSnapshotSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 }
  },
  { timestamps: false }
)

const orderAddonSnapshotSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: '' },
    quantityMinimum: { type: Number, default: 0 },
    quantityMaximum: { type: Number, default: 1 },
    options: { type: [orderOptionSnapshotSchema], default: [] }
  },
  { timestamps: false }
)

const orderVariationSnapshotSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    discounted: { type: Number, default: 0 }
  },
  { timestamps: false }
)

const orderItemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    food: { type: String, required: true },
    description: { type: String, default: '' },
    image: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1 },
    variation: { type: orderVariationSnapshotSchema, required: true },
    addons: { type: [orderAddonSnapshotSchema], default: [] },
    specialInstructions: { type: String, default: '' },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
)

const orderEtaSchema = new mongoose.Schema(
  {
    phase: { type: String, default: 'PREPARING' },
    source: { type: String, default: 'ESTIMATED' },
    readyAt: { type: Date },
    baseArrivalAt: { type: Date },
    estimatedArrivalAt: { type: Date },
    windowStartAt: { type: Date },
    windowEndAt: { type: Date },
    durationSeconds: { type: Number, default: 0 },
    distanceMeters: { type: Number, default: 0 },
    encodedPolyline: { type: String, default: '' },
    calculatedAt: { type: Date },
    lastLocationAt: { type: Date },
    version: { type: Number, default: 1 }
  },
  { _id: false }
)

const orderSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true, index: true },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    rider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Rider',
      default: null,
      index: true
    },
    review: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Review',
      default: null
    },
    deliveryAddress: {
      location: { type: geoPointSchema, default: () => ({ type: 'Point', coordinates: [0, 0] }) },
      deliveryAddress: { type: String, required: true },
      details: { type: String, default: '' },
      label: { type: String, default: '' },
      id: { type: String, default: '' }
    },
    items: { type: [orderItemSchema], required: true },
    paymentMethod: {
      type: String,
      enum: ['COD', 'STRIPE', 'PAYPAL'],
      default: 'COD'
    },
    paymentStatus: {
      type: String,
      enum: ['PENDING', 'PAID', 'FAILED', 'REFUNDED'],
      default: 'PENDING'
    },
    orderStatus: {
      type: String,
      enum: [
        'PENDING',
        'ACCEPTED',
        'ASSIGNED',
        'PICKED',
        'DELIVERED',
        'COMPLETED',
        'CANCELLED',
        'CANCELLEDBYREST'
      ],
      default: 'PENDING',
      index: true
    },
    status: { type: String, default: 'PENDING' },
    paidAmount: { type: Number, default: 0, min: 0 },
    orderAmount: { type: Number, required: true, min: 0 },
    deliveryCharges: { type: Number, default: 0, min: 0 },
    tipping: { type: Number, default: 0, min: 0 },
    taxationAmount: { type: Number, default: 0, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    couponCode: { type: String, default: null },
    isPickedUp: { type: Boolean, default: false },
    instructions: { type: String, default: '' },
    reason: { type: String, default: '' },
    orderDate: { type: Date, default: Date.now },
    expectedTime: { type: Date },
    preparationTime: { type: Date },
    completionTime: { type: Date },
    acceptedAt: { type: Date },
    assignedAt: { type: Date },
    pickedAt: { type: Date },
    deliveredAt: { type: Date },
    cancelledAt: { type: Date },
    isActive: { type: Boolean, default: true },
    isRinged: { type: Boolean, default: false },
    isRiderRinged: { type: Boolean, default: false },
    eta: { type: orderEtaSchema, default: null }
  },
  { timestamps: true, collection: 'orders' }
)

orderSchema.index({ user: 1, orderStatus: 1, createdAt: -1 })
orderSchema.index({ restaurant: 1, orderStatus: 1, createdAt: -1 })
orderSchema.index({ rider: 1, orderStatus: 1, createdAt: -1 })

module.exports = mongoose.model('Order', orderSchema)
