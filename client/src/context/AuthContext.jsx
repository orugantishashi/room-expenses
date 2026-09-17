import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI, roomAPI } from '../services/api';
import { joinRoomSocket } from '../services/socket';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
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
        setToken(newTok);
        await fetchMe();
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
        if (user) {
          setUser({ ...user, roomId: newRoom });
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
        if (user) {
          setUser({ ...user, roomId: joinedRoom });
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
        setToken(newTok);
        setUser(userData);
        setRoom(userData.roomId || null);
        if (userData.roomId && userData.roomId._id) {
          joinRoomSocket(userData.roomId._id);
        }
        await fetchMe();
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
