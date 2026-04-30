const pino = require('pino');

const allowedLevels = new Set(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']);
const envLevel = (process.env.LOG_LEVEL || 'info').toLowerCase();
const serviceName = process.env.SERVICE_NAME || 'waiting-list';

const logger = pino({
  level: allowedLevels.has(envLevel) ? envLevel : 'info',
  messageKey: 'msg',
  timestamp: () => `,"time":"${new Date().toISOString()}"`,
  base: undefined,
  formatters: {
    level: (label) => ({ level: label }),
    bindings: () => ({ service: serviceName }),
    log: (object) => {
      const { err, error, client_ip, ...rest } = object;
      const context = { ...rest };
      if (client_ip) context.ip = client_ip;

      // Extract error message if present
      const errorMsg = error || err?.message || (err instanceof Error ? err.message : (typeof err === 'string' ? err : null));

      return {
        context: Object.keys(context).length > 0 ? context : {},
        error: errorMsg || null
      };
    }
  },
  redact: {
    paths: [
      'req.headers.authorization',
      '*.password',
      '*.token',
      '*.email',
      'email',
      '*.name',
      'name',
      '*.message',
      'message'
    ],
    remove: true
  }
});

module.exports = logger;
