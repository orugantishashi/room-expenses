const mongoose = require('mongoose');
const Expense = require('../models/Expense');
const { evaluateBudgetAlerts } = require('../services/budgetAlertService');

// @desc    Get all expenses for the current user's room
// @route   GET /api/expenses
exports.getExpenses = async (req, res) => {
  try {
    const userId = req.user ? (req.user._id || req.user.id) : null;
    let roomId = req.user ? (req.user.roomId ? (req.user.roomId._id || req.user.roomId) : null) : null;

    if (!roomId && userId) {
      const User = require('../models/User');
      const Room = require('../models/Room');
      const dbUser = await User.findById(userId);
      if (dbUser && dbUser.roomId) {
        roomId = dbUser.roomId;
      } else {
        const defaultRoom = await Room.findOne({ roomCode: 'BPN302' });
        if (defaultRoom) roomId = defaultRoom._id;
      }
    }

    if (!roomId) {
      return res.status(400).json({ success: false, message: 'User is not part of any room' });
    }

    const { month, year, search, category, paidBy, expenseType, sortBy = 'dateDesc' } = req.query;
    let query = { roomId };

    // Month & Year Filter
    if (month && year && month !== 'all') {
      const m = parseInt(month) - 1; // 0-indexed in JS Date
      const y = parseInt(year);
      const startDate = new Date(y, m, 1, 0, 0, 0, 0);
      const endDate = new Date(y, m + 1, 0, 23, 59, 59, 999);
      query.date = { $gte: startDate, $lte: endDate };
    }

    // Category Filter
    if (category && category !== 'All') {
      query.category = category;
    }

    // PaidBy Filter
    if (paidBy && paidBy !== 'All') {
      query.paidBy = paidBy;
    }

    // Shared vs Personal Filter
    if (expenseType && expenseType !== 'All') {
      query.expenseType = expenseType;
    }

    // Text Search
    if (search && search.trim() !== '') {
      query.description = { $regex: search.trim(), $options: 'i' };
    }

    let sortOptions = {};
    if (sortBy === 'dateDesc') sortOptions = { date: -1, createdAt: -1 };
    else if (sortBy === 'dateAsc') sortOptions = { date: 1, createdAt: 1 };
    else if (sortBy === 'amountDesc') sortOptions = { amount: -1 };
    else if (sortBy === 'amountAsc') sortOptions = { amount: 1 };

    const expenses = await Expense.find(query)
      .populate('paidBy', 'name email _id')
      .populate('createdBy', 'name email _id')
      .sort(sortOptions);

    return res.json({
      success: true,
      count: expenses.length,
      data: expenses,
      expenses: expenses
    });
  } catch (error) {
    console.error('Get expenses error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single expense by ID
// @route   GET /api/expenses/:id
exports.getExpenseById = async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id)
      .populate('paidBy', 'name email _id')
      .populate('createdBy', 'name email _id');

    if (!expense) {
      return res.status(404).json({ success: false, message: 'Expense not found' });
    }

    const roomId = req.user.roomId ? (req.user.roomId._id || req.user.roomId) : null;
    if (roomId && expense.roomId.toString() !== roomId.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized room access' });
    }

    return res.json({ success: true, data: expense, expense: expense });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add a new expense
// @route   POST /api/expenses
exports.createExpense = async (req, res) => {
  console.log('📥 POST /api/expenses received');
  try {
    if (!req.user || (!req.user._id && !req.user.id)) {
      console.error('❌ POST /api/expenses failed: req.user is undefined');
      return res.status(401).json({ success: false, message: 'Unauthorized. User authentication required.' });
    }

    const userId = req.user._id || req.user.id;
    let roomId = req.user.roomId ? (req.user.roomId._id || req.user.roomId) : null;

    if (!roomId) {
      const User = require('../models/User');
      const Room = require('../models/Room');
      const dbUser = await User.findById(userId);
      if (dbUser && dbUser.roomId) {
        roomId = dbUser.roomId;
      } else {
        const defaultRoom = await Room.findOne({ roomCode: 'BPN302' });
        if (defaultRoom) {
          roomId = defaultRoom._id;
          if (dbUser) {
            dbUser.roomId = defaultRoom._id;
            await dbUser.save();
          }
        }
      }
    }

    if (!roomId) {
      console.error('❌ POST /api/expenses failed: User is not assigned to any room');
      return res.status(400).json({ success: false, message: 'User is not assigned to any room. Please join or create a room first.' });
    }

    const { amount, description, category, paidBy, expenseType, date, notes, recurring, frequency } = req.body;

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Amount must be greater than 0' });
    }

    if (!description || !description.trim()) {
      return res.status(400).json({ success: false, message: 'Description is required' });
    }

    if (!category || !category.trim()) {
      return res.status(400).json({ success: false, message: 'Category is required' });
    }

    // Safely extract and validate paidBy ObjectId
    let validPaidBy = userId;
    if (paidBy && paidBy !== 'undefined' && paidBy !== 'null') {
      const paidById = (typeof paidBy === 'object' && paidBy._id) ? paidBy._id : paidBy;
      if (mongoose.Types.ObjectId.isValid(paidById)) {
        validPaidBy = paidById;
      }
    }

    const parsedDate = date ? new Date(date) : new Date();

    const expense = await Expense.create({
      amount: numAmount,
      description: description.trim(),
      category: category.trim(),
      paidBy: validPaidBy,
      expenseType: expenseType === 'personal' ? 'personal' : 'shared',
      date: isNaN(parsedDate.getTime()) ? new Date() : parsedDate,
      notes: notes ? notes.trim() : '',
      roomId: roomId,
      createdBy: userId,
      recurring: Boolean(recurring),
      frequency: ['monthly', 'weekly', 'none'].includes(frequency) ? frequency : 'none'
    });

    console.log(`✅ Expense saved successfully: ${expense._id}`);

    const populatedExpense = await Expense.findById(expense._id)
      .populate('paidBy', 'name email _id')
      .populate('createdBy', 'name email _id');

    // Emit socket event if io is available
    if (req.io) {
      req.io.to(roomId.toString()).emit('expense:created', populatedExpense);
    }

    // Trigger asynchronous budget threshold checks (does not block HTTP response)
    evaluateBudgetAlerts({
      roomId: expense.roomId,
      userId: expense.paidBy,
      date: expense.date,
      expenseType: expense.expenseType,
      io: req.io
    });

    return res.status(201).json({
      success: true,
      expense: populatedExpense,
      data: populatedExpense
    });
  } catch (error) {
    console.error('❌ Create expense error:', error.message);
    return res.status(500).json({ success: false, message: error.message || 'Server error saving expense' });
  }
};

// @desc    Update an expense
// @route   PUT /api/expenses/:id
exports.updateExpense = async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ success: false, message: 'Expense not found' });
    }

    const roomId = req.user.roomId ? (req.user.roomId._id || req.user.roomId) : null;
    if (roomId && expense.roomId.toString() !== roomId.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized room access' });
    }

    // Preserve previous state for budget period recalculation if date/type changed
    const oldDate = new Date(expense.date);
    const oldExpenseType = expense.expenseType;
    const oldPaidBy = expense.paidBy;
    const oldRoomId = expense.roomId;

    const { amount, description, category, paidBy, expenseType, date, notes, recurring, frequency } = req.body;

    if (amount !== undefined) expense.amount = parseFloat(amount);
    if (description !== undefined) expense.description = description.trim();
    if (category !== undefined) expense.category = category.trim();
    if (paidBy !== undefined && paidBy !== 'undefined' && paidBy !== 'null') {
      const paidById = (typeof paidBy === 'object' && paidBy._id) ? paidBy._id : paidBy;
      if (mongoose.Types.ObjectId.isValid(paidById)) {
        expense.paidBy = paidById;
      }
    }
    if (expenseType !== undefined) expense.expenseType = expenseType;
    if (date !== undefined) expense.date = new Date(date);
    if (notes !== undefined) expense.notes = notes.trim();
    if (recurring !== undefined) expense.recurring = Boolean(recurring);
    if (frequency !== undefined) expense.frequency = frequency;

    await expense.save();

    const updatedExpense = await Expense.findById(expense._id)
      .populate('paidBy', 'name email _id')
      .populate('createdBy', 'name email _id');

    if (req.io && roomId) {
      req.io.to(roomId.toString()).emit('expense:updated', updatedExpense);
    }

    // Trigger asynchronous budget threshold checks for new and previous periods
    evaluateBudgetAlerts({
      roomId: expense.roomId,
      userId: expense.paidBy,
      date: expense.date,
      expenseType: expense.expenseType,
      io: req.io
    });

    const isMonthDiff = oldDate.getMonth() !== expense.date.getMonth() || oldDate.getFullYear() !== expense.date.getFullYear();
    const isTypeDiff = oldExpenseType !== expense.expenseType;
    if (isMonthDiff || isTypeDiff) {
      evaluateBudgetAlerts({
        roomId: oldRoomId,
        userId: oldPaidBy,
        date: oldDate,
        expenseType: oldExpenseType,
        io: req.io
      });
    }

    return res.json({
      success: true,
      expense: updatedExpense,
      data: updatedExpense
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete an expense
// @route   DELETE /api/expenses/:id
exports.deleteExpense = async (req, res) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ success: false, message: 'Expense not found' });
    }

    const roomId = req.user.roomId ? (req.user.roomId._id || req.user.roomId) : null;
    if (roomId && expense.roomId.toString() !== roomId.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized room access' });
    }

    // Check Room deletion policy: If 'anyone', all roommates can delete; else only Room Admin can delete
    const Room = require('../models/Room');
    const room = roomId ? await Room.findById(roomId) : null;
    const isAdmin = room && room.createdBy && (room.createdBy.toString() === req.user._id.toString());
    const canDelete = isAdmin || (room && room.deletionPolicy === 'anyone');
    if (!canDelete) {
      return res.status(403).json({
        success: false,
        message: 'Permission denied: Room settings restrict deletion to the Admin only.'
      });
    }

    const expenseDesc = expense.description;
    const expenseAmt = expense.amount;
    const delDate = new Date(expense.date);
    const delType = expense.expenseType;
    const delPaidBy = expense.paidBy;
    const delRoomId = expense.roomId;

    await expense.deleteOne();

    if (req.io && roomId) {
      req.io.to(roomId.toString()).emit('expense:deleted', {
        id: req.params.id,
        deletedBy: req.user.name,
        description: expenseDesc,
        amount: expenseAmt,
        notify: true
      });
    }

    // Trigger asynchronous budget threshold checks to adjust alert tracking if spend dropped
    evaluateBudgetAlerts({
      roomId: delRoomId,
      userId: delPaidBy,
      date: delDate,
      expenseType: delType,
      io: req.io
    });

    return res.json({
      success: true,
      data: { id: req.params.id }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

