const mongoose = require('mongoose');

const LOCAL_FALLBACK_URI = 'mongodb://127.0.0.1:27017/weather_forecast';

const connectDB = async () => {
  const primaryUri = process.env.MONGO_URI;

  if (!primaryUri) {
    throw new Error('MONGO_URI is missing from the .env file');
  }

  try {
    const connection = await mongoose.connect(primaryUri, {
      serverSelectionTimeoutMS: 6000
    });
    console.log(`MongoDB connected: ${connection.connection.host}`);
  } catch (primaryError) {
    const isLocalPrimary = /127\.0\.0\.1|localhost/i.test(primaryUri);
    if (isLocalPrimary) {
      console.error(`MongoDB connection error: ${primaryError.message}`);
      process.exit(1);
    }

    console.warn(`Primary MongoDB connection failed (${primaryError.message}). Trying local MongoDB fallback...`);
    try {
      const fallbackUri = process.env.LOCAL_MONGO_URI || LOCAL_FALLBACK_URI;
      const fallbackConn = await mongoose.connect(fallbackUri, {
        serverSelectionTimeoutMS: 4000
      });
      console.log(`MongoDB connected (local fallback): ${fallbackConn.connection.host}`);
    } catch (fallbackError) {
      console.error(`MongoDB connection error: ${primaryError.message}`);
      console.error(`Local fallback error: ${fallbackError.message}`);
      process.exit(1);
    }
  }
};

module.exports = connectDB;
