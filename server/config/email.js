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
 * Builds Nodemailer transport options with IPv4 forcing and bounded timeouts
 * so cloud platforms (like Render) do not hang on IPv6 DNS resolution.
 * @param {{ port?: number, secure?: boolean }} [overrides]
 */
const buildTransportOptions = (overrides = {}) => {
  const user = (process.env.EMAIL_USER || '').trim();
  const pass = (process.env.EMAIL_PASS || '').trim();
  const customService = process.env.EMAIL_SERVICE;

  const baseTimeoutOptions = {
    family: 4, // Force IPv4 to prevent IPv6 hangs in cloud containers
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000
  };

  if (customService && customService.toLowerCase() !== 'gmail') {
    return {
      service: customService,
      auth: { user, pass },
      ...baseTimeoutOptions,
      ...overrides
    };
  }

  // Explicit Gmail SMTP defaults (port 465 SSL by default, fallback 587 STARTTLS)
  const port = overrides.port || Number(process.env.EMAIL_PORT) || 465;
  const secure = overrides.secure !== undefined ? overrides.secure : port === 465;

  return {
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port,
    secure,
    auth: { user, pass },
    ...baseTimeoutOptions,
    ...overrides
  };
};

/**
 * Creates and returns a Nodemailer transporter configured for Gmail SMTP.
 * Returns null if credentials are not configured.
 * @returns {import('nodemailer').Transporter | null}
 */
const getTransporter = (overrides = {}) => {
  if (!isEmailConfigured()) {
    return null;
  }
  return nodemailer.createTransport(buildTransportOptions(overrides));
};

/**
 * Sends an email via Gmail SMTP, automatically falling back from port 465 (SSL)
 * to port 587 (STARTTLS) if the primary port is blocked or times out.
 * @param {import('nodemailer').SendMailOptions} mailOptions
 */
const sendMailWithFallback = async (mailOptions) => {
  const primaryTransporter = getTransporter();
  if (!primaryTransporter) {
    throw new Error('Email credentials are not configured');
  }

  try {
    return await primaryTransporter.sendMail(mailOptions);
  } catch (err) {
    const isConnectionError =
      err.code === 'ETIMEDOUT' ||
      err.code === 'ESOCKET' ||
      err.code === 'ECONNREFUSED' ||
      err.code === 'ENOTFOUND';

    // Retry once on port 587 STARTTLS if default SSL port 465 failed to connect
    if (isConnectionError && !process.env.EMAIL_PORT) {
      const fallbackTransporter = getTransporter({ port: 587, secure: false, requireTLS: true });
      return await fallbackTransporter.sendMail(mailOptions);
    }
    throw err;
  }
};

module.exports = {
  isEmailConfigured,
  getTransporter,
  sendMailWithFallback
};
