const mongoose = require('mongoose')

const geoPointSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number],
      default: [0, 0],
      validate: {
        validator: (v) => Array.isArray(v) && v.length === 2 && v.every((n) => Number.isFinite(n)),
        message: 'GeoJSON Point coordinates must be [longitude, latitude]'
      }
    }
  },
  { _id: false }
)

const geoPolygonSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['Polygon'],
      default: 'Polygon'
    },
    coordinates: {
      type: [[[Number]]],
      default: []
    }
  },
  { _id: false }
)

module.exports = {
  geoPointSchema,
  geoPolygonSchema
}
