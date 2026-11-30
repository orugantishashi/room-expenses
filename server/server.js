const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
require('dotenv').config();

const connectDB = require('./config/db');

// Connect Database
connectDB();

const app = express();
const server = http.createServer(app);

// Allowed origins for CORS security
const allowedOrigins = [
  'https://romm-expenses.netlify.app',
  'https://room-expenses.netlify.app',
  process.env.CLIENT_URL,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5000',
  'http://127.0.0.1:5000',
  'http://localhost:3000',
  'http://127.0.0.1:3000'
].filter(Boolean);

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin) {
      return callback(null, true);
    }
    const isAllowed =
      allowedOrigins.includes(origin) ||
      /\.netlify\.app$/.test(origin) ||
      /\.onrender\.com$/.test(origin) ||
      /^http:\/\/(localhost|127\.0\.0\.1)(:[0-9]+)?$/.test(origin);

    if (isAllowed) {
      callback(null, true);
    } else {
      callback(null, false);
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

// 1. HTTP Security Headers (Helmet)
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  crossOriginEmbedderPolicy: false
}));

// 2. Strict CORS Protection
app.use(cors(corsOptions));

// Handle OPTIONS preflight requests explicitly (must be before rate limiters and routes)
app.options('*', cors(corsOptions));

// 3. Payload size limit (Prevents Memory Exhaustion / Denial of Service)
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// 4. Data Sanitization against NoSQL query injection (strips $ and . characters)
app.use(mongoSanitize());

// 5. Prevent HTTP Parameter Pollution
app.use(hpp());

// 6. Rate Limiting (Prevents Brute-force, Scraping & DoS attacks)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // Limit each IP to 300 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP address, please try again after 15 minutes.'
  }
});
app.use('/api', apiLimiter);

// Stricter rate limit on Auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please wait 15 minutes.'
  }
});
app.use('/api/auth', authLimiter);

// Initialize Socket.IO with restricted CORS
const io = new Server(server, {
  cors: {
    origin: corsOptions.origin,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true
  }
});

// Pass Socket.IO to req
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Socket.IO Events
io.on('connection', (socket) => {
  console.log(`🔌 Socket Connected: ${socket.id}`);

  socket.on('join_room', (roomId) => {
    if (roomId && typeof roomId === 'string' && roomId.length <= 64) {
      socket.join(roomId);
    }
  });

  socket.on('join_user', (userId) => {
    if (userId && typeof userId === 'string' && userId.length <= 64) {
      socket.join(`user:${userId}`);
    }
  });

  socket.on('leave_room', (roomId) => {
    if (roomId && typeof roomId === 'string' && roomId.length <= 64) {
      socket.leave(roomId);
    }
  });

  socket.on('disconnect', () => {
    console.log(`🔌 Socket Disconnected: ${socket.id}`);
  });
});

// API Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/rooms', require('./routes/roomRoutes'));
app.use('/api/expenses', require('./routes/expenseRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/budget', require('./routes/budgetRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/reminders', require('./routes/reminderRoutes'));
app.use('/api/savings', require('./routes/savingRoutes'));
app.use('/api/feedback', require('./routes/feedbackRoutes'));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', secure: true, time: new Date().toISOString() });
});

// Serve frontend dist if available (Production build)
const clientDist = path.join(__dirname, '../client/dist');
if (require('fs').existsSync(clientDist)) {
  app.use(express.static(clientDist, {
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      } else if (filePath.includes('assets')) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
      }
      if (filePath.endsWith('.css')) {
        res.setHeader('Content-Type', 'text/css');
      } else if (filePath.endsWith('.js')) {
        res.setHeader('Content-Type', 'application/javascript');
      }
    }
  }));

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/assets/')) {
      return next();
    }
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// 7. Secure Centralized Error Handling Middleware (Prevents Information Leakage)
app.use((err, req, res, next) => {
  console.error('⚠️ Secure Error Handler Caught:', err.message);

  if (err.name === 'UnauthorizedError') {
    return res.status(401).json({ success: false, message: 'Invalid or missing authorization token.' });
  }

  const isDev = process.env.NODE_ENV === 'development';
  return res.status(err.status || 500).json({
    success: false,
    message: isDev ? err.message : 'An unexpected security-monitored error occurred.'
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`🛡️ Secure Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});
