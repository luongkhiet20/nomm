const path = require('path')
const dotenv = require('dotenv')

dotenv.config({ path: path.resolve(__dirname, '../../.env') })

const NODE_ENV = process.env.NODE_ENV || 'development'
const isProduction = NODE_ENV === 'production'

const requireEnv = (name, fallback = null) => {
  const value = process.env[name]
  if (value && value.trim().length > 0) return value.trim()
  if (!isProduction && fallback !== null) return fallback
  throw new Error(`Missing required environment variable: ${name}`)
}

const config = {
  nodeEnv: NODE_ENV,
  isProduction,
  port: parseInt(process.env.PORT || '8001', 10),
  mongoUri: requireEnv('MONGO_URI'),
  mongoDbName: process.env.MONGO_DB_NAME || 'nomm',
  jwtSecret: requireEnv('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  publicTokenSecret: requireEnv('PUBLIC_TOKEN_SECRET', process.env.JWT_SECRET),
  publicTokenExpiresIn: process.env.PUBLIC_TOKEN_EXPIRES_IN || '1h',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || '',
  stripeSecretKey: process.env.STRIPE_SECRET_KEY || '',
  stripePublishableKey: process.env.STRIPE_PUBLISHABLE_KEY || '',
  paypalClientId: process.env.PAYPAL_CLIENT_ID || '',
  paypalClientSecret: process.env.PAYPAL_CLIENT_SECRET || ''
}

module.exports = config
