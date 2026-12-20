const mongoose = require('mongoose')

const cuisineSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    image: { type: String, default: '' },
    shopType: { type: String, default: 'restaurant', index: true },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true, collection: 'cuisines' }
)

cuisineSchema.index({ name: 1, shopType: 1 }, { unique: true })

module.exports = mongoose.model('Cuisine', cuisineSchema)
