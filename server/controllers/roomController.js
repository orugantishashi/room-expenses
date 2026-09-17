const Room = require('../models/Room');
const User = require('../models/User');
const { seedRoomInitialData } = require('../utils/seedSampleData');

// Generate 6-char upper-case random code
const generateRoomCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

// @desc    Create a new room
// @route   POST /api/rooms/create
exports.createRoom = async (req, res) => {
  try {
    const { roomName } = req.body;
    if (!roomName || !roomName.trim()) {
      return res.status(400).json({ success: false, message: 'Room name is required' });
    }

    let roomCode = generateRoomCode();
    while (await Room.findOne({ roomCode })) {
      roomCode = generateRoomCode();
    }

    const room = await Room.create({
      roomName: roomName.trim(),
      roomCode,
      members: [req.user._id],
      createdBy: req.user._id
    });

    req.user.roomId = room._id;
    await req.user.save();

    // Populate members
    const populatedRoom = await Room.findById(room._id).populate('members', 'name email _id');

    // Seed initial sample data for easy demo experience
    await seedRoomInitialData(room._id, [req.user]);

    return res.status(201).json({
      success: true,
      data: populatedRoom
    });
  } catch (error) {
    console.error('Create room error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Join an existing room using room code
// @route   POST /api/rooms/join
exports.joinRoom = async (req, res) => {
  try {
    const { roomCode } = req.body;
    if (!roomCode || !roomCode.trim()) {
      return res.status(400).json({ success: false, message: 'Room code is required' });
    }

    const cleanCode = roomCode.trim().toUpperCase();
    const room = await Room.findOne({ roomCode: cleanCode });

    if (!room) {
      return res.status(440 || 404).json({ success: false, message: 'Room not found with provided code' });
    }

    if (!room.members.includes(req.user._id)) {
      room.members.push(req.user._id);
      await room.save();
    }

    req.user.roomId = room._id;
    await req.user.save();

    const populatedRoom = await Room.findById(room._id).populate('members', 'name email _id');

    // Seed/Ensure default room data
    await seedRoomInitialData(room._id, populatedRoom.members);

    return res.json({
      success: true,
      data: populatedRoom
    });
  } catch (error) {
    console.error('Join room error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get current user's room details
// @route   GET /api/rooms/current
exports.getCurrentRoom = async (req, res) => {
  try {
    if (!req.user.roomId) {
      return res.json({ success: true, data: null });
    }
    const room = await Room.findById(req.user.roomId).populate('members', 'name email _id');
    return res.json({
      success: true,
      data: room
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
