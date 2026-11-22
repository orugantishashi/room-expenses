// @desc    Submit feedback or raise a complaint to the developer
// @route   POST /api/feedback
exports.submitFeedback = async (req, res) => {
  try {
    const { name, email, feedbackType, subject, message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Message is required' });
    }

    const senderName = (name && name.trim()) || (req.user && req.user.name) || 'Anonymous Roommate';
    const senderEmail = (email && email.trim()) || (req.user && req.user.email) || 'Not provided';
    const typeLabel = feedbackType || 'General Feedback';
    const feedbackSubject = subject && subject.trim() ? subject.trim() : `${typeLabel} from ${senderName}`;
    const targetEmail = 'solodeveloper.team@gmail.com';

    console.log(`📩 [HELP/FEEDBACK RECEIVED] Type: ${typeLabel} | From: ${senderName} (${senderEmail}) | Subject: ${feedbackSubject}`);
    console.log(`📝 Message: ${message}`);

    let emailSent = false;
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      try {
        const nodemailer = require('nodemailer');
        const transporter = nodemailer.createTransport({
          service: process.env.EMAIL_SERVICE || 'gmail',
          auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
          }
        });

        await transporter.sendMail({
          from: `"Room Expense Tracker" <${process.env.EMAIL_USER}>`,
          to: targetEmail,
          replyTo: senderEmail !== 'Not provided' ? senderEmail : undefined,
          subject: `[Room Tracker ${typeLabel.toUpperCase()}] ${feedbackSubject}`,
          text: `A new feedback/complaint was submitted:
------------------------------------------
Type: ${typeLabel}
From: ${senderName}
Email: ${senderEmail}
User ID: ${req.user ? req.user._id : 'Guest'}
Date: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}

Subject:
${feedbackSubject}

Message:
${message}
------------------------------------------`,
          html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
              <h2 style="color: #0f172a; margin-top: 0;">New Support & Feedback Report</h2>
              <div style="background: #f8fafc; border-left: 4px solid #10b981; padding: 12px 16px; margin-bottom: 20px; border-radius: 4px;">
                <p style="margin: 4px 0;"><strong>Type:</strong> <span style="text-transform: capitalize; color: #047857;">${typeLabel}</span></p>
                <p style="margin: 4px 0;"><strong>From:</strong> ${senderName} &lt;${senderEmail}&gt;</p>
                <p style="margin: 4px 0;"><strong>Time:</strong> ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</p>
              </div>
              <h3 style="color: #1e293b; margin-bottom: 8px;">Subject: ${feedbackSubject}</h3>
              <div style="background: #ffffff; border: 1px solid #cbd5e1; padding: 16px; border-radius: 8px; white-space: pre-wrap; font-size: 14px; line-height: 1.6; color: #334155;">
${message}
              </div>
              <p style="font-size: 12px; color: #94a3b8; margin-top: 24px; border-top: 1px solid #e2e8f0; padding-top: 12px;">
                Sent from Room Expense Tracker Support Center to ${targetEmail}
              </p>
            </div>
          `
        });
        emailSent = true;
      } catch (mailErr) {
        console.error('Mail dispatch error in feedbackController:', mailErr.message);
      }
    }

    return res.json({
      success: true,
      message: emailSent
        ? 'Thank you! Your feedback has been sent directly to the developer.'
        : 'Thank you! Your feedback has been recorded and received.',
      targetEmail,
      mailtoUrl: `mailto:${targetEmail}?subject=${encodeURIComponent(`[Room Tracker ${typeLabel}] ${feedbackSubject}`)}&body=${encodeURIComponent(`From: ${senderName} (${senderEmail})\n\n${message}`)}`
    });
  } catch (error) {
    console.error('Feedback submit error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

