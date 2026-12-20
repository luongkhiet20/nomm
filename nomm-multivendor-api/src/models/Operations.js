const mongoose = require('mongoose')

const notificationSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, default: '' },
    body: { type: String, required: true, trim: true },
    navigateTo: { type: String, trim: true, default: '' },
    read: { type: Boolean, default: false, index: true },
    type: {
      type: String,
      enum: ['PUSH', 'WEB'],
      default: 'PUSH',
      index: true
    },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'Owner', index: true },
    token: { type: String, trim: true, index: true }
  },
  { timestamps: true, collection: 'notifications' }
)

notificationSchema.index({ type: 1, read: 1, createdAt: -1 })
notificationSchema.index({ token: 1, createdAt: -1 })

const auditLogSchema = new mongoose.Schema(
  {
    action: { type: String, required: true, trim: true, index: true },
    entity: { type: String, required: true, trim: true, index: true },
    entityId: { type: String, trim: true, default: '' },
    actorId: { type: mongoose.Schema.Types.ObjectId, index: true },
    actorType: {
      type: String,
      enum: ['ADMIN', 'STAFF', 'VENDOR', 'RIDER', 'CUSTOMER'],
      required: true,
      index: true
    },
    actorEmail: { type: String, trim: true, lowercase: true, default: '' },
    changes: { type: mongoose.Schema.Types.Mixed, default: {} },
    ipAddress: { type: String, trim: true, default: '' }
  },
  { timestamps: true, collection: 'audit_logs' }
)

auditLogSchema.index({ createdAt: -1 })

const cartItemSchema = new mongoose.Schema(
  {
    foodId: { type: String, required: true },
    title: { type: String, trim: true, default: '' },
    variationId: { type: String, default: '' },
    addons: { type: [mongoose.Schema.Types.Mixed], default: [] },
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
    specialInstructions: { type: String, trim: true, default: '' }
  },
  { _id: false }
)

const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', index: true },
    items: { type: [cartItemSchema], default: [] },
    itemCount: { type: Number, default: 0, min: 0 }
  },
  { timestamps: true, collection: 'carts' }
)

const Notification = mongoose.model('Notification', notificationSchema)
const AuditLog = mongoose.model('AuditLog', auditLogSchema)
const Cart = mongoose.model('Cart', cartSchema)

module.exports = {
  Notification,
  AuditLog,
  Cart
}
