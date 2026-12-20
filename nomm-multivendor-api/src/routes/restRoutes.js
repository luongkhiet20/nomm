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

const NOMINATIM_HEADERS = {
  'User-Agent': 'NommMultivendorAPI/1.0 (food-delivery-multivendor)',
  Accept: 'application/json'
}

const extractGoogleCity = (addressComponents = []) => {
  if (!Array.isArray(addressComponents)) return ''
  const preferredTypes = [
    'locality',
    'administrative_area_level_2',
    'administrative_area_level_1',
    'sublocality_level_1',
    'sublocality'
  ]
  for (const type of preferredTypes) {
    const comp = addressComponents.find((c) => Array.isArray(c.types) && c.types.includes(type))
    if (comp?.long_name) return comp.long_name
  }
  return ''
}

const extractNominatimCity = (address = {}) => {
  return (
    address.city ||
    address.town ||
    address.village ||
    address.municipality ||
    address.city_district ||
    address.state ||
    address.county ||
    ''
  )
}

const fetchNominatimAutocomplete = async (input, language = 'en') => {
  const params = new URLSearchParams({
    q: String(input),
    format: 'json',
    addressdetails: '1',
    limit: '6',
    'accept-language': String(language || 'en')
  })
  const response = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
    headers: NOMINATIM_HEADERS
  })
  if (!response.ok) {
    throw new Error(`Nominatim search failed with status ${response.status}`)
  }
  const results = await response.json()
  if (!Array.isArray(results) || results.length === 0) {
    return { status: 'ZERO_RESULTS', predictions: [] }
  }
  const predictions = results.map((item, idx) => {
    const lat = Number(item.lat)
    const lng = Number(item.lon)
    const description = item.display_name || ''
    const placeId = `osm:${lat},${lng}:${encodeURIComponent(description)}`
    return {
      id: String(item.place_id || `${idx}-${lat}-${lng}`),
      placeId,
      description
    }
  })
  return { status: 'OK', predictions }
}

const fetchNominatimReverseGeocode = async (latitude, longitude, language = 'en') => {
  const params = new URLSearchParams({
    lat: String(latitude),
    lon: String(longitude),
    format: 'json',
    addressdetails: '1',
    'accept-language': String(language || 'en')
  })
  const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params.toString()}`, {
    headers: NOMINATIM_HEADERS
  })
  if (!response.ok) {
    throw new Error(`Nominatim reverse geocode failed with status ${response.status}`)
  }
  const data = await response.json()
  if (!data || data.error || !data.display_name) {
    return { status: 'ZERO_RESULTS', formattedAddress: '', city: '' }
  }
  return {
    status: 'OK',
    formattedAddress: data.display_name,
    city: extractNominatimCity(data.address)
  }
}

router.get('/maps/autocomplete', async (req, res) => {
  const { input = '', language = 'en', types = 'geocode' } = req.query
  const trimmedInput = String(input).trim()
  if (!trimmedInput) {
    return res.json({ data: { status: 'ZERO_RESULTS', predictions: [] } })
  }

  try {
    if (config.googleMapsApiKey) {
      const params = new URLSearchParams({
        input: trimmedInput,
        language: String(language),
        types: String(types),
        key: config.googleMapsApiKey
      })
      const response = await fetch(
        `https://maps.googleapis.com/maps/api/place/autocomplete/json?${params.toString()}`
      )
      const data = await response.json()
      if (data.status === 'OK' || data.status === 'ZERO_RESULTS') {
        const predictions = (data.predictions || []).map((p, idx) => ({
          id: p.place_id || String(idx),
          placeId: p.place_id,
          description: p.description
        }))
        return res.json({ data: { status: data.status, predictions } })
      }
    }

    const fallback = await fetchNominatimAutocomplete(trimmedInput, language)
    return res.json({ data: fallback })
  } catch {
    try {
      const fallback = await fetchNominatimAutocomplete(trimmedInput, language)
      return res.json({ data: fallback })
    } catch {
      return res.status(502).json({
        error: { message: 'Failed to search addresses. You can still enter your address manually.' }
      })
    }
  }
})

router.get('/maps/place-details', async (req, res) => {
  const { placeId = '', language = 'en' } = req.query
  const rawPlaceId = String(placeId).trim()
  if (!rawPlaceId) {
    return res.status(400).json({ error: { message: 'placeId is required' } })
  }

  if (rawPlaceId.startsWith('osm:')) {
    const rest = rawPlaceId.slice(4)
    const firstColon = rest.indexOf(':')
    const coordPart = firstColon >= 0 ? rest.slice(0, firstColon) : rest
    const encodedDesc = firstColon >= 0 ? rest.slice(firstColon + 1) : ''
    const [latStr, lngStr] = coordPart.split(',')
    const lat = Number(latStr)
    const lng = Number(lngStr)
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({ error: { message: 'Invalid location coordinates' } })
    }
    const formattedAddress = encodedDesc ? decodeURIComponent(encodedDesc) : `${lat}, ${lng}`
    return res.json({
      data: {
        status: 'OK',
        result: {
          geometry: { location: { lat, lng } },
          formatted_address: formattedAddress,
          name: formattedAddress
        }
      }
    })
  }

  if (!config.googleMapsApiKey) {
    return res.status(503).json({
      error: { message: 'Google Maps API key is not configured on the backend.' }
    })
  }

  try {
    const params = new URLSearchParams({
      place_id: rawPlaceId,
      language: String(language),
      key: config.googleMapsApiKey
    })
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/place/details/json?${params.toString()}`
    )
    const data = await response.json()
    return res.json({
      data: {
        status: data.status || 'ERROR',
        result: data.result || null,
        errorMessage: data.error_message || null
      }
    })
  } catch {
    return res.status(502).json({ error: { message: 'Failed to query place details' } })
  }
})

router.get('/maps/reverse-geocode', async (req, res) => {
  const { latitude = '', longitude = '', language = 'en' } = req.query
  const lat = Number(latitude)
  const lng = Number(longitude)
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return res.status(400).json({ error: { message: 'Valid latitude and longitude are required' } })
  }

  try {
    if (config.googleMapsApiKey) {
      const params = new URLSearchParams({
        latlng: `${lat},${lng}`,
        language: String(language),
        key: config.googleMapsApiKey
      })
      const response = await fetch(
        `https://maps.googleapis.com/maps/api/geocode/json?${params.toString()}`
      )
      const data = await response.json()
      if (data.status === 'OK' && Array.isArray(data.results) && data.results.length > 0) {
        const first = data.results[0]
        return res.json({
          data: {
            status: 'OK',
            formattedAddress: first.formatted_address || '',
            city: extractGoogleCity(first.address_components)
          }
        })
      }
      if (data.status === 'ZERO_RESULTS') {
        return res.json({ data: { status: 'ZERO_RESULTS', formattedAddress: '', city: '' } })
      }
    }

    const fallback = await fetchNominatimReverseGeocode(lat, lng, language)
    return res.json({ data: fallback })
  } catch {
    try {
      const fallback = await fetchNominatimReverseGeocode(lat, lng, language)
      return res.json({ data: fallback })
    } catch {
      return res.status(502).json({ error: { message: 'Failed to reverse geocode coordinates' } })
    }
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
