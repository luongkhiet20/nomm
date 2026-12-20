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

const optionalEnv = (name, fallback = '') => {
  const value = process.env[name]
  return value && value.trim().length > 0 ? value.trim() : fallback
}

const mongoDbName = optionalEnv('MONGO_DB_NAME', 'nomm')
if (mongoDbName !== 'nomm') {
  throw new Error(
    `Invalid MONGO_DB_NAME="${mongoDbName}". Database name is strictly locked to "nomm".`
  )
}

const corsOrigin = optionalEnv('CORS_ORIGIN', isProduction ? '' : '*')
if (isProduction && (!corsOrigin || corsOrigin === '*')) {
  throw new Error(
    'CORS_ORIGIN must be set to explicit comma-separated origins in production (wildcard "*" is forbidden).'
  )
}

const r2AccountId = optionalEnv('R2_ACCOUNT_ID')
const r2AccessKeyId = optionalEnv('R2_ACCESS_KEY_ID')
const r2SecretAccessKey = optionalEnv('R2_SECRET_ACCESS_KEY')
const r2BucketName = optionalEnv('R2_BUCKET_NAME', 'nomm')
const r2Endpoint = optionalEnv(
  'R2_ENDPOINT',
  r2AccountId ? `https://${r2AccountId}.r2.cloudflarestorage.com` : ''
)
const r2PublicUrl = optionalEnv('R2_PUBLIC_URL').replace(/\/+$/, '')
const r2MaxFileSizeMb = Math.max(1, parseInt(optionalEnv('R2_MAX_FILE_SIZE_MB', '5'), 10) || 5)

const config = {
  nodeEnv: NODE_ENV,
  isProduction,
  port: parseInt(process.env.PORT || '8001', 10),
  mongoUri: requireEnv('MONGO_URI'),
  mongoDbName,
  jwtSecret: requireEnv('JWT_SECRET'),
  jwtExpiresIn: optionalEnv('JWT_EXPIRES_IN', '7d'),
  publicTokenSecret: requireEnv('PUBLIC_TOKEN_SECRET', process.env.JWT_SECRET),
  publicTokenExpiresIn: optionalEnv('PUBLIC_TOKEN_EXPIRES_IN', '1h'),
  corsOrigin,
  r2: {
    accountId: r2AccountId,
    accessKeyId: r2AccessKeyId,
    secretAccessKey: r2SecretAccessKey,
    bucketName: r2BucketName,
    endpoint: r2Endpoint,
    publicUrl: r2PublicUrl,
    maxFileSizeMb: r2MaxFileSizeMb,
    maxFileSizeBytes: r2MaxFileSizeMb * 1024 * 1024,
    isConfigured: Boolean(r2AccountId && r2AccessKeyId && r2SecretAccessKey && r2BucketName && r2Endpoint)
  },
  redisUrl: optionalEnv('REDIS_URL'),
  googleMapsApiKey: optionalEnv('GOOGLE_MAPS_API_KEY'),
  stripeSecretKey: optionalEnv('STRIPE_SECRET_KEY'),
  stripePublishableKey: optionalEnv('STRIPE_PUBLISHABLE_KEY'),
  paypalClientId: optionalEnv('PAYPAL_CLIENT_ID'),
  paypalClientSecret: optionalEnv('PAYPAL_CLIENT_SECRET')
}

module.exports = config
