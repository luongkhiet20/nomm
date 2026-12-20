const mongoose = require('mongoose')

const subCategorySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    parentCategoryId: { type: String, required: true, index: true }
  },
  { timestamps: true, collection: 'sub_categories' }
)

module.exports = mongoose.model('SubCategory', subCategorySchema)
