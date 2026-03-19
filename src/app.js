const express = require('express');
const cors = require('cors');
const waitingListRoutes = require('./routes/waitingListRoutes');
const logger = require('./lib/logger');

const app = express();

// Body parser
app.use(express.json());

// Enable CORS
app.use(cors());

// Log request lifecycle with response status and duration.
app.use((req, res, next) => {
  const start = Date.now();

  res.on('finish', () => {
    logger.info(
      {
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
        durationMs: Date.now() - start,
        ip: req.ip
      },
      'HTTP request completed'
    );
  });

  next();
});

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', uptime: process.uptime() });
});

// Routes
app.use('/', waitingListRoutes);

app.use((err, req, res, next) => {
  logger.error(
    {
      err,
      method: req.method,
      path: req.originalUrl
    },
    'Unhandled route error'
  );

  if (res.headersSent) {
    next(err);
    return;
  }

  res.status(500).json({ success: false, error: 'Internal server error' });
});

module.exports = app;
