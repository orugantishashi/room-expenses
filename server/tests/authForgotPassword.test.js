/**
 * Unit tests for EquiRoom Forgot Password & Reset Password flow
 */
const crypto = require('crypto');
const assert = require('assert');
const User = require('../models/User');
const emailConfig = require('../config/email');

// Mock req/res helpers
const createRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    }
  };
  return res;
};

const runTests = async () => {
  console.log('🧪 Running Forgot/Reset Password Unit Tests...\n');

  // Preserve originals
  const origFindOne = User.findOne;
  const origIsEmailConfigured = emailConfig.isEmailConfigured;
  const origSendMailWithFallback = emailConfig.sendMailWithFallback;
  const origNodeEnv = process.env.NODE_ENV;
  const origEmailUser = process.env.EMAIL_USER;
  const origEmailPass = process.env.EMAIL_PASS;

  let storedUser = null;

  const createMockUser = (overrides = {}) => ({
    _id: 'user_1',
    name: 'Test User',
    email: 'test@equiroom.com',
    password: 'oldpassword',
    resetPasswordToken: undefined,
    resetPasswordOTP: undefined,
    resetPasswordExpires: undefined,
    save: async function () {
      storedUser = this;
      return this;
    },
    ...overrides
  });

  // Load authController AFTER patching emailConfig or patch via require cache
  const authController = require('../controllers/authController');

  try {
    // Test 1: Non-existent user returns 404 with clear message
    User.findOne = async () => null;
    const res1 = createRes();
    await authController.forgotPassword({ body: { email: 'missing@equiroom.com' }, headers: {} }, res1);
    assert.strictEqual(res1.statusCode, 404);
    assert.strictEqual(res1.body.success, false);
    console.log('✅ Test 1 Passed: Non-existent account returns 404.');

    // Test 2: Missing SMTP creds in production returns 503 instead of fake success or hang
    process.env.NODE_ENV = 'production';
    delete process.env.EMAIL_USER;
    delete process.env.EMAIL_PASS;
    storedUser = createMockUser();
    User.findOne = async () => storedUser;
    const res2 = createRes();
    await authController.forgotPassword({ body: { email: 'test@equiroom.com' }, headers: { origin: 'https://equiroom.netlify.app' } }, res2);
    assert.strictEqual(res2.statusCode, 503);
    assert.strictEqual(res2.body.success, false);
    assert.ok(storedUser.resetPasswordOTP && storedUser.resetPasswordOTP.length === 6);
    console.log('✅ Test 2 Passed: Missing SMTP credentials in production returns explicit 503 error.');

    // Test 3: Missing SMTP creds in local dev returns 200 with dev console hint (and hides OTP from JSON!)
    process.env.NODE_ENV = 'development';
    const res3 = createRes();
    await authController.forgotPassword({ body: { email: 'test@equiroom.com' }, headers: { origin: 'http://localhost:5173' } }, res3);
    assert.strictEqual(res3.statusCode, 200);
    assert.strictEqual(res3.body.success, true);
    assert.strictEqual(res3.body.otp, undefined);
    assert.strictEqual(res3.body.resetLink, undefined);
    console.log('✅ Test 3 Passed: Dev mode without SMTP returns 200 without leaking OTP/resetLink in response.');

    // Test 4: Reset password with valid 6-digit OTP works and clears reset fields
    const currentOTP = storedUser.resetPasswordOTP;
    User.findOne = () => ({
      select: async () => storedUser
    });
    const res4 = createRes();
    await authController.resetPassword({
      body: {
        email: 'test@equiroom.com',
        otp: currentOTP,
        newPassword: 'newSecurePassword123'
      }
    }, res4);
    assert.strictEqual(res4.statusCode, 200);
    assert.strictEqual(res4.body.success, true);
    assert.strictEqual(storedUser.password, 'newSecurePassword123');
    assert.strictEqual(storedUser.resetPasswordOTP, undefined);
    assert.strictEqual(storedUser.resetPasswordToken, undefined);
    console.log('✅ Test 4 Passed: Valid OTP resets password and clears OTP/token.');

    // Test 5: Reset password with valid reset token (SHA-256) works even if OTP field empty
    const rawToken = crypto.randomBytes(32).toString('hex');
    storedUser.resetPasswordToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    storedUser.resetPasswordExpires = new Date(Date.now() + 3600000);
    const res5 = createRes();
    await authController.resetPassword({
      body: {
        email: 'test@equiroom.com',
        token: rawToken,
        otp: '',
        newPassword: 'anotherPassword456'
      }
    }, res5);
    assert.strictEqual(res5.statusCode, 200);
    assert.strictEqual(res5.body.success, true);
    assert.strictEqual(storedUser.password, 'anotherPassword456');
    console.log('✅ Test 5 Passed: Valid SHA-256 link token resets password.');

    // Test 6: Invalid OTP/token returns 400
    storedUser.resetPasswordOTP = '123456';
    storedUser.resetPasswordToken = crypto.createHash('sha256').update('validtoken').digest('hex');
    storedUser.resetPasswordExpires = new Date(Date.now() + 3600000);
    const res6 = createRes();
    await authController.resetPassword({
      body: {
        email: 'test@equiroom.com',
        otp: '000000',
        token: '000000',
        newPassword: 'password123'
      }
    }, res6);
    assert.strictEqual(res6.statusCode, 400);
    assert.strictEqual(res6.body.success, false);
    console.log('✅ Test 6 Passed: Invalid OTP/token rejected with 400.');

    console.log('\n🎉 ALL FORGOT/RESET PASSWORD UNIT TESTS PASSED!\n');
  } finally {
    User.findOne = origFindOne;
    emailConfig.isEmailConfigured = origIsEmailConfigured;
    emailConfig.sendMailWithFallback = origSendMailWithFallback;
    if (origNodeEnv !== undefined) process.env.NODE_ENV = origNodeEnv;
    else delete process.env.NODE_ENV;
    if (origEmailUser !== undefined) process.env.EMAIL_USER = origEmailUser;
    if (origEmailPass !== undefined) process.env.EMAIL_PASS = origEmailPass;
  }
};

runTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
