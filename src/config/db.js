const mongoose = require('mongoose');
require('dotenv').config();
const logger = require('../lib/logger');

const connectDB = async () => {
  // Rely on environment variable for the full connection string
  const mongoURI = process.env.MONGO_URI;

  if (!mongoURI) {
    throw new Error('MONGO_URI is not defined in environment variables');
  }

  const conn = await mongoose.connect(mongoURI);
  logger.info({ host: conn.connection.host }, 'MongoDB connected');
};

module.exports = connectDB;
