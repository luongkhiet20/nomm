const mongoose = require('mongoose')

const couponSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, uppercase: true, unique: true },
    discount: { type: Number, required: true, min: 0, max: 100 },
    enabled: { type: Boolean, default: true, index: true },
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      default: null,
      index: true
    }
  },
  { timestamps: true, collection: 'coupons' }
)

module.exports = mongoose.model('Coupon', couponSchema)
