const Saving = require('../models/Saving');

// @desc    Get savings entries with monthly & yearly analytics
// @route   GET /api/savings
// @access  Private
exports.getSavings = async (req, res) => {
  try {
    const { year, month, scope } = req.query;
    const currentYear = parseInt(year) || new Date().getFullYear();
    const currentMonth = month !== undefined && month !== '' ? parseInt(month) : null;

    let filter = { user: req.user._id };
    if (scope === 'room' && req.user.roomId) {
      filter = { roomId: req.user.roomId };
    } else if (scope === 'all' && req.user.roomId) {
      filter = {
        $or: [
          { user: req.user._id },
          { roomId: req.user.roomId }
        ]
      };
    }

    // Build date bounds
    const startOfYear = new Date(currentYear, 0, 1);
    const endOfYear = new Date(currentYear, 11, 31, 23, 59, 59, 999);

    let listFilter = {
      ...filter,
      date: { $gte: startOfYear, $lte: endOfYear }
    };

    if (currentMonth) {
      const startOfMonth = new Date(currentYear, currentMonth - 1, 1);
      const endOfMonth = new Date(currentYear, currentMonth, 0, 23, 59, 59, 999);
      listFilter.date = { $gte: startOfMonth, $lte: endOfMonth };
    }

    // Fetch entries
    const savings = await Saving.find(listFilter)
      .populate('user', 'name email')
      .sort({ date: -1, createdAt: -1 });

    // Calculate whole-year summary (credit vs debit)
    const allYearEntries = await Saving.find({
      ...filter,
      date: { $gte: startOfYear, $lte: endOfYear }
    });

    let totalYearCredit = 0;
    let totalYearDebit = 0;
    const monthlyStats = Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      credit: 0,
      debit: 0,
      net: 0,
      count: 0
    }));

    allYearEntries.forEach(item => {
      const m = new Date(item.date).getMonth(); // 0 to 11
      const amt = Number(item.amount) || 0;
      if (item.type === 'credit') {
        totalYearCredit += amt;
        monthlyStats[m].credit += amt;
      } else {
        totalYearDebit += amt;
        monthlyStats[m].debit += amt;
      }
      monthlyStats[m].count += 1;
    });

    monthlyStats.forEach(m => {
      m.net = m.credit - m.debit;
    });

    const netYearSavings = totalYearCredit - totalYearDebit;

    // Current selected month summary
    let currentMonthCredit = 0;
    let currentMonthDebit = 0;
    savings.forEach(item => {
      const amt = Number(item.amount) || 0;
      if (item.type === 'credit') {
        currentMonthCredit += amt;
      } else {
        currentMonthDebit += amt;
      }
    });

    return res.json({
      success: true,
      data: savings,
      summary: {
        year: currentYear,
        month: currentMonth,
        monthCredit: currentMonthCredit,
        monthDebit: currentMonthDebit,
        monthNet: currentMonthCredit - currentMonthDebit,
        totalYearCredit,
        totalYearDebit,
        netYearSavings,
        monthlyStats
      }
    });
  } catch (error) {
    console.error('Get savings error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add a saving entry
// @route   POST /api/savings
// @access  Private
exports.createSaving = async (req, res) => {
  try {
    const { title, amount, type, category, date, notes, scope } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Please provide a title/reason for savings' });
    }
    if (!amount || Number(amount) <= 0) {
      return res.status(400).json({ success: false, message: 'Please provide a valid positive amount' });
    }

    const savingScope = scope === 'room' && req.user.roomId ? 'room' : 'personal';

    const saving = await Saving.create({
      title: title.trim(),
      amount: Number(amount),
      type: type === 'debit' ? 'debit' : 'credit',
      category: category && category.trim() ? category.trim() : 'General Savings',
      date: date ? new Date(date) : new Date(),
      notes: notes ? notes.trim() : '',
      scope: savingScope,
      user: req.user._id,
      roomId: savingScope === 'room' ? req.user.roomId : null
    });

    const populatedSaving = await Saving.findById(saving._id).populate('user', 'name email');

    if (req.io && savingScope === 'room' && req.user.roomId) {
      req.io.to(req.user.roomId.toString()).emit('saving:created', populatedSaving);
    }

    return res.status(201).json({
      success: true,
      message: 'Saving entry logged successfully',
      data: populatedSaving
    });
  } catch (error) {
    console.error('Create saving error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update a saving entry
// @route   PUT /api/savings/:id
// @access  Private
exports.updateSaving = async (req, res) => {
  try {
    const saving = await Saving.findById(req.params.id);
    if (!saving) {
      return res.status(404).json({ success: false, message: 'Saving entry not found' });
    }

    if (saving.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this saving entry' });
    }

    const { title, amount, type, category, date, notes, scope } = req.body;
    if (title) saving.title = title.trim();
    if (amount) saving.amount = Number(amount);
    if (type) saving.type = type === 'debit' ? 'debit' : 'credit';
    if (category) saving.category = category.trim();
    if (date) saving.date = new Date(date);
    if (notes !== undefined) saving.notes = notes.trim();
    if (scope) {
      saving.scope = scope === 'room' && req.user.roomId ? 'room' : 'personal';
      saving.roomId = saving.scope === 'room' ? req.user.roomId : null;
    }

    await saving.save();
    const updated = await Saving.findById(saving._id).populate('user', 'name email');

    if (req.io) {
      if (updated.scope === 'room' && updated.roomId) {
        req.io.to(updated.roomId.toString()).emit('saving:updated', updated);
      } else {
        req.io.to(`user:${req.user._id}`).emit('saving:updated', updated);
      }
    }

    return res.json({
      success: true,
      message: 'Saving entry updated successfully',
      data: updated
    });
  } catch (error) {
    console.error('Update saving error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete a saving entry
// @route   DELETE /api/savings/:id
// @access  Private
exports.deleteSaving = async (req, res) => {
  try {
    const saving = await Saving.findById(req.params.id);
    if (!saving) {
      return res.status(404).json({ success: false, message: 'Saving entry not found' });
    }

    if (saving.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this saving entry' });
    }

    const savingRoomId = saving.scope === 'room' && saving.roomId ? saving.roomId.toString() : null;
    const savingUserId = saving.user.toString();

    await Saving.findByIdAndDelete(req.params.id);

    if (req.io) {
      if (savingRoomId) {
        req.io.to(savingRoomId).emit('saving:deleted', { _id: req.params.id });
      } else {
        req.io.to(`user:${savingUserId}`).emit('saving:deleted', { _id: req.params.id });
      }
    }

    return res.json({
      success: true,
      message: 'Saving entry deleted successfully'
    });
  } catch (error) {
    console.error('Delete saving error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};
