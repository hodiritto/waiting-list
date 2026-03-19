const pino = require('pino');

const allowedLevels = new Set(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']);
const envLevel = (process.env.LOG_LEVEL || 'info').toLowerCase();

const logger = pino({
  name: process.env.SERVICE_NAME || 'waiting-list',
  level: allowedLevels.has(envLevel) ? envLevel : 'info',
  base: {
    service: process.env.SERVICE_NAME || 'waiting-list',
    env: process.env.NODE_ENV || 'development'
  },
  redact: {
    paths: ['req.headers.authorization', '*.password', '*.token'],
    remove: true
  },
  timestamp: pino.stdTimeFunctions.isoTime
});

module.exports = logger;
