import { io } from 'socket.io-client';

let socket = null;
let currentRoomId = null;
let currentUserId = null;

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || window.location.origin;

export const initSocket = () => {
  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: true,
      transports: ['websocket', 'polling']
    });

    socket.on('connect', () => {
      console.log('⚡ Socket connected to server:', socket.id);
      // Re-join room and user rooms on reconnect
      if (currentRoomId) {
        socket.emit('join_room', currentRoomId.toString());
      }
      if (currentUserId) {
        socket.emit('join_user', currentUserId.toString());
      }
    });

    socket.on('reconnect', () => {
      if (currentRoomId) {
        socket.emit('join_room', currentRoomId.toString());
      }
      if (currentUserId) {
        socket.emit('join_user', currentUserId.toString());
      }
    });
  }
  return socket;
};

export const getSocket = () => socket || initSocket();

export const joinRoomSocket = (roomId) => {
  if (!roomId) return;
  currentRoomId = roomId.toString();
  const s = getSocket();
  if (s && s.connected) {
    s.emit('join_room', currentRoomId);
  }
};

export const joinUserSocket = (userId) => {
  if (!userId) return;
  currentUserId = userId.toString();
  const s = getSocket();
  if (s && s.connected) {
    s.emit('join_user', currentUserId);
  }
};

export const leaveRoomSocket = (roomId) => {
  const s = getSocket();
  if (s && roomId) {
    s.emit('leave_room', roomId.toString());
  }
  if (currentRoomId === roomId.toString()) {
    currentRoomId = null;
  }
};
