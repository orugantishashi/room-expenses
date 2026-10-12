import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI, roomAPI } from '../services/api';
import { joinRoomSocket } from '../services/socket';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [room, setRoom] = useState(() => {
    try {
      const saved = localStorage.getItem('room');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(() => {
    const hasToken = !!localStorage.getItem('token');
    const hasUser = !!localStorage.getItem('user');
    return hasToken && !hasUser;
  });
  const [error, setError] = useState(null);

  const fetchMe = async () => {
    try {
      if (!localStorage.getItem('token')) {
        setLoading(false);
        return;
      }
      const res = await authAPI.getMe();
      if (res.data.success) {
        const u = res.data.data;
        setUser(u);
        setRoom(u.roomId || null);
        try {
          localStorage.setItem('user', JSON.stringify(u));
          localStorage.setItem('room', JSON.stringify(u.roomId || null));
        } catch (e) {
          console.warn('Storage quota error:', e);
        }
        if (u.roomId && u.roomId._id) {
          joinRoomSocket(u.roomId._id);
        }
      }
    } catch (err) {
      console.error('Fetch me error:', err);
      logout();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMe();
  }, [token]);

  const login = async (email, password) => {
    setError(null);
    try {
      const res = await authAPI.login({ email, password });
      if (res.data.success) {
        const { token: newTok, ...userData } = res.data.data;
        localStorage.setItem('token', newTok);
        try {
          localStorage.setItem('user', JSON.stringify(userData));
          localStorage.setItem('room', JSON.stringify(userData.roomId || null));
        } catch (e) {}
        setToken(newTok);
        setUser(userData);
        setRoom(userData.roomId || null);
        if (userData.roomId && userData.roomId._id) {
          joinRoomSocket(userData.roomId._id);
        }
        return { success: true };
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed';
      setError(msg);
      return { success: false, message: msg };
    }
  };

  const register = async (name, email, password) => {
    setError(null);
    try {
      const res = await authAPI.register({ name, email, password });
      if (res.data.success) {
        const { token: newTok } = res.data.data;
        localStorage.setItem('token', newTok);
        setToken(newTok);
        await fetchMe();
        return { success: true };
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed';
      setError(msg);
      return { success: false, message: msg };
    }
  };

  const createRoom = async (roomName) => {
    setError(null);
    try {
      const res = await roomAPI.createRoom({ roomName });
      if (res.data.success) {
        const newRoom = res.data.data;
        setRoom(newRoom);
        try {
          localStorage.setItem('room', JSON.stringify(newRoom));
        } catch (e) {}
        if (user) {
          const updatedUser = { ...user, roomId: newRoom };
          setUser(updatedUser);
          try {
            localStorage.setItem('user', JSON.stringify(updatedUser));
          } catch (e) {}
        }
        joinRoomSocket(newRoom._id);
        return { success: true };
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to create room';
      setError(msg);
      return { success: false, message: msg };
    }
  };

  const joinRoom = async (roomCode) => {
    setError(null);
    try {
      const res = await roomAPI.joinRoom({ roomCode });
      if (res.data.success) {
        const joinedRoom = res.data.data;
        setRoom(joinedRoom);
        try {
          localStorage.setItem('room', JSON.stringify(joinedRoom));
        } catch (e) {}
        if (user) {
          const updatedUser = { ...user, roomId: joinedRoom };
          setUser(updatedUser);
          try {
            localStorage.setItem('user', JSON.stringify(updatedUser));
          } catch (e) {}
        }
        joinRoomSocket(joinedRoom._id);
        return { success: true };
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to join room';
      setError(msg);
      return { success: false, message: msg };
    }
  };

  const selectProfile = async (profileName) => {
    setError(null);
    try {
      const res = await authAPI.selectProfile({ profileName });
      if (res.data.success) {
        const { token: newTok, ...userData } = res.data.data;
        localStorage.setItem('token', newTok);
        try {
          localStorage.setItem('user', JSON.stringify(userData));
          localStorage.setItem('room', JSON.stringify(userData.roomId || null));
        } catch (e) {}
        setToken(newTok);
        setUser(userData);
        setRoom(userData.roomId || null);
        if (userData.roomId && userData.roomId._id) {
          joinRoomSocket(userData.roomId._id);
        }
        return { success: true };
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to select profile';
      setError(msg);
      return { success: false, message: msg };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('room');
    setToken(null);
    setUser(null);
    setRoom(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        room,
        loading,
        error,
        login,
        register,
        selectProfile,
        createRoom,
        joinRoom,
        logout,
        refreshUser: fetchMe
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
