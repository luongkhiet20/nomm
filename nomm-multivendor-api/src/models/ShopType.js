const mongoose = require('mongoose')

const shopTypeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, lowercase: true, unique: true },
    image: { type: String, default: '' },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true, collection: 'shop_types' }
)

module.exports = mongoose.model('ShopType', shopTypeSchema)
