import { io } from 'socket.io-client';

let socket = null;

export const initSocket = () => {
  if (!socket) {
    socket = io(window.location.origin, {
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

export const leaveRoomSocket = (roomId) => {
  const s = getSocket();
  if (s && roomId) {
    s.emit('leave_room', roomId.toString());
  }
};
