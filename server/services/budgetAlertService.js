const Expense = require('../models/Expense');
const Budget = require('../models/Budget');
const Room = require('../models/Room');
const User = require('../models/User');
const { sendBudgetAlertEmail } = require('./emailService');

/**
 * Checks and processes budget alerts for a shared Room budget.
 *
 * @param {Object} params
 * @param {string | mongoose.Types.ObjectId} params.roomId
 * @param {number} params.month - 1 to 12
 * @param {number} params.year - e.g. 2026
 * @param {Object} [params.io] - Socket.IO instance for real-time alerts
 */
const checkRoomBudgetAlerts = async ({ roomId, month, year, io }) => {
  if (!roomId || !month || !year) return null;

  try {
    const budget = await Budget.findOne({
      roomId,
      month: parseInt(month),
      year: parseInt(year),
      budgetType: { $ne: 'personal' }
    });

    if (!budget || budget.amount <= 0) {
      return null;
    }

    const startOfMonth = new Date(year, month - 1, 1, 0, 0, 0, 0);
    const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);

    const sharedExpenses = await Expense.find({
      roomId,
      expenseType: 'shared',
      date: { $gte: startOfMonth, $lte: endOfMonth }
    });

    const totalSpent = sharedExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
    const percentage = Math.round((totalSpent / budget.amount) * 100);

    const room = await Room.findById(roomId).populate('members', 'name email _id');
    const roomName = room?.roomName || 'Your Room';
    const members = room?.members || [];

    // Condition 1: Exceeded 100%
    if (percentage >= 100) {
      if (!budget.notified100) {
        // Send email to all room members
        for (const member of members) {
          if (member.email) {
            await sendBudgetAlertEmail({
              to: member.email,
              userName: member.name || 'Flatmate',
              budgetType: 'room',
              roomName,
              month,
              year,
              budgetAmount: budget.amount,
              totalSpent,
              alertType: 'exceeded_100'
            });
          }
        }

        budget.notified100 = true;
        budget.notified80 = true; // prevent subsequent 80% warning
        budget.lastNotifiedAt = new Date();
        await budget.save();

        if (io) {
          io.to(roomId.toString()).emit('budget:alert', {
            type: 'exceeded_100',
            budgetType: 'room',
            roomName,
            percentage,
            budgetAmount: budget.amount,
            totalSpent,
            month,
            year
          });
        }
      }
    }
    // Condition 2: Reached 80% but under 100%
    else if (percentage >= 80) {
      if (!budget.notified80) {
        for (const member of members) {
          if (member.email) {
            await sendBudgetAlertEmail({
              to: member.email,
              userName: member.name || 'Flatmate',
              budgetType: 'room',
              roomName,
              month,
              year,
              budgetAmount: budget.amount,
              totalSpent,
              alertType: 'warning_80'
            });
          }
        }

        budget.notified80 = true;
        budget.lastNotifiedAt = new Date();
        await budget.save();

        if (io) {
          io.to(roomId.toString()).emit('budget:alert', {
            type: 'warning_80',
            budgetType: 'room',
            roomName,
            percentage,
            budgetAmount: budget.amount,
            totalSpent,
            month,
            year
          });
        }
      }

      // If spending was previously >=100% and dropped back to 80-99% via edit/delete, reset 100% flag
      if (budget.notified100) {
        budget.notified100 = false;
        await budget.save();
      }
    }
    // Condition 3: Under 80% - reset flags if expenses were reduced or deleted
    else {
      let needsSave = false;
      if (budget.notified80) {
        budget.notified80 = false;
        needsSave = true;
      }
      if (budget.notified100) {
        budget.notified100 = false;
        needsSave = true;
      }
      if (needsSave) {
        await budget.save();
      }
    }

    return {
      budgetAmount: budget.amount,
      totalSpent,
      percentage,
      notified80: budget.notified80,
      notified100: budget.notified100
    };
  } catch (error) {
    console.error('⚠️ [EquiRoom Budget] Error checking room budget alerts:', error.message);
    return null;
  }
};

/**
 * Checks and processes budget alerts for an individual User's personal budget.
 *
 * @param {Object} params
 * @param {string | mongoose.Types.ObjectId} params.userId
 * @param {number} params.month - 1 to 12
 * @param {number} params.year - e.g. 2026
 * @param {Object} [params.io] - Socket.IO instance for real-time alerts
 */
