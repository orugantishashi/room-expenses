const Expense = require('../models/Expense');
const Room = require('../models/Room');
const Budget = require('../models/Budget');
const User = require('../models/User');

// Helper to compute simplified pairwise settlement
const calculateSettlements = (sharedExpenses, members) => {
  const memberBalances = {};
  
  // Initialize balance for each member
  members.forEach(m => {
    memberBalances[m._id.toString()] = {
      _id: m._id,
      name: m.name,
      email: m.email,
      paidShared: 0,
      paidPersonal: 0,
      equalShare: 0,
      netBalance: 0 // positive = owed money, negative = owes money
    };
  });

  let totalShared = 0;
  sharedExpenses.forEach(exp => {
    totalShared += exp.amount;
    const payerId = exp.paidBy ? (exp.paidBy._id ? exp.paidBy._id.toString() : exp.paidBy.toString()) : null;
    if (payerId && memberBalances[payerId]) {
      memberBalances[payerId].paidShared += exp.amount;
    }
  });

  const memberCount = Object.keys(memberBalances).length || 1;
  const equalSharePerMember = totalShared / memberCount;

  Object.keys(memberBalances).forEach(mId => {
    const mb = memberBalances[mId];
    mb.equalShare = Math.round(equalSharePerMember * 100) / 100;
    mb.netBalance = Math.round((mb.paidShared - mb.equalShare) * 100) / 100;
  });

  // Calculate pairwise debts (greedy balance resolution)
  const creditors = [];
  const debtors = [];

  Object.values(memberBalances).forEach(mb => {
    if (mb.netBalance > 0.01) {
      creditors.push({ ...mb, amountOwed: mb.netBalance });
    } else if (mb.netBalance < -0.01) {
      debtors.push({ ...mb, amountDue: Math.abs(mb.netBalance) });
    }
  });

  const transfers = [];
  let cIdx = 0;
  let dIdx = 0;

  while (cIdx < creditors.length && dIdx < debtors.length) {
    const creditor = creditors[cIdx];
    const debtor = debtors[dIdx];

    const amount = Math.min(creditor.amountOwed, debtor.amountDue);
    const roundedAmount = Math.round(amount * 100) / 100;

    if (roundedAmount > 0) {
      transfers.push({
        from: debtor.name,
        fromId: debtor._id,
        to: creditor.name,
        toId: creditor._id,
        amount: roundedAmount
      });
    }

    creditor.amountOwed -= amount;
    debtor.amountDue -= amount;

    if (creditor.amountOwed < 0.01) cIdx++;
    if (debtor.amountDue < 0.01) dIdx++;
  }

  return {
    totalShared,
    equalSharePerMember: Math.round(equalSharePerMember * 100) / 100,
    memberBalances: Object.values(memberBalances),
    transfers
  };
};

