const mongoose = require('mongoose');

const savingSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Reason or title of savings is required'],
    trim: true,
    maxlength: 120
  },
  amount: {
    type: Number,
    required: [true, 'Amount is required'],
    min: [0.01, 'Amount must be greater than zero']
  },
  type: {
    type: String,
    enum: ['credit', 'debit'],
    default: 'credit',
    required: true
  },
  category: {
    type: String,
    default: 'General Savings',
    trim: true
  },
  date: {
    type: Date,
    default: Date.now,
    required: true
  },
  scope: {
    type: String,
    enum: ['personal', 'room'],
    default: 'personal'
  },
  notes: {
    type: String,
    trim: true,
    default: ''
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  roomId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Room',
    default: null
  }
}, {
  timestamps: true
});

savingSchema.index({ user: 1, date: -1 });
savingSchema.index({ roomId: 1, date: -1 });

module.exports = mongoose.model('Saving', savingSchema);
