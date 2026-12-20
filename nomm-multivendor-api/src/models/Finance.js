const mongoose = require('mongoose')

const bankDetailsSchema = new mongoose.Schema(
  {
    bankName: { type: String, trim: true, default: '' },
    accountName: { type: String, trim: true, default: '' },
    accountCode: { type: String, trim: true, default: '' },
    accountNumber: { type: String, trim: true, default: '' }
  },
  { _id: false }
)

const withdrawRequestSchema = new mongoose.Schema(
  {
    requestId: { type: String, required: true, unique: true, trim: true },
    requestAmount: { type: Number, required: true, min: 0 },
    requestTime: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ['REQUESTED', 'TRANSFERRED', 'CANCELLED'],
      default: 'REQUESTED',
      index: true
    },
    userType: {
      type: String,
      enum: ['RIDER', 'STORE'],
      required: true,
      index: true
    },
    rider: { type: mongoose.Schema.Types.ObjectId, ref: 'Rider', index: true },
    store: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', index: true }
  },
  { timestamps: true, collection: 'withdraw_requests' }
)

withdrawRequestSchema.index({ userType: 1, status: 1, createdAt: -1 })

const earningSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, index: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', index: true },
    orderType: {
      type: String,
      enum: ['DELIVERY', 'PICKUP'],
      default: 'DELIVERY',
      index: true
    },
    paymentMethod: {
      type: String,
      enum: ['COD', 'STRIPE', 'PAYPAL'],
      default: 'COD',
      index: true
    },
    platformEarnings: {
      marketplaceCommission: { type: Number, default: 0, min: 0 },
      deliveryCommission: { type: Number, default: 0, min: 0 },
      tax: { type: Number, default: 0, min: 0 },
      platformFee: { type: Number, default: 0, min: 0 },
      totalEarnings: { type: Number, default: 0, min: 0 }
    },
    riderEarnings: {
      riderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Rider', index: true },
      deliveryFee: { type: Number, default: 0, min: 0 },
      tip: { type: Number, default: 0, min: 0 },
      totalEarnings: { type: Number, default: 0, min: 0 }
    },
    storeEarnings: {
      storeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', index: true },
      orderAmount: { type: Number, default: 0, min: 0 },
      totalEarnings: { type: Number, default: 0, min: 0 }
    }
  },
  { timestamps: true, collection: 'earnings' }
)

earningSchema.index({ createdAt: -1 })
earningSchema.index({ 'storeEarnings.storeId': 1, createdAt: -1 })
earningSchema.index({ 'riderEarnings.riderId': 1, createdAt: -1 })

const transactionHistorySchema = new mongoose.Schema(
  {
    transactionId: { type: String, required: true, unique: true, trim: true },
    amountCurrency: { type: String, default: 'VND' },
    status: {
      type: String,
      enum: ['REQUESTED', 'TRANSFERRED', 'PAID', 'CANCELLED'],
      default: 'REQUESTED',
      index: true
    },
    userType: {
      type: String,
      enum: ['RIDER', 'STORE'],
      required: true,
      index: true
    },
    userId: { type: mongoose.Schema.Types.ObjectId, index: true },
    rider: { type: mongoose.Schema.Types.ObjectId, ref: 'Rider', index: true },
    store: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', index: true },
    amountTransferred: { type: Number, required: true, min: 0 },
    toBank: { type: bankDetailsSchema, default: () => ({}) }
  },
  { timestamps: true, collection: 'transactions' }
)

transactionHistorySchema.index({ userType: 1, createdAt: -1 })

const WithdrawRequest = mongoose.model('WithdrawRequest', withdrawRequestSchema)
const Earning = mongoose.model('Earning', earningSchema)
const TransactionHistory = mongoose.model('TransactionHistory', transactionHistorySchema)

module.exports = {
  WithdrawRequest,
  Earning,
  TransactionHistory
}
