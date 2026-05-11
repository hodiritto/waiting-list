const mongoose = require('mongoose');
require('dotenv').config();
const logger = require('../lib/logger');

const MAX_RETRIES = 5;
const RETRY_INTERVAL = 5000; // 5 seconds

const connectDB = async (retryCount = 0) => {
  const mongoURI = process.env.MONGO_URI;

  if (!mongoURI) {
    throw new Error('MONGO_URI is not defined in environment variables');
  }

  try {
    const conn = await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    logger.info({ host: conn.connection.host }, 'MongoDB connected');
    
    // Handle connection errors after initial connection
    mongoose.connection.on('error', err => {
      logger.error({ err }, 'MongoDB connection error');
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
    });

  } catch (error) {
    if (retryCount < MAX_RETRIES) {
      logger.warn(
        { 
          err: error.message, 
          retryCount: retryCount + 1, 
          nextRetryIn: RETRY_INTERVAL / 1000 + 's' 
        }, 
        'Failed to connect to MongoDB, retrying...'
      );
      await new Promise(resolve => setTimeout(resolve, RETRY_INTERVAL));
      return connectDB(retryCount + 1);
    }
    logger.error({ err: error }, 'Could not connect to MongoDB after multiple retries');
    throw error;
  }
};

module.exports = connectDB;
