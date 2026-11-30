const { getTransporter, isEmailConfigured } = require('../config/email');

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

/**
 * Formats a number into Indian Rupee currency string (e.g. ₹10,000)
 * @param {number} amount
 * @returns {string}
 */
const formatINR = (amount) => {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
};

/**
 * Builds the HTML template for the 80% Budget Warning notification.
 */
const build80PercentWarningHTML = ({
  userName,
  budgetType,
  roomName,
  monthName,
  year,
  budgetAmount,
  totalSpent,
  remaining,
  percentage
}) => {
  const isRoom = budgetType === 'room';
  const title = isRoom ? `Room Budget Warning: ${roomName}` : 'Personal Budget Warning';
  const subtitle = `Monthly Budget Status for ${monthName} ${year}`;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>EquiRoom – Monthly Budget Warning</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f1f5f9; padding: 24px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 580px; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
          
          <!-- Header -->
          <tr>
            <td style="background-color: #090d16; padding: 24px 32px; border-bottom: 3px solid #f59e0b;">
              <table role="presentation" width="100%">
                <tr>
                  <td>
                    <h1 style="margin: 0; font-size: 20px; font-weight: 800; color: #ffffff; letter-spacing: -0.02em;">
                      Equi<span style="color: #10b981;">Room</span>
                    </h1>
                    <p style="margin: 4px 0 0; font-size: 11px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600;">
                      Personal & Room Expenses, Simplified
                    </p>
                  </td>
                  <td align="right">
                    <span style="background-color: rgba(245, 158, 11, 0.15); color: #f59e0b; border: 1px solid rgba(245, 158, 11, 0.4); padding: 4px 10px; border-radius: 8px; font-size: 11px; font-weight: 700; text-transform: uppercase;">
                      80% Warning
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding: 32px;">
              <h2 style="margin: 0 0 8px; font-size: 18px; font-weight: 700; color: #0f172a;">
                ${title}
              </h2>
              <p style="margin: 0 0 20px; font-size: 13px; color: #64748b;">
                ${subtitle}
              </p>

              <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #334155;">
                Hello <strong>${userName}</strong>,
              </p>
              <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.6; color: #334155;">
                You have reached <strong>${percentage}%</strong> of your monthly budget for <strong>${monthName} ${year}</strong>. We recommend keeping an eye on upcoming spends to stay within your planned target.
              </p>

              <!-- Progress Bar -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom: 24px;">
                <tr>
                  <td style="background-color: #e2e8f0; height: 10px; border-radius: 9999px; overflow: hidden;">
                    <div style="background-color: #f59e0b; width: ${Math.min(percentage, 100)}%; height: 10px; border-radius: 9999px;"></div>
                  </td>
                </tr>
              </table>

              <!-- Metrics Grid -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0; margin-bottom: 24px;">
                <tr>
                  <td width="50%" style="padding: 16px; border-right: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0;">
                    <div style="font-size: 11px; font-weight: 600; text-transform: uppercase; color: #64748b; margin-bottom: 4px;">
                      Monthly Budget
                    </div>
                    <div style="font-size: 18px; font-weight: 800; color: #0f172a;">
                      ${formatINR(budgetAmount)}
                    </div>
                  </td>
                  <td width="50%" style="padding: 16px; border-bottom: 1px solid #e2e8f0;">
                    <div style="font-size: 11px; font-weight: 600; text-transform: uppercase; color: #64748b; margin-bottom: 4px;">
                      Total Spent
                    </div>
                    <div style="font-size: 18px; font-weight: 800; color: #f59e0b;">
                      ${formatINR(totalSpent)}
                    </div>
                  </td>
                </tr>
                <tr>
                  <td width="50%" style="padding: 16px; border-right: 1px solid #e2e8f0;">
                    <div style="font-size: 11px; font-weight: 600; text-transform: uppercase; color: #64748b; margin-bottom: 4px;">
                      Remaining Budget
                    </div>
                    <div style="font-size: 18px; font-weight: 800; color: #10b981;">
                      ${formatINR(remaining)}
                    </div>
                  </td>
                  <td width="50%" style="padding: 16px;">
                    <div style="font-size: 11px; font-weight: 600; text-transform: uppercase; color: #64748b; margin-bottom: 4px;">
                      Budget Utilized
                    </div>
                    <div style="font-size: 18px; font-weight: 800; color: #0f172a;">
                      ${percentage}%
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Friendly Warning Callout -->
              <div style="background-color: #fffbeb; border-left: 4px solid #f59e0b; padding: 14px 18px; border-radius: 8px; margin-bottom: 24px;">
                <p style="margin: 0; font-size: 13px; line-height: 1.5; color: #92400e; font-weight: 500;">
                  💡 <strong>Tip:</strong> You have <strong>${formatINR(remaining)}</strong> remaining for the rest of ${monthName}. Consider postponing non-essential purchases or checking pending room dues.
                </p>
              </div>

              <p style="margin: 0; font-size: 13px; line-height: 1.5; color: #64748b;">
                Best regards,<br>
                <strong>The EquiRoom Automated Financial Monitor</strong>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; padding: 20px 32px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8; text-align: center;">
              <p style="margin: 0 0 4px;">
                © 2026 EquiRoom. Personal & Room Expenses, Simplified. All Rights Reserved.
              </p>
              <p style="margin: 0;">
                You are receiving this automated email because you configured a monthly budget threshold in EquiRoom.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
};

