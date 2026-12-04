require('dotenv').config({ override: true });

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const weatherRoutes = require('./routes/weatherRoutes');

if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET, 'utf8') < 32) {
  throw new Error('JWT_SECRET must be set to a random value of at least 32 bytes');
}

const app = express();

const configuredOrigins = (process.env.FRONTEND_URL || 'http://localhost:3000,http://127.0.0.1:3000')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const allowedOrigins = new Set(configuredOrigins);
for (const origin of configuredOrigins) {
  if (origin.includes('localhost')) {
    allowedOrigins.add(origin.replace('localhost', '127.0.0.1'));
  } else if (origin.includes('127.0.0.1')) {
    allowedOrigins.add(origin.replace('127.0.0.1', 'localhost'));
  }
}

const isLoopbackOrigin = (origin) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin) || isLoopbackOrigin(origin)) {
      return callback(null, true);
    }
    return callback(Object.assign(new Error(`Origin ${origin} not allowed by CORS`), { status: 403 }));
  },
  credentials: true
}));
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({
    status: 'running',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'connecting...'
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/weather', weatherRoutes);

app.use((req, res) => {
  res.status(404).json({ message: 'API route not found' });
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(error.status || 500).json({
    message: error.status ? error.message : 'Server error'
  });
});

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  const server = app.listen(PORT, '127.0.0.1', () => {
    console.log(`Server running on http://127.0.0.1:${PORT}`);
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. Stop the existing server on port ${PORT} before starting another instance.`);
      process.exit(1);
    }
    throw error;
  });
});

module.exports = app;
