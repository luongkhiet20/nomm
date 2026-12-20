const mongoose = require('mongoose')

const ownerSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, default: '' },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true
    },
    password: { type: String, required: true, select: false },
    userType: {
      type: String,
      enum: ['ADMIN', 'VENDOR', 'STAFF'],
      default: 'VENDOR',
      index: true
    },
    permissions: { type: [String], default: [] },
    phone: { type: String, trim: true, default: '' },
    image: { type: String, default: '' },
    pushToken: { type: String, default: null },
    restaurants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant' }],
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true, collection: 'owners' }
)

module.exports = mongoose.model('Owner', ownerSchema)
