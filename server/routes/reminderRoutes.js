const express = require('express');
const router = express.Router();
const { getReminders, createReminder, toggleReminderPaid, deleteReminder } = require('../controllers/reminderController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', getReminders);
router.post('/', createReminder);
router.put('/:id/toggle', toggleReminderPaid);
router.delete('/:id', deleteReminder);

module.exports = router;
