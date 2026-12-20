const mongoose = require('mongoose')

const reviewSchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      unique: true
    },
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
    rating: { type: Number, required: true, min: 1, max: 5 },
    description: { type: String, trim: true, default: '' },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true, collection: 'reviews' }
)

reviewSchema.index({ restaurant: 1, isActive: 1, createdAt: -1 })

module.exports = mongoose.model('Review', reviewSchema)
