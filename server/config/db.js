const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    let connUri = process.env.MONGODB_URI;

    if (!connUri || connUri.trim() === '' || connUri.includes('YOUR_MONGODB_URI')) {
      console.log('⚡ No MONGODB_URI found. Initializing MongoMemoryServer for local testing...');
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongoServer = await MongoMemoryServer.create();
      connUri = mongoServer.getUri();
    }

    const conn = await mongoose.connect(connUri, { serverSelectionTimeoutMS: 10000 });
    console.log(`✅ Primary MongoDB Connected successfully: ${conn.connection.host} (Database: ${conn.connection.name})`);
  } catch (error) {
    console.error(`❌ Primary MongoDB Atlas Connection Error: ${error.message}`);
    if (process.env.MONGODB_URI) {
      console.error('⚠️ WARNING: Unable to connect to configured process.env.MONGODB_URI.');
    }
    console.log('⚡ Starting MongoMemoryServer fallback...');
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongoServer = await MongoMemoryServer.create();
      const fallbackUri = mongoServer.getUri();
      const conn = await mongoose.connect(fallbackUri);
      console.log(`✅ Fallback In-Memory MongoDB Connected: ${conn.connection.host}`);
    } catch (fallbackErr) {
      console.error(`❌ MongoMemoryServer Fallback Error: ${fallbackErr.message}`);
    }
  }
};

module.exports = connectDB;
