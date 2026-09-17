const Expense = require('../models/Expense');

// @desc    Get all expenses for the current user's room
// @route   GET /api/expenses
exports.getExpenses = async (req, res) => {
  try {
    if (!req.user.roomId) {
      return res.status(400).json({ success: false, message: 'User is not part of any room' });
    }

    const { month, year, search, category, paidBy, expenseType, sortBy = 'dateDesc' } = req.query;
    let query = { roomId: req.user.roomId };

    // Month & Year Filter
    if (month && year) {
      const m = parseInt(month) - 1; // 0-indexed in JS Date
      const y = parseInt(year);
      const startDate = new Date(y, m, 1);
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
      data: expenses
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

    if (expense.roomId.toString() !== req.user.roomId.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized room access' });
    }

    return res.json({ success: true, data: expense });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add a new expense
// @route   POST /api/expenses
exports.createExpense = async (req, res) => {
  try {
    if (!req.user.roomId) {
      return res.status(400).json({ success: false, message: 'User is not in a room' });
    }

    const { amount, description, category, paidBy, expenseType, date, notes, recurring, frequency } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Amount must be greater than 0' });
    }

    if (!description || !description.trim()) {
      return res.status(400).json({ success: false, message: 'Description is required' });
    }

    if (!category) {
      return res.status(400).json({ success: false, message: 'Category is required' });
    }

    const expense = await Expense.create({
      amount: parseFloat(amount),
      description: description.trim(),
      category: category.trim(),
      paidBy: paidBy || req.user._id,
      expenseType: expenseType || 'shared',
      date: date ? new Date(date) : new Date(),
      notes: notes ? notes.trim() : '',
      roomId: req.user.roomId,
      createdBy: req.user._id,
      recurring: Boolean(recurring),
      frequency: frequency || 'none'
    });

    const populatedExpense = await Expense.findById(expense._id)
      .populate('paidBy', 'name email _id')
      .populate('createdBy', 'name email _id');

    // Emit socket event if io is available
    if (req.io) {
      req.io.to(req.user.roomId.toString()).emit('expense:created', populatedExpense);
    }

    return res.status(201).json({
      success: true,
      data: populatedExpense
    });
  } catch (error) {
    console.error('Create expense error:', error);
    return res.status(500).json({ success: false, message: error.message });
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

    if (expense.roomId.toString() !== req.user.roomId.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized room access' });
    }

    const { amount, description, category, paidBy, expenseType, date, notes, recurring, frequency } = req.body;

    if (amount !== undefined) expense.amount = parseFloat(amount);
    if (description !== undefined) expense.description = description.trim();
    if (category !== undefined) expense.category = category.trim();
    if (paidBy !== undefined) expense.paidBy = paidBy;
    if (expenseType !== undefined) expense.expenseType = expenseType;
    if (date !== undefined) expense.date = new Date(date);
    if (notes !== undefined) expense.notes = notes.trim();
    if (recurring !== undefined) expense.recurring = Boolean(recurring);
    if (frequency !== undefined) expense.frequency = frequency;

    await expense.save();

    const updatedExpense = await Expense.findById(expense._id)
      .populate('paidBy', 'name email _id')
      .populate('createdBy', 'name email _id');

    if (req.io) {
      req.io.to(req.user.roomId.toString()).emit('expense:updated', updatedExpense);
    }

    return res.json({
      success: true,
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

    if (expense.roomId.toString() !== req.user.roomId.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized room access' });
    }

    await expense.deleteOne();

    if (req.io) {
      req.io.to(req.user.roomId.toString()).emit('expense:deleted', { id: req.params.id });
    }

    return res.json({
      success: true,
      data: { id: req.params.id }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
