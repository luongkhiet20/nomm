const mongoose = require('mongoose')

const offerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    tag: { type: String, trim: true, default: '' },
    restaurants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant' }],
    enabled: { type: Boolean, default: true }
  },
  { timestamps: true, collection: 'offers' }
)

const sectionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    enabled: { type: Boolean, default: true },
    restaurants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant' }]
  },
  { timestamps: true, collection: 'sections' }
)

const bannerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    action: { type: String, default: '' },
    screen: { type: String, default: '' },
    file: { type: String, default: '' },
    parameters: { type: String, default: '' },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true, collection: 'banners' }
)

module.exports = {
  Offer: mongoose.model('Offer', offerSchema),
  Section: mongoose.model('Section', sectionSchema),
  Banner: mongoose.model('Banner', bannerSchema)
}
