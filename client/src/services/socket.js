import { io } from 'socket.io-client';

let socket = null;

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || window.location.origin;

export const initSocket = () => {
  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: true,
      transports: ['websocket', 'polling']
    });

    socket.on('connect', () => {
      console.log('⚡ Socket connected to server:', socket.id);
    });
  }
  return socket;
};

export const getSocket = () => socket || initSocket();

export const joinRoomSocket = (roomId) => {
  const s = getSocket();
  if (s && roomId) {
    s.emit('join_room', roomId.toString());
  }
};

export const joinUserSocket = (userId) => {
  const s = getSocket();
  if (s && userId) {
    s.emit('join_user', userId.toString());
  }
};

export const leaveRoomSocket = (roomId) => {
  const s = getSocket();
  if (s && roomId) {
    s.emit('leave_room', roomId.toString());
  }
};
