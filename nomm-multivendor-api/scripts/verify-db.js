const mongoose = require('mongoose')
const { connectDatabase, disconnectDatabase } = require('../src/config/database')
const models = require('../src/models')

async function verifyDatabase() {
  try {
    const conn = await connectDatabase()
    console.log(`Connected database name: ${conn.name}`)
    if (conn.name !== 'nomm') {
      throw new Error(`Expected database name "nomm", got "${conn.name}"`)
    }

    const existingCollections = await conn.db.listCollections().toArray()
    console.log(
      `Existing collections before index sync (${existingCollections.length}):`,
      existingCollections.map((c) => c.name).sort()
    )

    const modelEntries = Object.entries(models)
    console.log(`Creating/verifying collections and indexes for ${modelEntries.length} models...`)

    for (const [modelName, Model] of modelEntries) {
      await Model.createCollection().catch(() => {})
      await Model.createIndexes()
      const indexes = await Model.collection.indexes()
      console.log(
        `  - ${modelName} -> collection "${Model.collection.name}" (${indexes.length} indexes)`
      )
    }

    const finalCollections = await conn.db.listCollections().toArray()
    console.log(
      `Verified collections in "${conn.name}" (${finalCollections.length}):`,
      finalCollections.map((c) => c.name).sort()
    )
  } finally {
    await disconnectDatabase()
  }
}

verifyDatabase().catch((err) => {
  console.error('Database verification failed:', err.message)
  process.exit(1)
})