/**
 * Builds the HTML template for the 100% Budget Exceeded notification.
 */
const build100PercentExceededHTML = ({
  userName,
  budgetType,
  roomName,
  monthName,
  year,
  budgetAmount,
  totalSpent,
  extraSpent,
  percentage
}) => {
  const isRoom = budgetType === 'room';
  const title = isRoom ? `Room Budget Exceeded: ${roomName}` : 'Personal Budget Exceeded';
  const subtitle = `Monthly Budget Status for ${monthName} ${year}`;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>EquiRoom – Monthly Budget Exceeded</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f1f5f9; padding: 24px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 580px; background-color: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
          
          <!-- Header -->
          <tr>
            <td style="background-color: #090d16; padding: 24px 32px; border-bottom: 3px solid #ef4444;">
              <table role="presentation" width="100%">
                <tr>
                  <td>
                    <h1 style="margin: 0; font-size: 20px; font-weight: 800; color: #ffffff; letter-spacing: -0.02em;">
                      Equi<span style="color: #10b981;">Room</span>
                    </h1>
                    <p style="margin: 4px 0 0; font-size: 11px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600;">
                      Personal & Room Expenses, Simplified
                    </p>
                  </td>
                  <td align="right">
                    <span style="background-color: rgba(239, 68, 68, 0.15); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.4); padding: 4px 10px; border-radius: 8px; font-size: 11px; font-weight: 700; text-transform: uppercase;">
                      Limit Exceeded
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding: 32px;">
              <h2 style="margin: 0 0 8px; font-size: 18px; font-weight: 700; color: #0f172a;">
                ${title}
              </h2>
              <p style="margin: 0 0 20px; font-size: 13px; color: #64748b;">
                ${subtitle}
              </p>

              <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.6; color: #334155;">
                Hello <strong>${userName}</strong>,
              </p>
              <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.6; color: #334155;">
                Your monthly spending for <strong>${monthName} ${year}</strong> has reached <strong>${percentage}%</strong> of your set budget, surpassing your limit by <strong>${formatINR(extraSpent)}</strong>.
              </p>

              <!-- Progress Bar -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom: 24px;">
                <tr>
                  <td style="background-color: #fee2e2; height: 10px; border-radius: 9999px; overflow: hidden;">
                    <div style="background-color: #ef4444; width: 100%; height: 10px; border-radius: 9999px;"></div>
                  </td>
                </tr>
              </table>

              <!-- Metrics Grid -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0; margin-bottom: 24px;">
                <tr>
                  <td width="50%" style="padding: 16px; border-right: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0;">
                    <div style="font-size: 11px; font-weight: 600; text-transform: uppercase; color: #64748b; margin-bottom: 4px;">
                      Monthly Budget
                    </div>
                    <div style="font-size: 18px; font-weight: 800; color: #0f172a;">
                      ${formatINR(budgetAmount)}
                    </div>
                  </td>
                  <td width="50%" style="padding: 16px; border-bottom: 1px solid #e2e8f0;">
                    <div style="font-size: 11px; font-weight: 600; text-transform: uppercase; color: #64748b; margin-bottom: 4px;">
                      Total Spent
                    </div>
                    <div style="font-size: 18px; font-weight: 800; color: #ef4444;">
                      ${formatINR(totalSpent)}
                    </div>
                  </td>
                </tr>
                <tr>
                  <td width="50%" style="padding: 16px; border-right: 1px solid #e2e8f0;">
                    <div style="font-size: 11px; font-weight: 600; text-transform: uppercase; color: #64748b; margin-bottom: 4px;">
                      Extra Amount Spent
                    </div>
                    <div style="font-size: 18px; font-weight: 800; color: #dc2626;">
                      +${formatINR(extraSpent)}
                    </div>
                  </td>
                  <td width="50%" style="padding: 16px;">
                    <div style="font-size: 11px; font-weight: 600; text-transform: uppercase; color: #64748b; margin-bottom: 4px;">
                      Budget Utilized
                    </div>
                    <div style="font-size: 18px; font-weight: 800; color: #ef4444;">
                      ${percentage}%
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Review Callout -->
              <div style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 14px 18px; border-radius: 8px; margin-bottom: 24px;">
                <p style="margin: 0; font-size: 13px; line-height: 1.5; color: #991b1b; font-weight: 500;">
                  ⚠️ <strong>Action Recommended:</strong> Please open your EquiRoom ledger to review your latest expenses, identify unexpected outlays, and adjust remaining plans for this month.
                </p>
              </div>

              <p style="margin: 0; font-size: 13px; line-height: 1.5; color: #64748b;">
                Best regards,<br>
                <strong>The EquiRoom Automated Financial Monitor</strong>
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f8fafc; padding: 20px 32px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8; text-align: center;">
              <p style="margin: 0 0 4px;">
                © 2026 EquiRoom. Personal & Room Expenses, Simplified. All Rights Reserved.
              </p>
              <p style="margin: 0;">
                You are receiving this automated email because you configured a monthly budget threshold in EquiRoom.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
};

