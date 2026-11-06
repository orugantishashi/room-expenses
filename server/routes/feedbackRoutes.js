const express = require('express');
const router = express.Router();
const { submitFeedback } = require('../controllers/feedbackController');

// Optional protect middleware: allow both logged in and logged out users to send feedback
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const optionalAuth = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id).select('-password');
    } catch (e) {
      // Ignore token error for optional auth
    }
  }
  next();
};

router.post('/', optionalAuth, submitFeedback);

module.exports = router;

