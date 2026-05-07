const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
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

// Rate limiting
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many requests, please try again later.' }
});

// Apply general limiter to all routes
app.use(generalLimiter);

// Body parser
app.use(express.json());

// Enable CORS
app.use(cors());

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'waiting-list',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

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
