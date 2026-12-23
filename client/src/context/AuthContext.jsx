import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI, roomAPI } from '../services/api';
import { joinRoomSocket, joinUserSocket, getSocket } from '../services/socket';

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

  const [pendingRoom, setPendingRoom] = useState(() => {
    try {
      const saved = localStorage.getItem('pendingRoom');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [pendingRequests, setPendingRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Check if current user is admin of the room
  const isAdmin = Boolean(
    user && room && room.createdBy && (
      (typeof room.createdBy === 'object' && room.createdBy._id === user._id) ||
      room.createdBy === user._id
    )
  );

  const fetchMe = useCallback(async () => {
    const currentToken = localStorage.getItem('token');
    if (!currentToken) return;

    try {
      const res = await authAPI.getMe();
      if (res.data.success) {
        const u = res.data.data;
        setUser((prev) => (JSON.stringify(prev) === JSON.stringify(u) ? prev : u));
        try {
          localStorage.setItem('user', JSON.stringify(u));
        } catch (e) {}

        if (u.roomId) {
          const roomObj = typeof u.roomId === 'object' ? u.roomId : null;
          setRoom((prev) => (JSON.stringify(prev) === JSON.stringify(roomObj) ? prev : roomObj));
          setPendingRoom(null);
          try {
            localStorage.setItem('room', JSON.stringify(roomObj));
            localStorage.removeItem('pendingRoom');
          } catch (e) {}
          if (roomObj?._id) {
            joinRoomSocket(roomObj._id);
          }
          if (roomObj?.pendingRequests) {
            setPendingRequests(roomObj.pendingRequests);
          }
        } else if (u.pendingRoomId) {
          const pRoom = typeof u.pendingRoomId === 'object' ? u.pendingRoomId : { _id: u.pendingRoomId };
          setRoom(null);
          setPendingRoom(pRoom);
          try {
            localStorage.removeItem('room');
            localStorage.setItem('pendingRoom', JSON.stringify(pRoom));
          } catch (e) {}
        } else {
          setRoom(null);
          setPendingRoom(null);
          try {
            localStorage.removeItem('room');
            localStorage.removeItem('pendingRoom');
          } catch (e) {}
        }

        if (u._id) {
          joinUserSocket(u._id);
        }
      }
    } catch (err) {
      console.error('Fetch me error:', err);
      if (err.response?.status === 401) {
        logout();
      }
    }
  }, []);

  // Fetch pending requests for room admin
  const fetchPendingRequests = useCallback(async () => {
    if (!token || !room?._id || !isAdmin) return;
    try {
      const res = await roomAPI.getPendingRequests();
      if (res.data.success) {
        setPendingRequests(res.data.data || []);
      }
    } catch (err) {
      console.error('Fetch pending requests error:', err);
    }
  }, [token, room?._id, isAdmin]);

  useEffect(() => {
    if (token) {
      fetchMe();
    }
  }, [token, fetchMe]);

  useEffect(() => {
    if (room?._id && isAdmin) {
      fetchPendingRequests();
    }
  }, [room?._id, isAdmin, fetchPendingRequests]);

  // Auto-refresh user session & room info on tab focus / laptop lid wake / online reconnect (throttled)
  useEffect(() => {
    if (!token) return;
    let lastAuthSync = Date.now();

    const syncAuth = () => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - lastAuthSync < 15000) return;
      lastAuthSync = now;
      fetchMe();
      if (room?._id && isAdmin) {
        fetchPendingRequests();
      }
    };

    window.addEventListener('focus', syncAuth);
    document.addEventListener('visibilitychange', syncAuth);
    window.addEventListener('online', syncAuth);

    return () => {
      window.removeEventListener('focus', syncAuth);
      document.removeEventListener('visibilitychange', syncAuth);
      window.removeEventListener('online', syncAuth);
    };
  }, [token, room?._id, isAdmin, fetchMe, fetchPendingRequests]);

  // Real-time socket listeners for room join requests & approvals
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    if (user?._id) {
      joinUserSocket(user._id);
    }
    if (room?._id) {
      joinRoomSocket(room._id);
    }

    const handleJoinRequest = (data) => {
      if (isAdmin) {
        fetchPendingRequests();
      }
    };

    const handleUserApproved = async (data) => {
      // If this user was approved
      if (data.userId === user?._id || data.roomId) {
        await fetchMe();
      }
    };

    const handleUserRejected = (data) => {
      if (data.userId === user?._id) {
        setPendingRoom(null);
        try {
          localStorage.removeItem('pendingRoom');
        } catch (e) {}
        setError('Your join request was declined by the room admin.');
      }
    };

    const handleMembersUpdated = (updatedRoom) => {
      if (updatedRoom && updatedRoom._id === room?._id) {
        setRoom(updatedRoom);
        try {
          localStorage.setItem('room', JSON.stringify(updatedRoom));
        } catch (e) {}
      }
      if (isAdmin) {
        fetchPendingRequests();
      }
    };

    const handleUserRemoved = (data) => {
      if (!data || data.userId === user?._id) {
        setRoom(null);
        try {
          localStorage.removeItem('room');
        } catch (e) {}
        setError(`You have been removed from the room${data?.adminName ? ` by ${data.adminName}` : ''}.`);
      }
    };

    const handleAdminTransferred = (data) => {
      fetchMe();
    };

    socket.on('room:join_request', handleJoinRequest);
    socket.on('user:approved', handleUserApproved);
    socket.on('user:rejected', handleUserRejected);
    socket.on('room:request_approved', handleMembersUpdated);
    socket.on('room:members_updated', handleMembersUpdated);
    socket.on('user:removed_from_room', handleUserRemoved);
    socket.on('room:admin_transferred', handleAdminTransferred);

    return () => {
      socket.off('room:join_request', handleJoinRequest);
      socket.off('user:approved', handleUserApproved);
      socket.off('user:rejected', handleUserRejected);
      socket.off('room:request_approved', handleMembersUpdated);
      socket.off('room:members_updated', handleMembersUpdated);
      socket.off('user:removed_from_room', handleUserRemoved);
      socket.off('room:admin_transferred', handleAdminTransferred);
    };
  }, [user?._id, room?._id, isAdmin, fetchMe, fetchPendingRequests]);

  const login = async (email, password) => {
    setError(null);
    try {
      const res = await authAPI.login({ email, password });
      if (res.data.success) {
        const { token: newTok, ...userData } = res.data.data;
        localStorage.setItem('token', newTok);
        try {
          localStorage.setItem('user', JSON.stringify(userData));
          if (userData.roomId) {
            localStorage.setItem('room', JSON.stringify(userData.roomId));
            localStorage.removeItem('pendingRoom');
          } else if (userData.pendingRoomId) {
            localStorage.setItem('pendingRoom', JSON.stringify(userData.pendingRoomId));
            localStorage.removeItem('room');
          }
        } catch (e) {}

        setToken(newTok);
        setUser(userData);
        setRoom(userData.roomId || null);
        setPendingRoom(userData.pendingRoomId || null);

        if (userData._id) {
          joinUserSocket(userData._id);
        }
        if (userData.roomId?._id) {
          joinRoomSocket(userData.roomId._id);
        }
        return { success: true };
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed. Please check your credentials.';
      setError(msg);
      return { success: false, message: msg };
    }
  };

  const register = async (registerData) => {
    setError(null);
    try {
      const res = await authAPI.register(registerData);
      if (res.data.success) {
        const { token: newTok, ...userData } = res.data.data;
        localStorage.setItem('token', newTok);
        try {
          localStorage.setItem('user', JSON.stringify(userData));
          if (userData.roomId) {
            localStorage.setItem('room', JSON.stringify(userData.roomId));
            localStorage.removeItem('pendingRoom');
          } else if (userData.pendingRoomId) {
            localStorage.setItem('pendingRoom', JSON.stringify(userData.pendingRoomId));
            localStorage.removeItem('room');
          }
        } catch (e) {}

        setToken(newTok);
        setUser(userData);
        setRoom(userData.roomId || null);
        setPendingRoom(userData.pendingRoomId || null);

        if (userData._id) {
          joinUserSocket(userData._id);
        }
        if (userData.roomId?._id) {
          joinRoomSocket(userData.roomId._id);
        }
        return {
          success: true,
          pending: userData.isPendingJoin,
          message: userData.isPendingJoin
            ? 'Account created! Join request sent to room admin for approval.'
            : 'Account registered successfully!'
        };
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed.';
      setError(msg);
      return { success: false, message: msg };
    }
  };

  const createRoom = async (roomName, customCode) => {
    setError(null);
    try {
      const res = await roomAPI.createRoom({ roomName, customCode });
      if (res.data.success) {
        const newRoom = res.data.data;
        setRoom(newRoom);
        setPendingRoom(null);
        try {
          localStorage.setItem('room', JSON.stringify(newRoom));
          localStorage.removeItem('pendingRoom');
        } catch (e) {}

        if (user) {
          const updatedUser = { ...user, roomId: newRoom, pendingRoomId: null };
          setUser(updatedUser);
          try {
            localStorage.setItem('user', JSON.stringify(updatedUser));
          } catch (e) {}
        }
        joinRoomSocket(newRoom._id);
        return { success: true, data: newRoom };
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
        if (res.data.pending) {
          // Join request pending admin approval
          const pRoom = res.data.data;
          setPendingRoom(pRoom);
          try {
            localStorage.setItem('pendingRoom', JSON.stringify(pRoom));
          } catch (e) {}
          return { success: true, pending: true, message: res.data.message };
        } else {
          // Already member or directly joined
          const joinedRoom = res.data.data;
          setRoom(joinedRoom);
          setPendingRoom(null);
          try {
            localStorage.setItem('room', JSON.stringify(joinedRoom));
            localStorage.removeItem('pendingRoom');
          } catch (e) {}

          if (user) {
            const updatedUser = { ...user, roomId: joinedRoom, pendingRoomId: null };
            setUser(updatedUser);
            try {
              localStorage.setItem('user', JSON.stringify(updatedUser));
            } catch (e) {}
          }
          joinRoomSocket(joinedRoom._id);
          return { success: true, pending: false, message: 'Joined room successfully!' };
        }
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to join room';
      setError(msg);
      return { success: false, message: msg };
    }
  };

  const cancelJoinRequest = async () => {
    try {
      await roomAPI.cancelJoinRequest();
      setPendingRoom(null);
      try {
        localStorage.removeItem('pendingRoom');
      } catch (e) {}
      if (user) {
        const updatedUser = { ...user, pendingRoomId: null };
        setUser(updatedUser);
        try {
          localStorage.setItem('user', JSON.stringify(updatedUser));
        } catch (e) {}
      }
      return { success: true };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed to cancel request' };
    }
  };

  const approveRequest = async (userId) => {
    try {
      const res = await roomAPI.approveJoinRequest(userId);
      if (res.data.success) {
        setRoom(res.data.data);
        setPendingRequests(prev => prev.filter(r => (r.user?._id || r.user) !== userId));
        return { success: true, message: res.data.message };
      }
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Approval failed' };
    }
  };

  const rejectRequest = async (userId) => {
    try {
      const res = await roomAPI.rejectJoinRequest(userId);
      if (res.data.success) {
        setPendingRequests(prev => prev.filter(r => (r.user?._id || r.user) !== userId));
        return { success: true, message: res.data.message };
      }
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Rejection failed' };
    }
  };

  const leaveRoom = async () => {
    try {
      const res = await roomAPI.leaveRoom();
      if (res.data.success) {
        setRoom(null);
        try {
          localStorage.removeItem('room');
        } catch (e) {}
        if (user) {
          const updatedUser = { ...user, roomId: null };
          setUser(updatedUser);
          try {
            localStorage.setItem('user', JSON.stringify(updatedUser));
          } catch (e) {}
        }
        return { success: true, message: res.data.message };
      }
      return { success: false, message: res.data.message };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed to leave room' };
    }
  };

  const removeMember = async (memberId) => {
    try {
      const res = await roomAPI.removeMember(memberId);
      if (res.data.success) {
        setRoom(res.data.data);
        try {
          localStorage.setItem('room', JSON.stringify(res.data.data));
        } catch (e) {}
        return { success: true, message: res.data.message };
      }
      return { success: false, message: res.data.message };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed to remove member' };
    }
  };

  const transferAdmin = async (newAdminId) => {
    try {
      const res = await roomAPI.transferAdmin(newAdminId);
      if (res.data.success) {
        setRoom(res.data.data);
        try {
          localStorage.setItem('room', JSON.stringify(res.data.data));
        } catch (e) {}
        await fetchMe();
        return { success: true, message: res.data.message };
      }
      return { success: false, message: res.data.message };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Failed to transfer admin' };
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
          localStorage.removeItem('pendingRoom');
        } catch (e) {}
        setToken(newTok);
        setUser(userData);
        setRoom(userData.roomId || null);
        setPendingRoom(null);

        if (userData._id) {
          joinUserSocket(userData._id);
        }
        if (userData.roomId?._id) {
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

  const forgotPassword = async (email) => {
    setError(null);
    try {
      const res = await authAPI.forgotPassword({ email });
      return res.data;
    } catch (err) {
      let msg = err.response?.data?.message;
      if (!msg) {
        if (err.code === 'ECONNABORTED') {
          msg = 'Request timed out. The server may be waking up or email delivery took too long — please try again.';
        } else if (!err.response) {
          msg = 'Unable to reach the server. Please check your internet connection and try again.';
        } else {
          msg = 'Failed to request password reset OTP';
        }
      }
      setError(msg);
      return { success: false, message: msg };
    }
  };

  const resetPassword = async (payload) => {
    setError(null);
    try {
      const data = typeof payload === 'object' ? payload : { email: arguments[0], otp: arguments[1], newPassword: arguments[2] };
      const res = await authAPI.resetPassword(data);
      return res.data;
    } catch (err) {
      let msg = err.response?.data?.message;
      if (!msg) {
        if (err.code === 'ECONNABORTED') {
          msg = 'Request timed out. Please try again.';
        } else if (!err.response) {
          msg = 'Unable to reach the server. Please check your internet connection.';
        } else {
          msg = 'Failed to reset password';
        }
      }
      setError(msg);
      return { success: false, message: msg };
    }
  };

  const updateProfile = async (profileData) => {
    setError(null);
    try {
      const res = await authAPI.updateProfile(profileData);
      if (res.data.success) {
        const u = res.data.data;
        setUser(u);
        try {
          localStorage.setItem('user', JSON.stringify(u));
        } catch (e) {}
        return { success: true, message: res.data.message };
      }
      return { success: false, message: res.data.message };
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update profile';
      setError(msg);
      return { success: false, message: msg };
    }
  };

  const updateRoomSettings = async (roomData) => {
    setError(null);
    try {
      const res = await roomAPI.updateRoom(roomData);
      if (res.data.success) {
        setRoom(res.data.data);
        try {
          localStorage.setItem('room', JSON.stringify(res.data.data));
        } catch (e) {}
        return { success: true, message: res.data.message };
      }
      return { success: false, message: res.data.message };
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update room settings';
      setError(msg);
      return { success: false, message: msg };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('room');
    localStorage.removeItem('pendingRoom');
    setToken(null);
    setUser(null);
    setRoom(null);
    setPendingRoom(null);
    setPendingRequests([]);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        room,
        pendingRoom,
        isAdmin,
        pendingRequests,
        loading,
        error,
        setError,
        login,
        register,
        selectProfile,
        updateProfile,
        updateRoomSettings,
        forgotPassword,
        resetPassword,
        createRoom,
        joinRoom,
        cancelJoinRequest,
        leaveRoom,
        removeMember,
        transferAdmin,
        approveRequest,
        rejectRequest,
        fetchPendingRequests,
        logout,
        refreshUser: fetchMe
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
