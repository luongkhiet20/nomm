const mongoose = require('mongoose')

const supportTicketSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['open', 'inProgress', 'closed'],
      default: 'open',
      index: true
    },
    category: { type: String, trim: true, default: 'general' },
    orderId: { type: String, default: null },
    otherDetails: { type: String, default: '' }
  },
  { timestamps: true, collection: 'support_tickets' }
)

supportTicketSchema.index({ user: 1, createdAt: -1 })

const ticketMessageSchema = new mongoose.Schema(
  {
    ticket: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SupportTicket',
      required: true,
      index: true
    },
    content: { type: String, required: true, trim: true },
    senderType: {
      type: String,
      enum: ['user', 'admin'],
      required: true
    },
    isRead: { type: Boolean, default: false }
  },
  { timestamps: true, collection: 'ticket_messages' }
)

ticketMessageSchema.index({ ticket: 1, createdAt: 1 })

const activitySchema = new mongoose.Schema(
  {
    groupId: { type: String, required: true, index: true },
    module: { type: String, required: true },
    screenPath: { type: String, default: '' },
    type: { type: String, required: true },
    details: { type: String, default: '' },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null }
  },
  { timestamps: true, collection: 'activities' }
)

activitySchema.index({ createdAt: -1 })

module.exports = {
  SupportTicket: mongoose.model('SupportTicket', supportTicketSchema),
  TicketMessage: mongoose.model('TicketMessage', ticketMessageSchema),
  Activity: mongoose.model('Activity', activitySchema)
}
