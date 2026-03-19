require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const logger = require('./lib/logger');

const PORT = process.env.PORT || 3001;
let server;

const start = async () => {
  await connectDB();

  server = app.listen(PORT, () => {
    logger.info(
      { port: Number(PORT), nodeEnv: process.env.NODE_ENV || 'development' },
      'Waiting-list service started'
    );
  });
};

const gracefulShutdown = (signal) => {
  logger.warn({ signal }, 'Shutdown signal received');

  if (!server) {
    process.exit(0);
    return;
  }

  server.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
};

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason) => {
  logger.fatal({ reason }, 'Unhandled promise rejection');
  if (!server) {
    process.exit(1);
    return;
  }
  server.close(() => process.exit(1));
});

process.on('uncaughtException', (error) => {
  logger.fatal({ err: error }, 'Uncaught exception');
  if (!server) {
    process.exit(1);
    return;
  }
  server.close(() => process.exit(1));
});

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

start().catch((error) => {
  logger.fatal({ err: error }, 'Failed to start waiting-list service');
  process.exit(1);
});
