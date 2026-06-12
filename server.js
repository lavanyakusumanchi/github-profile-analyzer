const express = require('express');
const cors = require('cors');
require('dotenv').config();

const profileRoutes = require('./routes/profiles');
const { initDb } = require('./config/db');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Health check / root
app.get('/', (req, res) => {
  res.json({
    service: 'GitHub Profile Analyzer API',
    status: 'running',
    endpoints: {
      analyze:       'POST   /api/profiles/analyze   { "username": "<github_username>" }',
      listAll:       'GET    /api/profiles',
      getSingle:     'GET    /api/profiles/:username',
      deleteSingle:  'DELETE /api/profiles/:username'
    }
  });
});

// Routes
app.use('/api/profiles', profileRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('[ERROR]', err.message);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error'
  });
});

// Start server after DB is ready
initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err.message);
    process.exit(1);
  });
