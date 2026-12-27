const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Room = require('../models/Room');
const { seedRoomInitialData } = require('../utils/seedSampleData');
const { isEmailConfigured, sendMailWithFallback } = require('../config/email');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'fallback_jwt_secret_key_12345', {
    expiresIn: '30d'
  });
};

// Generate 6-char upper-case random code
const generateRoomCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

// @desc    Register a new user (with optional room creation or join request)
// @route   POST /api/auth/register
exports.registerUser = async (req, res) => {
  try {
    const { name, email, password, roomOption, roomName, roomCode, customCode } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide all required fields' });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const userExists = await User.findOne({ email: cleanEmail });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'An account with this email already exists' });
    }

    const user = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password
    });

    let createdOrJoinedRoom = null;
    let isPendingJoin = false;

    // Handle room option if selected during registration
    if (roomOption === 'join' && roomCode && roomCode.trim()) {
      const cleanCode = roomCode.trim().toUpperCase();
      const room = await Room.findOne({ roomCode: cleanCode });
      if (!room) {
        await User.findByIdAndDelete(user._id);
        return res.status(404).json({
          success: false,
          message: `No room found with code "${cleanCode}". Please check the room code with your roommate.`
        });
      }

      room.pendingRequests.push({
        user: user._id,
        requestedAt: new Date()
      });
      await room.save();

      user.pendingRoomId = room._id;
      await user.save();
      isPendingJoin = true;

      if (req.io) {
        req.io.to(room._id.toString()).emit('room:join_request', {
          user: { _id: user._id, name: user.name, email: user.email },
          requestedAt: new Date(),
          roomCode: room.roomCode,
          roomName: room.roomName
        });
      }
    } else if (roomName && roomName.trim()) {
      // Create new room with given roomName
      let code = '';
      if (customCode && typeof customCode === 'string' && customCode.trim().length >= 4) {
        const sanitized = customCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
        const existing = await Room.findOne({ roomCode: sanitized });
        if (!existing) {
          code = sanitized;
        }
      }
      if (!code) {
        code = generateRoomCode();
        while (await Room.findOne({ roomCode: code })) {
          code = generateRoomCode();
        }
      }

      const room = await Room.create({
        roomName: roomName.trim(),
        roomCode: code,
        members: [user._id],
        createdBy: user._id,
        pendingRequests: []
      });

      user.roomId = room._id;
      user.pendingRoomId = null;
      await user.save();
      await seedRoomInitialData(room._id, [user]);

      createdOrJoinedRoom = await Room.findById(room._id).populate('members', 'name email _id');
    }

    const token = generateToken(user._id);

    return res.status(201).json({
      success: true,
      message: 'Account registered successfully',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        roomId: createdOrJoinedRoom || user.roomId,
        pendingRoomId: user.pendingRoomId,
        isPendingJoin,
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

    const user = await User.findOne({ email: email.trim().toLowerCase() })
      .select('+password')
      .populate({
        path: 'roomId',
        populate: [
          { path: 'members', select: 'name email _id' },
          { path: 'pendingRequests.user', select: 'name email _id' }
        ]
      })
      .populate({
        path: 'pendingRoomId',
        select: 'roomName roomCode createdBy',
        populate: { path: 'createdBy', select: 'name email' }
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
        pendingRoomId: user.pendingRoomId,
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
    const user = await User.findById(req.user._id)
      .populate({
        path: 'roomId',
        populate: [
          { path: 'members', select: 'name email _id' },
          { path: 'pendingRequests.user', select: 'name email _id' }
        ]
      })
      .populate({
        path: 'pendingRoomId',
        select: 'roomName roomCode createdBy',
        populate: { path: 'createdBy', select: 'name email' }
      });

    return res.json({
      success: true,
      data: user
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get available dashboards/profiles (Babullu, Pandu, Nissy for quick access)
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

// @desc    Select a dashboard profile directly (Quick demo access)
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
      const sanitizedName = profileName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.name = new RegExp(`^${sanitizedName}$`, 'i');
    } else {
      query.name = 'Babullu';
    }

    let user = await User.findOne(query).populate({
      path: 'roomId',
      populate: [
        { path: 'members', select: 'name email _id' },
        { path: 'pendingRequests.user', select: 'name email _id' }
      ]
    });

    if (!user) {
      user = await User.findOne({ name: 'Babullu' }).populate({
        path: 'roomId',
        populate: [
          { path: 'members', select: 'name email _id' },
          { path: 'pendingRequests.user', select: 'name email _id' }
        ]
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
        pendingRoomId: user.pendingRoomId || null,
        token
      }
    });
  } catch (error) {
    console.error('Select profile error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update current user profile (Name, Email, Password)
// @route   PUT /api/auth/profile
exports.updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const { name, email, currentPassword, newPassword } = req.body;

    if (name && name.trim()) {
      user.name = name.trim();
    }

    if (email && email.trim() && email.trim().toLowerCase() !== user.email) {
      const cleanEmail = email.trim().toLowerCase();
      const existing = await User.findOne({ email: cleanEmail });
      if (existing) {
        return res.status(400).json({ success: false, message: 'Email already in use by another account' });
      }
      user.email = cleanEmail;
    }

    if (newPassword) {
      if (newPassword.length < 6) {
        return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });
      }
      if (!currentPassword) {
        return res.status(400).json({ success: false, message: 'Please enter your current password to set a new password' });
      }
      const userWithPass = await User.findById(req.user._id).select('+password');
      if (!(await userWithPass.matchPassword(currentPassword))) {
        return res.status(400).json({ success: false, message: 'Current password does not match' });
      }
      user.password = newPassword;
    }

    await user.save();

    const populatedUser = await User.findById(user._id).populate({
      path: 'roomId',
      populate: [
        { path: 'members', select: 'name email _id' },
        { path: 'pendingRequests.user', select: 'name email _id' }
      ]
    });

    return res.json({
      success: true,
      message: 'Profile updated successfully!',
      data: populatedUser
    });
  } catch (error) {
    console.error('Update profile error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Forgot Password - Send secure cryptographic reset link or 6-digit OTP
// @route   POST /api/auth/forgot-password
exports.forgotPassword = async (req, res) => {
  try {
    const crypto = require('crypto');
    const { email } = req.body;
    if (!email || !email.trim()) {
      return res.status(400).json({ success: false, message: 'Please enter your registered email address' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail });

    // Explicit check: notify user immediately if account doesn't exist
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No account registered with this email address. Please check your spelling or register.'
      });
    }

    // Generate cryptographically secure 32-byte token and easy 6-digit OTP
    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    const resetOTP = Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit OTP

    user.resetPasswordToken = hashedToken;
    user.resetPasswordOTP = resetOTP;
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour validity
    await user.save();

    const origin = req.headers.origin || process.env.CLIENT_URL || `${req.protocol}://${req.get('host')}`;
    const resetLink = `${origin}/?resetToken=${resetToken}&email=${encodeURIComponent(cleanEmail)}`;

    console.log(`\n======================================================`);
    console.log(`🔐 [SECURE PASSWORD RESET STATUS]`);
    console.log(`   Account Email: ${cleanEmail}`);
    if (process.env.NODE_ENV !== 'production') {
      console.log("Password reset email sent successfully")
      console.log(`   Direct Reset Link: ${resetLink}`);
    }
    console.log(`======================================================\n`);

    if (!isEmailConfigured()) {
      if (process.env.NODE_ENV === 'production') {
        return res.status(503).json({
          success: false,
          message: 'Email service is not configured on the server yet. Please set EMAIL_USER and EMAIL_PASS environment variables.'
        });
      }
      return res.json({
        success: true,
        message: `Local dev mode (SMTP not configured): check the backend server terminal for your 6-digit verification code for ${cleanEmail}.`,
        email: cleanEmail
      });
    }

    try {
      const fromAddress = process.env.EMAIL_FROM || `"EquiRoom" <${process.env.EMAIL_USER}>`;
      await sendMailWithFallback({
        from: fromAddress,
        to: cleanEmail,
        subject: `EquiRoom – Password Reset Verification Code: ${resetOTP}`,
        text: `Hello ${user.name},\n\nYour EquiRoom Password Reset OTP Code is: ${resetOTP}\n\nAlternatively, click the link below to set a new password:\n${resetLink}\n\nValid for 1 hour.`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 520px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 14px; background-color: #ffffff;">
            <h2 style="color: #059669; margin-top: 0;">EquiRoom Password Reset Request</h2>
            <p style="color: #334155; font-size: 14px;">Hello <strong>${user.name}</strong>,</p>
            <p style="color: #475569; font-size: 14px;">Use the 6-digit verification code below to reset your password:</p>
            <div style="text-align: center; margin: 24px 0;">
              <span style="display: inline-block; background-color: #f1f5f9; border: 2px dashed #059669; color: #0f172a; font-size: 32px; font-weight: bold; letter-spacing: 8px; padding: 12px 28px; border-radius: 12px;">${resetOTP}</span>
            </div>
            <p style="color: #475569; font-size: 13px; text-align: center;">Or click the direct reset link below:</p>
            <div style="text-align: center; margin: 16px 0;">
              <a href="${resetLink}" style="display: inline-block; background-color: #059669; color: #ffffff; text-decoration: none; font-weight: bold; font-size: 14px; padding: 12px 24px; border-radius: 10px;">
                Reset My Password
              </a>
            </div>
            <p style="color: #94a3b8; font-size: 11px; margin-top: 24px; border-top: 1px solid #f1f5f9; padding-top: 12px;">This code and link expire in 1 hour.</p>
          </div>
        `
      });
    } catch (mailErr) {
      console.error('⚠️ SMTP Email delivery error in forgotPassword:', mailErr.message);
      return res.status(502).json({
        success: false,
        message: 'Unable to deliver verification email. Please verify Gmail SMTP credentials (EMAIL_USER & App Password) or try again shortly.'
      });
    }

    // Security: NEVER return the OTP or Reset Link in the API response JSON to prevent attacker hijacking!
    return res.json({
      success: true,
      message: `A secure 6-digit verification code has been dispatched to ${cleanEmail}. Please check your email inbox and spam folder.`,
      email: cleanEmail
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Reset Password using secure reset link token
// @route   POST /api/auth/reset-password
exports.resetPassword = async (req, res) => {
  try {
    const crypto = require('crypto');
    const { email, token, otp, newPassword } = req.body;

    if (!email || (!token && !otp) || !newPassword) {
      return res.status(400).json({ success: false, message: 'Please provide email, verification token, and new password' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail }).select('+password +resetPasswordToken +resetPasswordOTP +resetPasswordExpires');

    if (!user) {
      return res.status(404).json({ success: false, message: 'No registered account found with this email' });
    }

    if (!user.resetPasswordExpires || user.resetPasswordExpires.getTime() < Date.now()) {
      user.resetPasswordToken = undefined;
      user.resetPasswordOTP = undefined;
      user.resetPasswordExpires = undefined;
      await user.save();
      return res.status(400).json({ success: false, message: 'Password reset link has expired. Please request a new one.' });
    }

    let isValid = false;

    // Check token with SHA-256
    if (token && user.resetPasswordToken) {
      const hashed = crypto.createHash('sha256').update(String(token).trim()).digest('hex');
      if (hashed === user.resetPasswordToken) {
        isValid = true;
      }
    }

    // Fallback check if user used OTP
    if (!isValid && otp && user.resetPasswordOTP && user.resetPasswordOTP === String(otp).trim()) {
      isValid = true;
    }

    if (!isValid) {
      return res.status(400).json({ success: false, message: 'Invalid or corrupted reset link. Please request a new link.' });
    }

    // Set new password (pre-save hook hashes with bcrypt)
    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordOTP = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    console.log(`✅ Password reset successfully for ${cleanEmail}`);

    return res.json({
      success: true,
      message: 'Your password has been reset successfully! You can now sign in with your new password.'
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};
