const http = require('http')
const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const rateLimit = require('express-rate-limit')
const { ApolloServer } = require('@apollo/server')
const { expressMiddleware } = require('@apollo/server/express4')
const { makeExecutableSchema } = require('@graphql-tools/schema')
const { execute, subscribe } = require('graphql')
const { SubscriptionServer } = require('subscriptions-transport-ws')

const config = require('./config/env')
const { connectDatabase, disconnectDatabase, sanitizeErrorMessage } = require('./config/database')
const { closePubSub } = require('./graphql/pubsub')
const typeDefs = require('./graphql/typeDefs')
const resolvers = require('./graphql/resolvers')
const { extractAuthContext } = require('./utils/auth')
const restRoutes = require('./routes/restRoutes')

const createCorsOptions = () => {
  if (!config.isProduction && config.corsOrigin === '*') {
    return { origin: true, credentials: true }
  }
  const allowed = config.corsOrigin.split(',').map((o) => o.trim()).filter(Boolean)
  return {
    origin: (origin, callback) => {
      if (!origin || allowed.includes(origin)) return callback(null, true)
      return callback(new Error('Not allowed by CORS'))
    },
    credentials: true
  }
}

async function startServer() {
  await connectDatabase()

  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', 1)

  app.use(
    helmet({
      contentSecurityPolicy: config.isProduction ? undefined : false,
      crossOriginEmbedderPolicy: false
    })
  )
  app.use(cors(createCorsOptions()))
  app.use(express.json({ limit: '5mb' }))

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: config.isProduction ? 300 : 2000,
    standardHeaders: true,
    legacyHeaders: false
  })
  app.use('/graphql', apiLimiter)

  app.use('/', restRoutes)

  const schema = makeExecutableSchema({ typeDefs, resolvers })

  const apolloServer = new ApolloServer({
    schema,
    introspection: !config.isProduction,
    formatError: (formattedError) => {
      const code = formattedError.extensions?.code || 'INTERNAL_SERVER_ERROR'
      const safeCodes = new Set([
        'UNAUTHENTICATED',
        'TOKEN_EXPIRED',
        'INVALID_TOKEN',
        'FORBIDDEN',
        'BAD_USER_INPUT',
        'GRAPHQL_VALIDATION_FAILED',
        'SERVICE_UNAVAILABLE'
      ])
      if (config.isProduction && !safeCodes.has(code)) {
        return {
          message: 'Internal server error',
          extensions: { code: 'INTERNAL_SERVER_ERROR' }
        }
      }
      return {
        message: sanitizeErrorMessage(formattedError.message),
        locations: formattedError.locations,
        path: formattedError.path,
        extensions: { code }
      }
    }
  })

  await apolloServer.start()

  app.use(
    '/graphql',
    expressMiddleware(apolloServer, {
      context: async ({ req }) => {
        const authCtx = extractAuthContext(req.headers)
        return {
          ...authCtx,
          nonce: req.headers.nonce || ''
        }
      }
    })
  )

  const httpServer = http.createServer(app)

  const subscriptionServer = SubscriptionServer.create(
    {
      schema,
      execute,
      subscribe,
      onConnect: async (connectionParams) => {
        const authCtx = extractAuthContext(connectionParams || {})
        return authCtx
      }
    },
    {
      server: httpServer,
      path: '/graphql'
    }
  )

  await new Promise((resolve) => {
    httpServer.listen(config.port, '0.0.0.0', resolve)
  })

  console.log(
    `[API] Server ready (${config.nodeEnv}) on port ${config.port} — GraphQL HTTP & WS at /graphql`
  )

  let shuttingDown = false
  const shutdown = async (signal) => {
    if (shuttingDown) return
    shuttingDown = true
    console.log(`[API] Received ${signal}. Shutting down gracefully...`)
    const forceTimer = setTimeout(() => {
      console.error('[API] Forced shutdown after timeout')
      process.exit(1)
    }, 10000)
    forceTimer.unref()

    try {
      subscriptionServer.close()
      await apolloServer.stop()
      await new Promise((resolve) => httpServer.close(resolve))
      await closePubSub()
      await disconnectDatabase()
      clearTimeout(forceTimer)
      process.exit(0)
    } catch (err) {
      console.error(`[API] Shutdown error: ${sanitizeErrorMessage(err)}`)
      process.exit(1)
    }
  }

  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))

  return { app, httpServer, apolloServer, subscriptionServer }
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error(`[API] Fatal startup error: ${sanitizeErrorMessage(err)}`)
    process.exit(1)
  })
}

module.exports = { startServer }
