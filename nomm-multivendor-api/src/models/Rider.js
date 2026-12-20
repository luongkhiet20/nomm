const mongoose = require('mongoose')
const { geoPointSchema } = require('./sharedSchemas')

const riderSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, unique: true, sparse: true },
    username: { type: String, required: true, trim: true, unique: true },
    password: { type: String, required: true, select: false },
    phone: { type: String, trim: true, default: '' },
    image: { type: String, default: '' },
    location: { type: geoPointSchema, default: () => ({ type: 'Point', coordinates: [0, 0] }) },
    zone: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', index: true },
    available: { type: Boolean, default: true, index: true },
    isActive: { type: Boolean, default: true, index: true },
    accountNumber: { type: String, default: '' },
    bussinessDetails: {
      bankName: { type: String, trim: true, default: '' },
      accountName: { type: String, trim: true, default: '' },
      accountCode: { type: String, trim: true, default: '' },
      accountNumber: { type: String, trim: true, default: '' },
      bussinessRegNo: { type: String, trim: true, default: '' },
      companyRegNo: { type: String, trim: true, default: '' },
      taxRate: { type: Number, default: 0, min: 0 }
    },
    licenseDetails: {
      number: { type: String, trim: true, default: '' },
      expiryDate: { type: Date, default: null },
      image: { type: String, default: '' }
    },
    vehicleDetails: {
      number: { type: String, trim: true, default: '' },
      image: { type: String, default: '' }
    },
    workSchedule: {
      type: [
        {
          day: { type: String, enum: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'] },
          enabled: { type: Boolean, default: true },
          slots: [{ startTime: String, endTime: String }]
        }
      ],
      default: []
    },
    assigned: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Order' }],
    currentWalletAmount: { type: Number, default: 0, min: 0 },
    totalWalletAmount: { type: Number, default: 0, min: 0 },
    withdrawnWalletAmount: { type: Number, default: 0, min: 0 },
    notificationToken: { type: String, default: null }
  },
  { timestamps: true, collection: 'riders' }
)

riderSchema.index({ location: '2dsphere' })

module.exports = mongoose.model('Rider', riderSchema)
