const Reminder = require('../models/Reminder');

// @desc    Get all bill reminders for room
// @route   GET /api/reminders
exports.getReminders = async (req, res) => {
  try {
    const reminders = await Reminder.find({ roomId: req.user.roomId }).sort({ dueDate: 1 });
    return res.json({ success: true, data: reminders });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create a bill reminder
// @route   POST /api/reminders
exports.createReminder = async (req, res) => {
  try {
    const { title, amount, dueDate, category, recurring, frequency } = req.body;
    if (!title || !amount || !dueDate) {
      return res.status(400).json({ success: false, message: 'Title, amount and due date are required' });
    }

    const reminder = await Reminder.create({
      title: title.trim(),
      amount: parseFloat(amount),
      dueDate: parseInt(dueDate),
      category: category || 'Bills',
      recurring: recurring !== undefined ? Boolean(recurring) : true,
      frequency: frequency || 'monthly',
      roomId: req.user.roomId
    });

    if (req.io) {
      req.io.to(req.user.roomId.toString()).emit('reminder:created', reminder);
    }

    return res.status(201).json({ success: true, data: reminder });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Toggle paid status on reminder
// @route   PUT /api/reminders/:id/toggle
exports.toggleReminderPaid = async (req, res) => {
  try {
    const reminder = await Reminder.findById(req.params.id);
    if (!reminder) {
      return res.status(404).json({ success: false, message: 'Reminder not found' });
    }

    if (reminder.roomId.toString() !== req.user.roomId.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    reminder.isPaid = !reminder.isPaid;
    await reminder.save();

    if (req.io) {
      req.io.to(req.user.roomId.toString()).emit('reminder:updated', reminder);
    }

    return res.json({ success: true, data: reminder });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete reminder
// @route   DELETE /api/reminders/:id
exports.deleteReminder = async (req, res) => {
  try {
    const reminder = await Reminder.findById(req.params.id);
    if (!reminder) {
      return res.status(404).json({ success: false, message: 'Reminder not found' });
    }

    if (reminder.roomId.toString() !== req.user.roomId.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    await reminder.deleteOne();

    if (req.io) {
      req.io.to(req.user.roomId.toString()).emit('reminder:deleted', { id: req.params.id });
    }

    return res.json({ success: true, data: { id: req.params.id } });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