// @desc    Get complete dashboard overview & analytics
// @route   GET /api/dashboard
exports.getDashboardData = async (req, res) => {
  try {
    const userId = req.user ? (req.user._id || req.user.id) : null;
    let roomId = req.user ? (req.user.roomId ? (req.user.roomId._id || req.user.roomId) : null) : null;

    if (!roomId && userId) {
      const User = require('../models/User');
      const dbUser = await User.findById(userId);
      if (dbUser && dbUser.roomId) {
        roomId = dbUser.roomId;
      } else {
        const defaultRoom = await Room.findOne({ roomCode: 'BPN302' });
        if (defaultRoom) roomId = defaultRoom._id;
      }
    }

    if (!roomId) {
      return res.status(400).json({ success: false, message: 'User is not in a room' });
    }

    const now = new Date();
    const currentMonth = req.query.month ? parseInt(req.query.month) : (now.getMonth() + 1);
    const currentYear = req.query.year ? parseInt(req.query.year) : now.getFullYear();

    const room = await Room.findById(roomId).populate('members', 'name email _id');
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }

    // 1. Current Month Expenses
    const startOfCurMonth = new Date(currentYear, currentMonth - 1, 1);
    const endOfCurMonth = new Date(currentYear, currentMonth - 1 + 1, 0, 23, 59, 59, 999);

    const currentMonthExpenses = await Expense.find({
      roomId: roomId,
      date: { $gte: startOfCurMonth, $lte: endOfCurMonth }
    }).populate('paidBy', 'name email _id');

    // 2. Previous Month Expenses (for comparison)
    const prevMonth = currentMonth === 1 ? 12 : currentMonth - 1;
    const prevYear = currentMonth === 1 ? currentYear - 1 : currentYear;

    const startOfPrevMonth = new Date(prevYear, prevMonth - 1, 1);
    const endOfPrevMonth = new Date(prevYear, prevMonth - 1 + 1, 0, 23, 59, 59, 999);

    const prevMonthExpenses = await Expense.find({
      roomId: roomId,
      date: { $gte: startOfPrevMonth, $lte: endOfPrevMonth }
    });

    const totalCurrentMonth = currentMonthExpenses.reduce((sum, e) => sum + e.amount, 0);
    const totalPrevMonth = prevMonthExpenses.reduce((sum, e) => sum + e.amount, 0);
    const monthDifference = totalCurrentMonth - totalPrevMonth;

    // Days in current month (or days elapsed)
    const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
    const today = new Date();
    const isCurrentActiveMonth = (today.getMonth() + 1 === currentMonth && today.getFullYear() === currentYear);
    const activeDays = isCurrentActiveMonth ? Math.max(1, today.getDate()) : daysInMonth;

    const avgDailyExpense = Math.round((totalCurrentMonth / activeDays) * 100) / 100;
    const highestExpenseObj = currentMonthExpenses.length > 0
      ? currentMonthExpenses.reduce((max, e) => e.amount > max.amount ? e : max, currentMonthExpenses[0])
      : null;

    // 3. Category Breakdown
    const categoryTotals = {};
    currentMonthExpenses.forEach(exp => {
      categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + exp.amount;
    });

    // 4. Shared vs Personal & Member Totals
    const sharedExpenses = currentMonthExpenses.filter(e => e.expenseType === 'shared');
    const personalExpenses = currentMonthExpenses.filter(e => e.expenseType === 'personal');

    const memberSpendingMap = {};
    room.members.forEach(m => {
      memberSpendingMap[m._id.toString()] = {
        _id: m._id,
        name: m.name,
        email: m.email,
        totalPaid: 0,
        sharedPaid: 0,
        personalPaid: 0
      };
    });

    currentMonthExpenses.forEach(exp => {
      const pId = exp.paidBy ? (exp.paidBy._id ? exp.paidBy._id.toString() : exp.paidBy.toString()) : null;
      if (pId && memberSpendingMap[pId]) {
        memberSpendingMap[pId].totalPaid += exp.amount;
        if (exp.expenseType === 'shared') {
          memberSpendingMap[pId].sharedPaid += exp.amount;
        } else {
          memberSpendingMap[pId].personalPaid += exp.amount;
        }
      }
    });

    // 5. Settlement Details
    const settlementData = calculateSettlements(sharedExpenses, room.members);

    // 6. Budget Details (Room shared budget)
    let budgetObj = await Budget.findOne({
      roomId: roomId,
      month: currentMonth,
      year: currentYear,
      budgetType: { $ne: 'personal' }
    });
    const monthlyBudget = budgetObj ? budgetObj.amount : 0;
    const budgetRemaining = monthlyBudget > 0 ? (monthlyBudget - totalCurrentMonth) : -totalCurrentMonth;
    const budgetUsagePercent = monthlyBudget > 0 ? Math.round((totalCurrentMonth / monthlyBudget) * 100) : (totalCurrentMonth > 0 ? 100 : 0);
    const isExceeded = (monthlyBudget > 0 && totalCurrentMonth > monthlyBudget) || (monthlyBudget === 0 && totalCurrentMonth > 0);

    // 7. Personal Budget Details (for the current active user)
    let personalBudgetObj = userId ? await Budget.findOne({
      userId,
      month: currentMonth,
      year: currentYear,
      budgetType: 'personal'
    }) : null;
    const personalMonthlyBudget = personalBudgetObj ? personalBudgetObj.amount : 0;
    const totalPersonalMonth = personalExpenses.filter(e => {
      const pId = e.paidBy ? (e.paidBy._id ? e.paidBy._id.toString() : e.paidBy.toString()) : null;
      return pId === userId.toString();
    }).reduce((sum, e) => sum + e.amount, 0);

    const personalBudgetRemaining = personalMonthlyBudget > 0 ? (personalMonthlyBudget - totalPersonalMonth) : -totalPersonalMonth;
    const personalBudgetUsagePercent = personalMonthlyBudget > 0 ? Math.round((totalPersonalMonth / personalMonthlyBudget) * 100) : (totalPersonalMonth > 0 ? 100 : 0);
    const isPersonalExceeded = personalMonthlyBudget > 0 && totalPersonalMonth > personalMonthlyBudget;

    const { isEmailConfigured } = require('../config/email');
    const emailConfigured = isEmailConfigured();

    return res.json({
      success: true,
      data: {
        room: {
          _id: room._id,
          roomName: room.roomName,
          roomCode: room.roomCode,
          members: room.members,
          createdBy: room.createdBy,
          deletionPolicy: room.deletionPolicy || 'anyone',
          notifyOnDelete: room.notifyOnDelete !== false,
          createdAt: room.createdAt
        },
        selectedMonth: currentMonth,
        selectedYear: currentYear,
        metrics: {
          totalCurrentMonth,
          totalPrevMonth,
          monthDifference,
          countExpenses: currentMonthExpenses.length,
          avgDailyExpense,
          highestExpense: highestExpenseObj ? highestExpenseObj.amount : 0,
          highestExpenseName: highestExpenseObj ? highestExpenseObj.description : 'None'
        },
        whoPaid: Object.values(memberSpendingMap),
        categoryTotals,
        settlement: settlementData,
        budget: {
          monthlyBudget,
          spent: totalCurrentMonth,
          remaining: budgetRemaining,
          usagePercent: budgetUsagePercent,
          isExceeded,
          notified80: budgetObj?.notified80 || false,
          notified100: budgetObj?.notified100 || false,
          lastNotifiedAt: budgetObj?.lastNotifiedAt || null,
          emailConfigured
        },
        personalBudget: {
          monthlyBudget: personalMonthlyBudget,
          spent: totalPersonalMonth,
          remaining: personalBudgetRemaining,
          usagePercent: personalBudgetUsagePercent,
          isExceeded: isPersonalExceeded,
          notified80: personalBudgetObj?.notified80 || false,
          notified100: personalBudgetObj?.notified100 || false,
          lastNotifiedAt: personalBudgetObj?.lastNotifiedAt || null
        },
        recentExpenses: currentMonthExpenses.slice(0, 10)
      }
    });
  } catch (error) {
    console.error('Dashboard API Error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};
