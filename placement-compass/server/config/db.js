import mongoose from 'mongoose';

/**
 * Connects Express to MongoDB using MONGODB_URI (or legacy MONGO_URI) from environment variables.
 * Logs connection status and returns true if connected, false otherwise.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;

  if (!mongoUri) {
    console.warn('MONGODB_URI is not defined in .env. Skipping database connection.');
    return false;
  }

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    return false;
  }
};

export default connectDB;
