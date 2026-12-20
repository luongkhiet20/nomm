const mongoose = require('mongoose')
const { geoPolygonSchema } = require('./sharedSchemas')

const zoneSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    tax: { type: Number, default: 0, min: 0 },
    location: { type: geoPolygonSchema, required: true },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true, collection: 'zones' }
)

zoneSchema.index({ location: '2dsphere' })
zoneSchema.index({ isActive: 1 })

module.exports = mongoose.model('Zone', zoneSchema)
