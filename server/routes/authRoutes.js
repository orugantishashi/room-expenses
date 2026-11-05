const express = require('express');
const router = express.Router();
const {
  registerUser,
  loginUser,
  getMe,
  getProfiles,
  selectProfile,
  forgotPassword,
  resetPassword,
  updateProfile
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.get('/profiles', getProfiles);
router.post('/select-profile', selectProfile);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

module.exports = router;
