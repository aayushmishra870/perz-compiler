// Import Mongoose library to interact with MongoDB
const mongoose = require("mongoose");

/**
 * Connects the Express server to the MongoDB database.
 * Uses the MONGO_URI value stored in the .env file.
 */
const connectDB = async () => {
  // Skip connection gracefully if MONGO_URI has not been configured yet
  if (!process.env.MONGO_URI) {
    console.warn("Warning: MONGO_URI is not set in .env. Skipping database connection.");
    return;
  }

  try {
    // Attempt connection to MongoDB
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    // Log the error and stop the server if database connection fails
    console.error(`MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
