const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Room = require('../models/Room');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'fallback_jwt_secret_key_12345', {
    expiresIn: '30d'
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
exports.registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide all required fields' });
    }

    const userExists = await User.findOne({ email: email.toLowerCase() });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'User with this email already exists' });
    }

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password
    });

    const token = generateToken(user._id);

    return res.status(201).json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        roomId: user.roomId,
        token
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Login user & get token
// @route   POST /api/auth/login
exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email: email.toLowerCase() })
      .select('+password')
      .populate({
        path: 'roomId',
        populate: { path: 'members', select: 'name email _id' }
      });

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const token = generateToken(user._id);

    return res.json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        roomId: user.roomId,
        token
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: 'roomId',
      populate: { path: 'members', select: 'name email _id' }
    });
    return res.json({
      success: true,
      data: user
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get available dashboards/profiles (Babullu, Pandu, Nissy)
// @route   GET /api/auth/profiles
exports.getProfiles = async (req, res) => {
  try {
    const { ensureDefaultProfilesAndRoom } = require('../utils/seedSampleData');
    const result = await ensureDefaultProfilesAndRoom();
    if (!result) {
      return res.status(500).json({ success: false, message: 'Failed to initialize profiles' });
    }

    const { users, room } = result;
    const profiles = users.map(u => ({
      _id: u._id,
      name: u.name,
      email: u.email,
      role: `${u.name}'s Dashboard`
    }));

    return res.json({
      success: true,
      data: {
        profiles,
        room: {
          _id: room._id,
          roomName: room.roomName,
          roomCode: room.roomCode
        }
      }
    });
  } catch (error) {
    console.error('Get profiles error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Select a dashboard profile directly (No password needed)
// @route   POST /api/auth/select-profile
exports.selectProfile = async (req, res) => {
  try {
    const { ensureDefaultProfilesAndRoom } = require('../utils/seedSampleData');
    await ensureDefaultProfilesAndRoom();

    const { profileName, email } = req.body;
    let query = {};
    if (email && typeof email === 'string') {
      query.email = email.trim().toLowerCase();
    } else if (profileName && typeof profileName === 'string') {
      // Escape regex special characters to prevent ReDoS attacks
      const sanitizedName = profileName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.name = new RegExp(`^${sanitizedName}$`, 'i');
    } else {
      query.name = 'Babullu';
    }

    let user = await User.findOne(query).populate({
      path: 'roomId',
      populate: { path: 'members', select: 'name email _id' }
    });

    if (!user) {
      // Fallback to first profile
      user = await User.findOne({ name: 'Babullu' }).populate({
        path: 'roomId',
        populate: { path: 'members', select: 'name email _id' }
      });
    }

    const token = generateToken(user._id);

    return res.json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        roomId: user.roomId,
        token
      }
    });
  } catch (error) {
    console.error('Select profile error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

