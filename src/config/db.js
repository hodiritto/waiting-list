const mongoose = require('mongoose');
require('dotenv').config();

const connectDB = async () => {
  try {
    // Rely on environment variable for the full connection string
    const mongoURI = process.env.MONGO_URI;
    
    if (!mongoURI) {
      throw new Error('MONGO_URI is not defined in environment variables');
    }

    const conn = await mongoose.connect(mongoURI);
    console.log(`[waiting-list] MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`[waiting-list] Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
