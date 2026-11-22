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
    const { roomName, customCode } = req.body;
    if (!roomName || !roomName.trim()) {
      return res.status(400).json({ success: false, message: 'Room name is required' });
    }

    let roomCode = '';
    if (customCode && typeof customCode === 'string' && customCode.trim().length >= 4) {
      const sanitized = customCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      const existing = await Room.findOne({ roomCode: sanitized });
      if (existing) {
        return res.status(400).json({ success: false, message: 'Room code already in use, please choose another or leave blank to auto-generate' });
      }
      roomCode = sanitized;
    } else {
      roomCode = generateRoomCode();
      while (await Room.findOne({ roomCode })) {
        roomCode = generateRoomCode();
      }
    }

    const room = await Room.create({
      roomName: roomName.trim(),
      roomCode,
      members: [req.user._id],
      createdBy: req.user._id,
      pendingRequests: []
    });

    req.user.roomId = room._id;
    req.user.pendingRoomId = null;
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

// @desc    Join an existing room using room code (or submit request for admin approval)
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
      return res.status(404).json({ success: false, message: 'No room found with this room code. Please verify the code.' });
    }

    const userIdStr = req.user._id.toString();

    // Case 1: Already a member or creator -> grant access immediately
    const isMember = room.members.some(m => m.toString() === userIdStr);
    const isCreator = room.createdBy.toString() === userIdStr;

    if (isMember || isCreator) {
      if (!isMember) {
        room.members.push(req.user._id);
        await room.save();
      }
      req.user.roomId = room._id;
      req.user.pendingRoomId = null;
      await req.user.save();

      const populatedRoom = await Room.findById(room._id)
        .populate('members', 'name email _id')
        .populate('pendingRequests.user', 'name email _id');

      await seedRoomInitialData(room._id, populatedRoom.members);

      return res.json({
        success: true,
        alreadyMember: true,
        message: 'You are already a member of this room.',
        data: populatedRoom
      });
    }

    // Case 2: Already requested and pending
    const isPending = room.pendingRequests && room.pendingRequests.some(r => r.user && r.user.toString() === userIdStr);
    if (isPending) {
      req.user.pendingRoomId = room._id;
      await req.user.save();

      return res.json({
        success: true,
        pending: true,
        message: 'Your request to join this room has already been sent. Waiting for Room Admin approval.',
        data: {
          _id: room._id,
          roomName: room.roomName,
          roomCode: room.roomCode
        }
      });
    }

    // Case 3: New join request -> add to pendingRequests for Admin Approval
    room.pendingRequests.push({
      user: req.user._id,
      requestedAt: new Date()
    });
    await room.save();

    req.user.pendingRoomId = room._id;
    await req.user.save();

    // Notify room admin via socket if connected
    if (req.io) {
      req.io.to(room._id.toString()).emit('room:join_request', {
        user: {
          _id: req.user._id,
          name: req.user.name,
          email: req.user.email
        },
        requestedAt: new Date(),
        roomCode: room.roomCode,
        roomName: room.roomName
      });
    }

    return res.json({
      success: true,
      pending: true,
      message: 'Join request submitted successfully! Once the room admin approves, you will be added to the room.',
      data: {
        _id: room._id,
        roomName: room.roomName,
        roomCode: room.roomCode
      }
    });
  } catch (error) {
    console.error('Join room error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get pending join requests for the room (Admin only)
// @route   GET /api/rooms/pending-requests
exports.getPendingRequests = async (req, res) => {
  try {
    if (!req.user.roomId) {
      return res.status(400).json({ success: false, message: 'You are not in any room' });
    }

    const room = await Room.findById(req.user.roomId).populate('pendingRequests.user', 'name email _id');
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }

    if (room.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the room admin can view pending join requests' });
    }

    return res.json({
      success: true,
      data: room.pendingRequests || []
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Approve a join request (Admin only)
// @route   POST /api/rooms/approve-request
exports.approveJoinRequest = async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ success: false, message: 'Target user ID is required' });
    }

    if (!req.user.roomId) {
      return res.status(400).json({ success: false, message: 'You are not in a room' });
    }

    const room = await Room.findById(req.user.roomId);
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }

    if (room.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only room admin can approve join requests' });
    }

    // Remove from pendingRequests
    room.pendingRequests = room.pendingRequests.filter(r => r.user && r.user.toString() !== userId.toString());

    // Add to members if not already
    const isAlreadyMember = room.members.some(m => m.toString() === userId.toString());
    if (!isAlreadyMember) {
      room.members.push(userId);
    }
    await room.save();

    // Update target user
    const targetUser = await User.findById(userId);
    if (targetUser) {
      targetUser.roomId = room._id;
      targetUser.pendingRoomId = null;
      await targetUser.save();
    }

    const populatedRoom = await Room.findById(room._id)
      .populate('members', 'name email _id')
      .populate('pendingRequests.user', 'name email _id');

    await seedRoomInitialData(room._id, populatedRoom.members);

    // Notify room and target user via socket
    if (req.io) {
      req.io.to(room._id.toString()).emit('room:request_approved', {
        userId,
        userName: targetUser ? targetUser.name : 'Roommate',
        room: populatedRoom
      });
      req.io.to(`user:${userId}`).emit('user:approved', {
        userId,
        roomId: room._id,
        room: populatedRoom
      });
      req.io.emit('user:approved', {
        userId,
        roomId: room._id,
        roomName: room.roomName
      });
    }

    return res.json({
      success: true,
      message: `${targetUser ? targetUser.name : 'User'} has been approved and joined the room!`,
      data: populatedRoom
    });
  } catch (error) {
    console.error('Approve join error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Reject a join request (Admin only)
// @route   POST /api/rooms/reject-request
exports.rejectJoinRequest = async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ success: false, message: 'Target user ID is required' });
    }

    const room = await Room.findById(req.user.roomId);
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }

    if (room.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only room admin can reject join requests' });
    }

    room.pendingRequests = room.pendingRequests.filter(r => r.user && r.user.toString() !== userId.toString());
    await room.save();

    const targetUser = await User.findById(userId);
    if (targetUser && targetUser.pendingRoomId && targetUser.pendingRoomId.toString() === room._id.toString()) {
      targetUser.pendingRoomId = null;
      await targetUser.save();
    }

    if (req.io) {
      req.io.to(room._id.toString()).emit('room:request_rejected', { userId });
      req.io.to(`user:${userId}`).emit('user:rejected', { userId, roomId: room._id });
      req.io.emit('user:rejected', { userId, roomId: room._id });
    }

    const populatedRoom = await Room.findById(room._id)
      .populate('members', 'name email _id')
      .populate('pendingRequests.user', 'name email _id');

    return res.json({
      success: true,
      message: 'Join request rejected',
      data: populatedRoom
    });
  } catch (error) {
    console.error('Reject join error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Cancel user's own pending join request
// @route   POST /api/rooms/cancel-request
exports.cancelJoinRequest = async (req, res) => {
  try {
    const pendingRoomId = req.user.pendingRoomId;
    if (pendingRoomId) {
      const room = await Room.findById(pendingRoomId);
      if (room && room.pendingRequests) {
        room.pendingRequests = room.pendingRequests.filter(
          r => r.user && r.user.toString() !== req.user._id.toString()
        );
        await room.save();
      }
      req.user.pendingRoomId = null;
      await req.user.save();
    }

    return res.json({
      success: true,
      message: 'Pending join request cancelled successfully'
    });
  } catch (error) {
    console.error('Cancel request error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get current user's room details or pending status
// @route   GET /api/rooms/current
exports.getCurrentRoom = async (req, res) => {
  try {
    if (req.user.roomId) {
      const room = await Room.findById(req.user.roomId)
        .populate('members', 'name email _id')
        .populate('pendingRequests.user', 'name email _id');
      
      if (room) {
        const isAdmin = room.createdBy.toString() === req.user._id.toString();
        return res.json({
          success: true,
          data: room,
          isAdmin,
          pending: false
        });
      }
    }

    // Check if user has a pending join request
    if (req.user.pendingRoomId) {
      const pendingRoom = await Room.findById(req.user.pendingRoomId)
        .select('roomName roomCode createdBy')
        .populate('createdBy', 'name email');

      if (pendingRoom) {
        return res.json({
          success: true,
          data: null,
          pending: true,
          pendingRoom: {
            _id: pendingRoom._id,
            roomName: pendingRoom.roomName,
            roomCode: pendingRoom.roomCode,
            adminName: pendingRoom.createdBy ? pendingRoom.createdBy.name : 'Room Admin'
          }
        });
      } else {
        // Room no longer exists, clear flag
        req.user.pendingRoomId = null;
        await req.user.save();
      }
    }

    return res.json({
      success: true,
      data: null,
      pending: false
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update Room details (Admin only - Rename room, change deletion policy)
// @route   PUT /api/rooms/update
exports.updateRoom = async (req, res) => {
  try {
    if (!req.user.roomId) {
      return res.status(400).json({ success: false, message: 'You are not in a room' });
    }

    const room = await Room.findById(req.user.roomId);
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found' });
    }

    if (room.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only Room Admin can update room settings' });
    }

    const { roomName, deletionPolicy, notifyOnDelete } = req.body;
    if (roomName && roomName.trim()) {
      room.roomName = roomName.trim();
    }
    if (deletionPolicy && ['anyone', 'admin_only'].includes(deletionPolicy)) {
      room.deletionPolicy = deletionPolicy;
    }
    if (typeof notifyOnDelete === 'boolean') {
      room.notifyOnDelete = notifyOnDelete;
    }

    await room.save();

    const populatedRoom = await Room.findById(room._id)
      .populate('members', 'name email _id')
      .populate('pendingRequests.user', 'name email _id');

    if (req.io) {
      req.io.to(room._id.toString()).emit('room:updated', populatedRoom);
    }

    return res.json({
      success: true,
      message: 'Room settings updated successfully',
      data: populatedRoom
    });
  } catch (error) {
    console.error('Update room error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Leave current room (for any member)
// @route   POST /api/rooms/leave
exports.leaveRoom = async (req, res) => {
  try {
    if (!req.user.roomId) {
      return res.status(400).json({ success: false, message: 'You are not a member of any room.' });
    }

    const roomId = req.user.roomId._id || req.user.roomId;
    const room = await Room.findById(roomId);
    if (!room) {
      req.user.roomId = null;
      await req.user.save();
      return res.json({ success: true, message: 'Left room successfully' });
    }

    // Filter out user from room.members
    room.members = room.members.filter(m => m.toString() !== req.user._id.toString());

    // If user was creator/admin and other members remain, reassign creator to next member
    if (room.createdBy.toString() === req.user._id.toString() && room.members.length > 0) {
      room.createdBy = room.members[0];
    }

    await room.save();

    req.user.roomId = null;
    req.user.pendingRoomId = null;
    await req.user.save();

    if (req.io) {
      const populatedRoom = await Room.findById(roomId)
        .populate('members', 'name email _id')
        .populate('pendingRequests.user', 'name email _id');
      req.io.to(roomId.toString()).emit('room:members_updated', populatedRoom);
      req.io.to(`user:${req.user._id}`).emit('user:left_room', { roomId });
    }

    return res.json({
      success: true,
      message: 'You have left the room successfully.'
    });
  } catch (error) {
    console.error('Leave room error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Remove/kick a member from the room (Room Admin only)
// @route   DELETE /api/rooms/members/:memberId
exports.removeMember = async (req, res) => {
  try {
    if (!req.user.roomId) {
      return res.status(400).json({ success: false, message: 'You are not in a room.' });
    }

    const roomId = req.user.roomId._id || req.user.roomId;
    const room = await Room.findById(roomId);
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found.' });
    }

    // Must be admin
    if (room.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only Room Admin can remove members.' });
    }

    const { memberId } = req.params;
    if (memberId === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Admin cannot remove themselves. Use Leave Room instead.' });
    }

    // Remove from room.members
    room.members = room.members.filter(m => m.toString() !== memberId);
    await room.save();

    // Detach user from room
    const targetUser = await User.findById(memberId);
    if (targetUser) {
      targetUser.roomId = null;
      targetUser.pendingRoomId = null;
      await targetUser.save();
    }

    const populatedRoom = await Room.findById(roomId)
      .populate('members', 'name email _id')
      .populate('pendingRequests.user', 'name email _id');

    if (req.io) {
      req.io.to(roomId.toString()).emit('room:members_updated', populatedRoom);
      req.io.to(`user:${memberId}`).emit('user:removed_from_room', {
        roomId,
        adminName: req.user.name
      });
      req.io.emit('user:removed_from_room', {
        userId: memberId,
        roomId,
        adminName: req.user.name
      });
    }

    return res.json({
      success: true,
      message: `${targetUser ? targetUser.name : 'Member'} has been removed from the room.`,
      data: populatedRoom
    });
  } catch (error) {
    console.error('Remove member error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Transfer Room Admin role to another member
// @route   PUT /api/rooms/transfer-admin
exports.transferAdmin = async (req, res) => {
  try {
    if (!req.user.roomId) {
      return res.status(400).json({ success: false, message: 'You are not in a room.' });
    }

    const roomId = req.user.roomId._id || req.user.roomId;
    const room = await Room.findById(roomId);
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found.' });
    }

    // Must be current admin
    if (room.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the current Room Admin can transfer admin ownership.' });
    }

    const { newAdminId } = req.body;
    if (!newAdminId) {
      return res.status(400).json({ success: false, message: 'Target new admin ID is required.' });
    }

    if (newAdminId === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You are already the Room Admin.' });
    }

    const isMember = room.members.some(m => m.toString() === newAdminId.toString());
    if (!isMember) {
      return res.status(400).json({ success: false, message: 'New admin must be an existing room member.' });
    }

    const targetUser = await User.findById(newAdminId);
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'Target user not found.' });
    }

    // Transfer admin
    room.createdBy = targetUser._id;
    await room.save();

    const populatedRoom = await Room.findById(roomId)
      .populate('members', 'name email _id')
      .populate('pendingRequests.user', 'name email _id');

    if (req.io) {
      req.io.to(roomId.toString()).emit('room:updated', populatedRoom);
      req.io.to(roomId.toString()).emit('room:admin_transferred', {
        roomId,
        newAdmin: { _id: targetUser._id, name: targetUser.name, email: targetUser.email },
        previousAdmin: { _id: req.user._id, name: req.user.name }
      });
    }

    return res.json({
      success: true,
      message: `Admin privileges successfully transferred to ${targetUser.name}!`,
      data: populatedRoom
    });
  } catch (error) {
    console.error('Transfer admin error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};
