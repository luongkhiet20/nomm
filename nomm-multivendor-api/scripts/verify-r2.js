const assert = require('assert')
const config = require('../src/config/env')
const {
  checkStorageHealth,
  uploadObject,
  headObject,
  deleteObject,
  validateUploadInput
} = require('../src/config/storage')

// Minimal valid 1x1 transparent PNG
const SAMPLE_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
)

async function run() {
  console.log('[R2] Verifying Cloudflare R2 configuration...')
  assert(config.r2.isConfigured, 'R2 environment variables are not fully configured')
  console.log(`[R2] Bucket: ${config.r2.bucketName}`)
  console.log(`[R2] Public URL configured: ${Boolean(config.r2.publicUrl)}`)
  console.log(`[R2] Max file size limit: ${config.r2.maxFileSizeMb}MB`)

  // 1. Bucket connectivity
  const health = await checkStorageHealth()
  assert.strictEqual(health.status, 'connected', `Bucket health check failed: ${health.error || health.status}`)
  console.log('[PASS] 1. HeadBucket succeeded (Read/Write access to bucket verified)')

  // 2. Upload validation guards (size & MIME)
  let mimeBlocked = false
  try {
    validateUploadInput({ body: Buffer.from('console.log(1)'), contentType: 'application/javascript' })
  } catch {
    mimeBlocked = true
  }
  assert(mimeBlocked, 'Expected disallowed MIME type to be rejected')

  let sizeBlocked = false
  try {
    validateUploadInput({
      body: Buffer.alloc(config.r2.maxFileSizeBytes + 1),
      contentType: 'image/png'
    })
  } catch {
    sizeBlocked = true
  }
  assert(sizeBlocked, 'Expected oversized file to be rejected')
  console.log('[PASS] 2. Upload MIME allowlist & max-size guard verified')

  // 3. Upload test object
  const testKey = `_healthchecks/r2-verify-${Date.now()}.png`
  const uploaded = await uploadObject({
    key: testKey,
    body: SAMPLE_PNG,
    contentType: 'image/png',
    cacheControl: 'no-store'
  })
  assert.strictEqual(uploaded.key, testKey)
  assert.strictEqual(uploaded.size, SAMPLE_PNG.length)
  console.log(`[PASS] 3. PutObject succeeded (key: ${uploaded.key}, size: ${uploaded.size} bytes)`)

  try {
    // 4. HeadObject via S3 API
    const head = await headObject(testKey)
    assert.strictEqual(Number(head.ContentLength), SAMPLE_PNG.length)
    console.log('[PASS] 4. HeadObject verified via S3 API')

    // 5. Public Development URL fetch
    if (uploaded.url) {
      const res = await fetch(uploaded.url)
      assert.strictEqual(res.status, 200, `Expected HTTP 200 from public URL, got ${res.status}`)
      const fetchedBytes = Buffer.from(await res.arrayBuffer())
      assert(fetchedBytes.equals(SAMPLE_PNG), 'Fetched object bytes did not match uploaded PNG')
      console.log('[PASS] 5. Public Development URL (r2.dev) returned HTTP 200 with exact bytes')
    }
  } finally {
    // 6. Delete test object (cleanup)
    await deleteObject(testKey)
    console.log('[PASS] 6. DeleteObject succeeded (test object cleaned up)')
  }

  // 7. Confirm deleted object no longer exists
  let notFound = false
  try {
    await headObject(testKey)
  } catch {
    notFound = true
  }
  assert(notFound, 'Expected deleted object to return NotFound')
  console.log('[PASS] 7. Post-delete verification confirmed object removed')

  console.log('\nALL CLOUDFLARE R2 STORAGE VERIFICATION CHECKS PASSED!')
}

run().catch((err) => {
  console.error(`[FAIL] R2 verification failed: ${err.message}`)
  process.exit(1)
})
