const mongoose = require('mongoose')
const config = require('./env')

mongoose.set('strictQuery', true)

const sanitizeErrorMessage = (err) => {
  if (!err) return 'Unknown database error'
  const raw = err.message || String(err)
  // Strip any credentials, connection URIs, or tokens from error logs
  return raw
    .replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, 'mongodb://<redacted>')
    .replace(/rediss?:\/\/[^\s]+/gi, 'redis://<redacted>')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer <redacted>')
}

let listenersAttached = false

const attachConnectionListeners = () => {
  if (listenersAttached) return
  listenersAttached = true

  mongoose.connection.on('connected', () => {
    console.log(`[DB] Connected to MongoDB Atlas (database: ${mongoose.connection.name})`)
  })

  mongoose.connection.on('reconnected', () => {
    console.log(`[DB] Reconnected to MongoDB Atlas (database: ${mongoose.connection.name})`)
  })

  mongoose.connection.on('disconnected', () => {
    console.warn('[DB] Disconnected from MongoDB Atlas')
  })

  mongoose.connection.on('error', (err) => {
    console.error(`[DB] Connection error: ${sanitizeErrorMessage(err)}`)
  })
}

const connectDatabase = async (maxRetries = 3) => {
  attachConnectionListeners()

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection
  }

  let lastError = null

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await mongoose.connect(config.mongoUri, {
        dbName: config.mongoDbName,
        tls: true,
        retryWrites: true,
        w: 'majority',
        maxPoolSize: 20,
        minPoolSize: 2,
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000,
        heartbeatFrequencyMS: 10000
      })
      return mongoose.connection
    } catch (err) {
      lastError = err
      console.error(
        `[DB] Connection attempt ${attempt}/${maxRetries} failed: ${sanitizeErrorMessage(err)}`
      )
      if (attempt < maxRetries) {
        const delayMs = attempt * 2000
        await new Promise((resolve) => setTimeout(resolve, delayMs))
      }
    }
  }

  throw new Error(`Unable to connect to MongoDB Atlas: ${sanitizeErrorMessage(lastError)}`)
}

const disconnectDatabase = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close(false)
    console.log('[DB] MongoDB connection closed gracefully')
  }
}

const getDatabaseHealth = () => {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting'
  }
  return {
    status: states[mongoose.connection.readyState] || 'unknown',
    database: mongoose.connection.name || config.mongoDbName
  }
}

module.exports = {
  connectDatabase,
  disconnectDatabase,
  getDatabaseHealth,
  sanitizeErrorMessage
}
