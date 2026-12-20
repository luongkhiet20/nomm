const express = require('express')
const config = require('../config/env')
const { getDatabaseHealth } = require('../config/database')
const { getPubSubHealth } = require('../graphql/pubsub')
const { extractAuthContext } = require('../utils/auth')

const router = express.Router()

router.get('/health', (_req, res) => {
  const db = getDatabaseHealth()
  const ok = db.status === 'connected'
  res.status(ok ? 200 : 503).json({
    status: ok ? 'ok' : 'degraded',
    environment: config.nodeEnv,
    database: db.database,
    dbStatus: db.status,
    storage: {
      provider: 'cloudflare-r2',
      configured: config.r2.isConfigured,
      bucket: config.r2.isConfigured ? config.r2.bucketName : null
    },
    pubsub: getPubSubHealth(),
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString()
  })
})

const ensureMapsKey = (res) => {
  if (!config.googleMapsApiKey) {
    res.status(503).json({
      error: { message: 'Google Maps API key is not configured on the backend.' }
    })
    return false
  }
  return true
}

router.get('/maps/autocomplete', async (req, res) => {
  if (!ensureMapsKey(res)) return
  try {
    const { input = '', language = 'en', types = 'geocode' } = req.query
    const params = new URLSearchParams({
      input: String(input),
      language: String(language),
      types: String(types),
      key: config.googleMapsApiKey
    })
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/place/autocomplete/json?${params.toString()}`
    )
    const data = await response.json()
    res.json({ data: data.predictions || [] })
  } catch {
    res.status(502).json({ error: { message: 'Failed to query Google Maps Autocomplete' } })
  }
})

router.get('/maps/place-details', async (req, res) => {
  if (!ensureMapsKey(res)) return
  try {
    const { placeId = '', language = 'en' } = req.query
    const params = new URLSearchParams({
      place_id: String(placeId),
      language: String(language),
      key: config.googleMapsApiKey
    })
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/place/details/json?${params.toString()}`
    )
    const data = await response.json()
    res.json({ data: data.result || null })
  } catch {
    res.status(502).json({ error: { message: 'Failed to query Google Maps Place Details' } })
  }
})

router.get('/maps/reverse-geocode', async (req, res) => {
  if (!ensureMapsKey(res)) return
  try {
    const { latitude = '', longitude = '', language = 'en' } = req.query
    const params = new URLSearchParams({
      latlng: `${latitude},${longitude}`,
      language: String(language),
      key: config.googleMapsApiKey
    })
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?${params.toString()}`
    )
    const data = await response.json()
    res.json({ data: data.results || [] })
  } catch {
    res.status(502).json({ error: { message: 'Failed to reverse geocode coordinates' } })
  }
})

router.get('/stripe/create-checkout-session', (req, res) => {
  const auth = extractAuthContext(req.headers)
  if (!auth.isAuth) {
    return res.status(401).json({ error: 'Authentication required' })
  }
  if (!config.stripeSecretKey) {
    return res.status(503).json({ error: 'Stripe is not configured on the backend' })
  }
  return res.status(501).json({ error: 'Stripe checkout handler ready for key integration' })
})

router.get('/paypal', (req, res) => {
  const auth = extractAuthContext(req.headers)
  if (!auth.isAuth && !req.query.id) {
    return res.status(401).json({ error: 'Authentication required' })
  }
  if (!config.paypalClientId || !config.paypalClientSecret) {
    return res.status(503).json({ error: 'PayPal is not configured on the backend' })
  }
  return res.status(501).json({ error: 'PayPal checkout handler ready for key integration' })
})

module.exports = router
