const Budget = require('../models/Budget');
const { isEmailConfigured } = require('../config/email');
const { checkRoomBudgetAlerts, checkPersonalBudgetAlerts } = require('../services/budgetAlertService');

// @desc    Get budget for a specific month/year (supports room & personal)
// @route   GET /api/budget
exports.getBudget = async (req, res) => {
  try {
    const now = new Date();
    const {
      month = now.getMonth() + 1,
      year = now.getFullYear(),
      budgetType = 'room'
    } = req.query;

    const m = parseInt(month);
    const y = parseInt(year);

    let query = { month: m, year: y };
    if (budgetType === 'personal') {
      query.userId = req.user._id;
      query.budgetType = 'personal';
    } else {
      query.roomId = req.user.roomId;
      query.budgetType = { $ne: 'personal' };
    }

    let budget = await Budget.findOne(query);

    if (!budget) {
      budget = {
        amount: 0,
        month: m,
        year: y,
        budgetType,
        notified80: false,
        notified100: false,
        lastNotifiedAt: null
      };
    }

    return res.json({
      success: true,
      data: budget,
      emailConfigured: isEmailConfigured()
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Set/Update budget (supports room & personal)
// @route   POST /api/budget
exports.setBudget = async (req, res) => {
  try {
    const now = new Date();
    const {
      amount,
      month = now.getMonth() + 1,
      year = now.getFullYear(),
      budgetType = 'room'
    } = req.body;

    const numAmount = parseFloat(amount);
    if (!numAmount || isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Budget amount must be greater than 0' });
    }

    const m = parseInt(month);
    const y = parseInt(year);

    let filter = { month: m, year: y };
    let updateData = {
      amount: numAmount,
      month: m,
      year: y,
      budgetType: budgetType === 'personal' ? 'personal' : 'room'
    };

    if (budgetType === 'personal') {
      filter.userId = req.user._id;
      filter.budgetType = 'personal';
      updateData.userId = req.user._id;
      updateData.roomId = null;
    } else {
      if (!req.user.roomId) {
        return res.status(400).json({ success: false, message: 'You must belong to a room to set a room budget' });
      }
      filter.roomId = req.user.roomId;
      filter.budgetType = { $ne: 'personal' };
      updateData.roomId = req.user.roomId;
      updateData.userId = null;
    }

    const budget = await Budget.findOneAndUpdate(
      filter,
      updateData,
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    // Evaluate budget alerts against the newly set target
    if (budgetType === 'personal') {
      checkPersonalBudgetAlerts({ userId: req.user._id, month: m, year: y, io: req.io }).catch(e => {
        console.error('⚠️ Error evaluating personal budget on setBudget:', e.message);
      });
    } else if (req.user.roomId) {
      checkRoomBudgetAlerts({ roomId: req.user.roomId, month: m, year: y, io: req.io }).catch(e => {
        console.error('⚠️ Error evaluating room budget on setBudget:', e.message);
      });
    }

    if (req.io && req.user.roomId && budgetType !== 'personal') {
      req.io.to(req.user.roomId.toString()).emit('budget:updated', budget);
    }

    return res.json({
      success: true,
      data: budget,
      emailConfigured: isEmailConfigured(),
      message: `${budgetType === 'personal' ? 'Personal' : 'Room'} budget updated successfully`
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
