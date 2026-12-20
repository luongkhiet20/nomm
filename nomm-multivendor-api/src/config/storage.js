const {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  DeleteObjectCommand,
  HeadBucketCommand
} = require('@aws-sdk/client-s3')
const config = require('./env')
const { sanitizeErrorMessage } = require('./database')

const ALLOWED_CONTENT_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf'
])

let s3Client = null

const getR2Client = () => {
  if (!config.r2.isConfigured) {
    throw new Error(
      'Cloudflare R2 storage is not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, and R2_ENDPOINT.'
    )
  }
  if (!s3Client) {
    s3Client = new S3Client({
      region: 'auto',
      endpoint: config.r2.endpoint,
      credentials: {
        accessKeyId: config.r2.accessKeyId,
        secretAccessKey: config.r2.secretAccessKey
      }
    })
  }
  return s3Client
}

/**
 * Sanitize object keys to prevent path traversal and inconsistent leading slashes.
 */
const sanitizeObjectKey = (rawKey) => {
  if (!rawKey || typeof rawKey !== 'string') {
    throw new Error('Object key is required')
  }
  const normalized = rawKey
    .replace(/\\/g, '/')
    .replace(/^\/+/, '')
    .replace(/\/+/g, '/')
    .trim()

  if (!normalized || normalized.includes('..') || /[\0\r\n]/.test(normalized)) {
    throw new Error('Invalid object key')
  }
  return normalized
}

/**
 * Build a unified public media URL from R2_PUBLIC_URL.
 * Switching from r2.dev to a Custom Domain in production only requires updating R2_PUBLIC_URL.
 */
const buildPublicUrl = (key) => {
  const safeKey = sanitizeObjectKey(key)
  if (!config.r2.publicUrl) {
    throw new Error('R2_PUBLIC_URL is not configured')
  }
  return `${config.r2.publicUrl}/${safeKey}`
}

const validateUploadInput = ({ body, contentType }) => {
  if (!body || (Buffer.isBuffer(body) && body.length === 0)) {
    throw new Error('File content cannot be empty')
  }
  const byteLength = Buffer.isBuffer(body)
    ? body.length
    : typeof body === 'string'
      ? Buffer.byteLength(body, 'utf8')
      : body.byteLength || 0

  if (byteLength > config.r2.maxFileSizeBytes) {
    throw new Error(
      `File size (${byteLength} bytes) exceeds maximum allowed limit of ${config.r2.maxFileSizeMb}MB`
    )
  }

  const normalizedType = String(contentType || '').split(';')[0].trim().toLowerCase()
  if (!ALLOWED_CONTENT_TYPES.has(normalizedType)) {
    throw new Error(`Unsupported content type: ${normalizedType || 'unknown'}`)
  }

  return { byteLength, contentType: normalizedType }
}

const uploadObject = async ({ key, body, contentType, cacheControl = 'public, max-age=31536000, immutable' }) => {
  const safeKey = sanitizeObjectKey(key)
  const validated = validateUploadInput({ body, contentType })
  const client = getR2Client()

  await client.send(
    new PutObjectCommand({
      Bucket: config.r2.bucketName,
      Key: safeKey,
      Body: body,
      ContentType: validated.contentType,
      CacheControl: cacheControl
    })
  )

  return {
    key: safeKey,
    bucket: config.r2.bucketName,
    contentType: validated.contentType,
    size: validated.byteLength,
    url: config.r2.publicUrl ? buildPublicUrl(safeKey) : null
  }
}

const headObject = async (key) => {
  const safeKey = sanitizeObjectKey(key)
  const client = getR2Client()
  return client.send(
    new HeadObjectCommand({
      Bucket: config.r2.bucketName,
      Key: safeKey
    })
  )
}

const getObject = async (key) => {
  const safeKey = sanitizeObjectKey(key)
  const client = getR2Client()
  return client.send(
    new GetObjectCommand({
      Bucket: config.r2.bucketName,
      Key: safeKey
    })
  )
}

const deleteObject = async (key) => {
  const safeKey = sanitizeObjectKey(key)
  const client = getR2Client()
  await client.send(
    new DeleteObjectCommand({
      Bucket: config.r2.bucketName,
      Key: safeKey
    })
  )
  return { deleted: true, key: safeKey }
}

const checkStorageHealth = async () => {
  if (!config.r2.isConfigured) {
    return {
      configured: false,
      status: 'not_configured',
      bucket: config.r2.bucketName || null
    }
  }
  try {
    const client = getR2Client()
    await client.send(new HeadBucketCommand({ Bucket: config.r2.bucketName }))
    return {
      configured: true,
      status: 'connected',
      bucket: config.r2.bucketName
    }
  } catch (err) {
    return {
      configured: true,
      status: 'error',
      bucket: config.r2.bucketName,
      error: sanitizeErrorMessage(err)
    }
  }
}

module.exports = {
  ALLOWED_CONTENT_TYPES,
  getR2Client,
  sanitizeObjectKey,
  buildPublicUrl,
  validateUploadInput,
  uploadObject,
  headObject,
  getObject,
  deleteObject,
  checkStorageHealth
}
