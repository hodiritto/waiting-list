const express = require('express');
const cors = require('cors');
const waitingListRoutes = require('./routes/waitingListRoutes');

const app = express();

// Body parser
app.use(express.json());

// Enable CORS
app.use(cors());

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime() });
});

// Routes
app.use('/', waitingListRoutes);

module.exports = app;