/**
 * Dispatches a budget alert email to a recipient.
 * Handles missing credentials, formatting, and errors gracefully.
 *
 * @param {Object} params
 * @param {string} params.to - Recipient email
 * @param {string} params.userName - Recipient's display name
 * @param {'room' | 'personal'} params.budgetType - Type of budget
 * @param {string} [params.roomName] - Name of the room (if room budget)
 * @param {number} params.month - Month (1-12)
 * @param {number} params.year - Year (e.g. 2026)
 * @param {number} params.budgetAmount - Configured budget amount
 * @param {number} params.totalSpent - Current total spending
 * @param {'warning_80' | 'exceeded_100'} params.alertType - 80% warning or 100% exceeded
 * @returns {Promise<{ success: boolean, skipped?: boolean, reason?: string, error?: string }>}
 */
const sendBudgetAlertEmail = async ({
  to,
  userName,
  budgetType = 'room',
  roomName = 'Room',
  month,
  year,
  budgetAmount,
  totalSpent,
  alertType
}) => {
  if (!to || !to.includes('@')) {
    return { success: false, skipped: true, reason: 'Invalid recipient email address' };
  }

  if (!isEmailConfigured()) {
    console.log(`ℹ️ [EquiRoom Email] Email credentials not configured (EMAIL_USER / EMAIL_PASS empty). Skipping ${alertType} email for ${to}.`);
    return { success: false, skipped: true, reason: 'SMTP credentials not configured in environment' };
  }

  const transporter = getTransporter();
  if (!transporter) {
    return { success: false, skipped: true, reason: 'Transporter could not be initialized' };
  }

  const monthName = MONTH_NAMES[(month - 1) % 12] || 'This Month';
  const percentage = Math.round((totalSpent / (budgetAmount || 1)) * 100);
  const remaining = Math.max(0, budgetAmount - totalSpent);
  const extraSpent = Math.max(0, totalSpent - budgetAmount);

  let subject = '';
  let html = '';
  let text = '';

  if (alertType === 'warning_80') {
    subject = 'EquiRoom – Monthly Budget Warning';
    html = build80PercentWarningHTML({
      userName,
      budgetType,
      roomName,
      monthName,
      year,
      budgetAmount,
      totalSpent,
      remaining,
      percentage
    });
    text = `EquiRoom – Monthly Budget Warning\n\nHello ${userName},\n\nYou have reached ${percentage}% of your monthly budget for ${monthName} ${year}.\n\nBudget: ${formatINR(budgetAmount)}\nTotal Spent: ${formatINR(totalSpent)}\nRemaining: ${formatINR(remaining)}\n\nFriendly Tip: Keep an eye on upcoming spends to stay within your planned budget.\n\nEquiRoom Automated Financial Monitor`;
  } else {
    subject = 'EquiRoom – Monthly Budget Exceeded';
    html = build100PercentExceededHTML({
      userName,
      budgetType,
      roomName,
      monthName,
      year,
      budgetAmount,
      totalSpent,
      extraSpent,
      percentage
    });
    text = `EquiRoom – Monthly Budget Exceeded\n\nHello ${userName},\n\nYour monthly spending for ${monthName} ${year} has reached ${percentage}%, exceeding your set budget by ${formatINR(extraSpent)}.\n\nBudget: ${formatINR(budgetAmount)}\nTotal Spent: ${formatINR(totalSpent)}\nExtra Amount Spent: +${formatINR(extraSpent)}\n\nAction Recommended: Review your recent expenditures in EquiRoom to manage upcoming spending.\n\nEquiRoom Automated Financial Monitor`;
  }

  try {
    const fromAddress = process.env.EMAIL_FROM || `"EquiRoom" <${process.env.EMAIL_USER}>`;
    await transporter.sendMail({
      from: fromAddress,
      to,
      subject,
      text,
      html
    });

    console.log(`📧 [EquiRoom Email] Successfully sent "${subject}" to ${to} (${percentage}% spent)`);
    return { success: true };
  } catch (error) {
    // Log securely without leaking credentials or sensitive tokens
    console.error(`⚠️ [EquiRoom Email] Failed to send "${subject}" to ${to}:`, error.message);
    return { success: false, error: error.message };
  }
};

module.exports = {
  formatINR,
  sendBudgetAlertEmail
};
