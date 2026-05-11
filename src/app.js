const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const waitingListRoutes = require('./routes/waitingListRoutes');
const logger = require('./lib/logger');

const app = express();
app.set('trust proxy', true);
const pinoHttp = require('pino-http')({ 
  logger,
  genReqId: (req) => req.headers['x-request-id'] || Math.random().toString(36).substring(7),
  serializers: {
    req: (req) => ({
      id: req.id,
      method: req.method,
      url: req.url,
      query: req.query,
      remoteAddress: req.remoteAddress,
      remotePort: req.remotePort,
    }),
    res: (res) => ({
      statusCode: res.statusCode,
    }),
  },
});

// Apply pino-http logger
app.use(pinoHttp);

// Health check (BEFORE other middlewares)
app.get('/health', (req, res) => {
  const dbStatus = mongoose.connection.readyState;
  const statusMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  const isHealthy = dbStatus === 1;

  res.status(isHealthy ? 200 : 503).json({
    status: isHealthy ? 'ok' : 'unhealthy',
    database: statusMap[dbStatus] || 'unknown',
    service: 'waiting-list',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

// Body parser
app.use(express.json());

// Enable CORS
app.use(cors());

// Routes
app.use('/', waitingListRoutes);

app.use((err, req, res, next) => {
  logger.error(
    {
      err,
      requestId: req.id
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
