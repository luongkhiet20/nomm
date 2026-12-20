const mongoose = require('mongoose')

const chatMessageSchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true
    },
    message: { type: String, default: '', trim: true },
    image: { type: String, default: null },
    user: {
      id: { type: String, required: true },
      name: { type: String, default: '' }
    },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true, collection: 'chat_messages' }
)

chatMessageSchema.index({ order: 1, createdAt: 1 })

module.exports = mongoose.model('ChatMessage', chatMessageSchema)
