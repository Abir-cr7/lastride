const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

// Route imports
const authRoutes = require('./routes/authRoutes');
const publicRoutes = require('./routes/publicRoutes');
const requestRoutes = require('./routes/requestRoutes');
const adminRoutes = require('./routes/adminRoutes');
const aiRoutes = require('./routes/aiRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB Atlas & seed initial data
connectDB();

// CORS Configuration
const allowedOrigins = [
  process.env.CLIENT_URL,
  process.env.RENDER_EXTERNAL_URL,
  'http://localhost:5173',
  'http://localhost:3000',
]
  .filter(Boolean)
  .map((url) => url.replace(/\/$/, ''));

app.use((req, res, next) => {
  const hostOrigin = `${req.protocol}://${req.get('host')}`;
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, curl, same-origin GET) or same-host monolith origin
      if (
        !origin ||
        origin === hostOrigin ||
        allowedOrigins.includes(origin) ||
        process.env.NODE_ENV !== 'production'
      ) {
        callback(null, true);
      } else {
        callback(new Error('Blocked by CORS policy'));
      }
    },
    credentials: true,
  })(req, res, next);
});

// Body parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API Health & Info Endpoints
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
  });
});

// Mount API Routes
app.use('/api/auth', authRoutes);
app.use('/api', publicRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ai', aiRoutes);

// API-only 404 handler (always return JSON for unmatched /api/* endpoints)
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Cannot ${req.method} ${req.originalUrl} - API route not found`,
  });
});

// Serve Frontend Static Assets in Production (Render Monolith)
if (process.env.NODE_ENV === 'production') {
  const frontendDistPath = path.resolve(__dirname, '..', 'frontend', 'dist');
  app.use(express.static(frontendDistPath));

  // Wildcard catch-all route for React Router client-side navigation & refreshes
  app.get('*', (req, res) => {
    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });
} else {
  // Development root API status
  app.get('/', (req, res) => {
    res.status(200).json({
      success: true,
      message: '🚀 Rider Rescue API is running smoothly',
      timestamp: new Date().toISOString(),
      endpoints: {
        auth: '/api/auth',
        fuels: '/api/fuels',
        serviceCenters: '/api/service-centers',
        alerts: '/api/alerts',
        requests: '/api/requests',
        admin: '/api/admin',
        ai: '/api/ai',
      },
    });
  });

  app.use((req, res) => {
    res.status(404).json({
      success: false,
      message: `Cannot ${req.method} ${req.originalUrl} - Route not found`,
    });
  });
}

// Central Error Handler
app.use(errorHandler);

const server = app.listen(PORT, () => {
  console.log(`\n========================================`);
  console.log(`🚀 Rider Rescue Server running!`);
  console.log(`📡 Port: ${PORT}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`========================================\n`);
});

// Graceful shutdown handling
process.on('SIGINT', () => {
  console.log('\nGracefully shutting down from SIGINT (Ctrl+C)...');
  server.close(() => {
    console.log('Server process terminated.');
    process.exit(0);
  });
});

process.on('SIGTERM', () => {
  console.log('\nGracefully shutting down from SIGTERM...');
  server.close(() => {
    console.log('Server process terminated.');
    process.exit(0);
  });
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

module.exports = app;
