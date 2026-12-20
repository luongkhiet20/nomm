const { PubSub } = require('graphql-subscriptions')
const config = require('../config/env')
const { sanitizeErrorMessage } = require('../config/database')

const EVENTS = {
  ORDER_STATUS_CHANGED: 'ORDER_STATUS_CHANGED',
  SUBSCRIPTION_ORDER: 'SUBSCRIPTION_ORDER',
  SUBSCRIPTION_ORDER_TRACKING: 'SUBSCRIPTION_ORDER_TRACKING',
  SUBSCRIPTION_RIDER_LOCATION: 'SUBSCRIPTION_RIDER_LOCATION',
  SUBSCRIPTION_NEW_MESSAGE: 'SUBSCRIPTION_NEW_MESSAGE'
}

let pubsubInstance = null
let pubsubMode = 'in-memory'
let publisherClient = null
let subscriberClient = null

const createRedisClient = (Redis, url, role) => {
  const useTls = url.startsWith('rediss://')
  const client = new Redis(url, {
    ...(useTls ? { tls: {} } : {}),
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
    retryStrategy: (times) => Math.min(times * 200, 5000)
  })

  client.on('connect', () => {
    console.log(`[PubSub] Redis ${role} connected (TLS: ${useTls})`)
  })
  client.on('reconnecting', () => {
    console.warn(`[PubSub] Redis ${role} reconnecting...`)
  })
  client.on('error', (err) => {
    console.error(`[PubSub] Redis ${role} error: ${sanitizeErrorMessage(err)}`)
  })

  return client
}

const initPubSub = () => {
  if (pubsubInstance) return pubsubInstance

  if (config.redisUrl) {
    const Redis = require('ioredis')
    const { RedisPubSub } = require('graphql-redis-subscriptions')

    publisherClient = createRedisClient(Redis, config.redisUrl, 'publisher')
    subscriberClient = createRedisClient(Redis, config.redisUrl, 'subscriber')

    pubsubInstance = new RedisPubSub({
      publisher: publisherClient,
      subscriber: subscriberClient
    })
    pubsubMode = 'redis'
    return pubsubInstance
  }

  pubsubInstance = new PubSub()
  pubsubMode = 'in-memory'
  return pubsubInstance
}

const pubsub = initPubSub()

const getPubSubHealth = () => {
  if (pubsubMode === 'redis') {
    return {
      mode: 'redis',
      publisher: publisherClient?.status || 'unknown',
      subscriber: subscriberClient?.status || 'unknown'
    }
  }
  return { mode: 'in-memory', status: 'ready' }
}

const closePubSub = async () => {
  if (pubsubMode === 'redis') {
    await Promise.allSettled([
      publisherClient?.quit(),
      subscriberClient?.quit()
    ])
    console.log('[PubSub] Redis connections closed gracefully')
  }
}

module.exports = {
  pubsub,
  EVENTS,
  getPubSubHealth,
  closePubSub
}
