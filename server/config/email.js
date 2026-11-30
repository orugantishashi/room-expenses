const nodemailer = require('nodemailer');

/**
 * Checks whether email credentials have been configured in environment variables.
 * @returns {boolean}
 */
const isEmailConfigured = () => {
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;
  return Boolean(user && user.trim() && pass && pass.trim());
};

/**
 * Creates and returns a Nodemailer transporter configured for Gmail SMTP.
 * Returns null if credentials are not configured.
 * @returns {import('nodemailer').Transporter | null}
 */
const getTransporter = () => {
  if (!isEmailConfigured()) {
    return null;
  }

  const user = process.env.EMAIL_USER.trim();
  const pass = process.env.EMAIL_PASS.trim();

  return nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE || 'gmail',
    auth: {
      user,
      pass
    }
  });
};

module.exports = {
  isEmailConfigured,
  getTransporter
};