const checkPersonalBudgetAlerts = async ({ userId, month, year, io }) => {
  if (!userId || !month || !year) return null;

  try {
    const budget = await Budget.findOne({
      userId,
      month: parseInt(month),
      year: parseInt(year),
      budgetType: 'personal'
    });

    if (!budget || budget.amount <= 0) {
      return null;
    }

    const startOfMonth = new Date(year, month - 1, 1, 0, 0, 0, 0);
    const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);

    const personalExpenses = await Expense.find({
      paidBy: userId,
      expenseType: 'personal',
      date: { $gte: startOfMonth, $lte: endOfMonth }
    });

    const totalSpent = personalExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
    const percentage = Math.round((totalSpent / budget.amount) * 100);

    const user = await User.findById(userId);
    if (!user || !user.email) return null;

    // Condition 1: Exceeded 100%
    if (percentage >= 100) {
      if (!budget.notified100) {
        await sendBudgetAlertEmail({
          to: user.email,
          userName: user.name || 'User',
          budgetType: 'personal',
          month,
          year,
          budgetAmount: budget.amount,
          totalSpent,
          alertType: 'exceeded_100'
        });

        budget.notified100 = true;
        budget.notified80 = true;
        budget.lastNotifiedAt = new Date();
        await budget.save();

        if (io) {
          io.to(`user:${userId.toString()}`).emit('budget:alert', {
            type: 'exceeded_100',
            budgetType: 'personal',
            percentage,
            budgetAmount: budget.amount,
            totalSpent,
            month,
            year
          });
        }
      }
    }
    // Condition 2: Reached 80% but under 100%
    else if (percentage >= 80) {
      if (!budget.notified80) {
        await sendBudgetAlertEmail({
          to: user.email,
          userName: user.name || 'User',
          budgetType: 'personal',
          month,
          year,
          budgetAmount: budget.amount,
          totalSpent,
          alertType: 'warning_80'
        });

        budget.notified80 = true;
        budget.lastNotifiedAt = new Date();
        await budget.save();

        if (io) {
          io.to(`user:${userId.toString()}`).emit('budget:alert', {
            type: 'warning_80',
            budgetType: 'personal',
            percentage,
            budgetAmount: budget.amount,
            totalSpent,
            month,
            year
          });
        }
      }

      // If spending was previously >=100% and dropped back to 80-99% via edit/delete, reset 100% flag
      if (budget.notified100) {
        budget.notified100 = false;
        await budget.save();
      }
    }
    // Condition 3: Under 80% - reset flags if expenses were reduced or deleted
    else {
      let needsSave = false;
      if (budget.notified80) {
        budget.notified80 = false;
        needsSave = true;
      }
      if (budget.notified100) {
        budget.notified100 = false;
        needsSave = true;
      }
      if (needsSave) {
        await budget.save();
      }
    }

    return {
      budgetAmount: budget.amount,
      totalSpent,
      percentage,
      notified80: budget.notified80,
      notified100: budget.notified100
    };
  } catch (error) {
    console.error('⚠️ [EquiRoom Budget] Error checking personal budget alerts:', error.message);
    return null;
  }
};

/**
 * Unified dispatch helper called whenever an expense is created, updated, or deleted.
 * Safely evaluates both room and personal budget alerts as appropriate.
 *
 * @param {Object} params
 * @param {string | mongoose.Types.ObjectId} [params.roomId]
 * @param {string | mongoose.Types.ObjectId} [params.userId]
 * @param {Date | string} params.date
 * @param {'shared' | 'personal'} [params.expenseType]
 * @param {Object} [params.io]
 */
const evaluateBudgetAlerts = async ({ roomId, userId, date, expenseType, io }) => {
  const d = date ? new Date(date) : new Date();
  const month = d.getMonth() + 1;
  const year = d.getFullYear();

  // If expense is shared, check room budget
  if (roomId && (!expenseType || expenseType === 'shared')) {
    checkRoomBudgetAlerts({ roomId, month, year, io }).catch(err => {
      console.error('⚠️ Async room budget alert check failed:', err.message);
    });
  }

  // If expense is personal or userId is provided, check personal budget
  if (userId && (!expenseType || expenseType === 'personal')) {
    checkPersonalBudgetAlerts({ userId, month, year, io }).catch(err => {
      console.error('⚠️ Async personal budget alert check failed:', err.message);
    });
  }
};

module.exports = {
  checkRoomBudgetAlerts,
  checkPersonalBudgetAlerts,
  evaluateBudgetAlerts
};
