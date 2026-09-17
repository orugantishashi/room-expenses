const mongoose = require('mongoose');

const reminderSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  amount: {
    type: Number,
    required: true
  },
  dueDate: {
    type: Number, // Day of month (1-31)
    required: true
  },
  category: {
    type: String,
    default: 'Bills'
  },
  recurring: {
    type: Boolean,
    default: true
  },
  frequency: {
    type: String,
    enum: ['monthly', 'weekly'],
    default: 'monthly'
  },
  isPaid: {
    type: Boolean,
    default: false
  },
  roomId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Room',
    required: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Reminder', reminderSchema);
