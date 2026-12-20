const mongoose = require('mongoose')

const otpSchema = new mongoose.Schema(
  {
    email: { type: String, trim: true, lowercase: true, index: true },
    phone: { type: String, trim: true, index: true },
    otpHash: { type: String, required: true, select: false },
    expiresAt: { type: Date, required: true }
  },
  { timestamps: true, collection: 'otps' }
)

// Automatic TTL cleanup when OTP expires
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

module.exports = mongoose.model('Otp', otpSchema)
