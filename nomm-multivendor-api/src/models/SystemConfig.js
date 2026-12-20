const mongoose = require('mongoose')

const configurationSchema = new mongoose.Schema(
  {
    currency: { type: String, default: 'VND' },
    currencySymbol: { type: String, default: '₫' },
    deliveryRate: { type: Number, default: 15000, min: 0 },
    costType: { type: String, enum: ['fixed', 'perKM'], default: 'perKM' },
    twilioEnabled: { type: Boolean, default: false },
    appAmplitudeApiKey: { type: String, default: '' },
    customerAppSentryUrl: { type: String, default: '' },
    termsAndConditions: { type: String, default: '' },
    privacyPolicy: { type: String, default: '' },
    skipMobileVerification: { type: Boolean, default: true },
    skipEmailVerification: { type: Boolean, default: true },
    publishableKey: { type: String, default: '' },
    enableCustomerDemoMode: { type: Boolean, default: false },
    customerDemoZoneId: { type: String, default: null },
    googlePlacesApiBaseUrl: { type: String, default: '' }
  },
  { timestamps: true, collection: 'configurations' }
)

const taxSchema = new mongoose.Schema(
  {
    taxationCharges: { type: Number, default: 0, min: 0 },
    enabled: { type: Boolean, default: true }
  },
  { timestamps: true, collection: 'taxes' }
)

const tipSchema = new mongoose.Schema(
  {
    tipVariations: { type: [Number], default: [10000, 20000, 30000] },
    enabled: { type: Boolean, default: true }
  },
  { timestamps: true, collection: 'tips' }
)

const appVersionSchema = new mongoose.Schema(
  {
    customerAppVersion: {
      android: { type: String, default: '1.0.0' },
      ios: { type: String, default: '1.0.0' }
    },
    riderAppVersion: {
      android: { type: String, default: '1.0.0' },
      ios: { type: String, default: '1.0.0' }
    },
    restaurantAppVersion: {
      android: { type: String, default: '1.0.0' },
      ios: { type: String, default: '1.0.0' }
    }
  },
  { timestamps: true, collection: 'app_versions' }
)

const citySubSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true }
  },
  { _id: false }
)

const countryCitySchema = new mongoose.Schema(
  {
    iso: { type: String, required: true, uppercase: true, unique: true },
    name: { type: String, default: '' },
    cities: { type: [citySubSchema], default: [] }
  },
  { timestamps: true, collection: 'countries_cities' }
)

module.exports = {
  Configuration: mongoose.model('Configuration', configurationSchema),
  Tax: mongoose.model('Tax', taxSchema),
  Tip: mongoose.model('Tip', tipSchema),
  AppVersion: mongoose.model('AppVersion', appVersionSchema),
  CountryCity: mongoose.model('CountryCity', countryCitySchema)
}
