const Budget = require('../models/Budget');

// @desc    Get budget for a specific month/year
// @route   GET /api/budget
exports.getBudget = async (req, res) => {
  try {
    const { month = 9, year = 2026 } = req.query;
    let budget = await Budget.findOne({
      roomId: req.user.roomId,
      month: parseInt(month),
      year: parseInt(year)
    });

    if (!budget) {
      budget = { amount: 0, month: parseInt(month), year: parseInt(year) };
    }

    return res.json({ success: true, data: budget });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Set/Update budget
// @route   POST /api/budget
exports.setBudget = async (req, res) => {
  try {
    const { amount, month = 9, year = 2026 } = req.body;
    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Budget amount must be greater than 0' });
    }

    const budget = await Budget.findOneAndUpdate(
      { roomId: req.user.roomId, month: parseInt(month), year: parseInt(year) },
      { amount: parseFloat(amount), month: parseInt(month), year: parseInt(year), roomId: req.user.roomId },
      { new: true, upsert: true }
    );

    if (req.io) {
      req.io.to(req.user.roomId.toString()).emit('budget:updated', budget);
    }

    return res.json({ success: true, data: budget });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
