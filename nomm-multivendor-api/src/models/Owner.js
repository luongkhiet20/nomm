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
      enum: ['ADMIN', 'VENDOR'],
      default: 'VENDOR'
    },
    restaurants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant' }],
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true, collection: 'owners' }
)

module.exports = mongoose.model('Owner', ownerSchema)
