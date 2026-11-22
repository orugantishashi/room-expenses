const express = require('express');
const router = express.Router();
const {
  createRoom,
  joinRoom,
  getCurrentRoom,
  getPendingRequests,
  approveJoinRequest,
  rejectJoinRequest,
  cancelJoinRequest,
  updateRoom,
  leaveRoom,
  removeMember,
  transferAdmin
} = require('../controllers/roomController');
const { protect } = require('../middleware/auth');

router.post('/create', protect, createRoom);
router.put('/update', protect, updateRoom);
router.put('/transfer-admin', protect, transferAdmin);
router.post('/join', protect, joinRoom);
router.get('/current', protect, getCurrentRoom);
router.get('/pending-requests', protect, getPendingRequests);
router.post('/approve-request', protect, approveJoinRequest);
router.post('/reject-request', protect, rejectJoinRequest);
router.post('/cancel-request', protect, cancelJoinRequest);
router.post('/leave', protect, leaveRoom);
router.delete('/members/:memberId', protect, removeMember);

module.exports = router;
