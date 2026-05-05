const pino = require('pino');

const allowedLevels = new Set(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']);
const envLevel = (process.env.LOG_LEVEL || 'info').toLowerCase();
const serviceName = process.env.SERVICE_NAME || 'waiting-list';

const logger = pino({
  level: allowedLevels.has(envLevel) ? envLevel : 'info',
  messageKey: 'msg',
  timestamp: () => `,"time":"${new Date().toISOString()}"`,
  formatters: {
    level: (label) => ({ level: label }),
    bindings: () => ({ service: serviceName }),
  },
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
      '*.password',
      '*.token',
      '*.email',
      'email',
      '*.to',
      'to',
      '*.from',
      'from',
      '*.address',
      'address',
      '*.name',
      'name',
      '*.message',
      'message'
    ],
    remove: true
  }
});

module.exports = logger;
