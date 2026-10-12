const mongoose = require('mongoose');

const expenseSchema = new mongoose.Schema({
  amount: {
    type: Number,
    required: [true, 'Amount is required'],
    min: [0.01, 'Amount must be greater than 0']
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    trim: true
  },
  paidBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Paid by member is required']
  },
  expenseType: {
    type: String,
    enum: ['shared', 'personal'],
    default: 'shared'
  },
  date: {
    type: Date,
    default: Date.now,
    required: true
  },
  notes: {
    type: String,
    default: '',
    trim: true
  },
  roomId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Room',
    required: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  recurring: {
    type: Boolean,
    default: false
  },
  frequency: {
    type: String,
    enum: ['monthly', 'weekly', 'none'],
    default: 'none'
  }
}, {
  timestamps: true
});

expenseSchema.index({ roomId: 1, date: -1 });
expenseSchema.index({ roomId: 1, category: 1 });
expenseSchema.index({ roomId: 1, paidBy: 1 });

module.exports = mongoose.model('Expense', expenseSchema);
