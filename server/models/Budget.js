const mongoose = require('mongoose');

const budgetSchema = new mongoose.Schema({
  amount: {
    type: Number,
    required: true,
    default: 0
  },
  month: {
    type: Number, // 1-12
    required: true
  },
  year: {
    type: Number, // e.g. 2026
    required: true
  },
  roomId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Room',
    default: null
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  budgetType: {
    type: String,
    enum: ['room', 'personal'],
    default: 'room'
  },
  // Notification tracking: Prevents duplicate emails per budget period
  notified80: {
    type: Boolean,
    default: false
  },
  notified100: {
    type: Boolean,
    default: false
  },
  lastNotifiedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

budgetSchema.index({ roomId: 1, month: 1, year: 1, budgetType: 1 });
budgetSchema.index({ userId: 1, month: 1, year: 1, budgetType: 1 });

module.exports = mongoose.model('Budget', budgetSchema);
