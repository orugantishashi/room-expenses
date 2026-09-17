const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    let connUri = process.env.MONGODB_URI;

    if (!connUri || connUri.trim() === '' || connUri.includes('YOUR_MONGODB_URI')) {
      console.log('⚡ No MongoDB URI in .env. Initializing MongoMemoryServer for local testing...');
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongoServer = await MongoMemoryServer.create();
      connUri = mongoServer.getUri();
    }

    const conn = await mongoose.connect(connUri);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ Primary MongoDB Error: ${error.message}`);
    console.log('⚡ Starting MongoMemoryServer fallback...');
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mongoServer = await MongoMemoryServer.create();
      const fallbackUri = mongoServer.getUri();
      const conn = await mongoose.connect(fallbackUri);
      console.log(`✅ Fallback In-Memory MongoDB Connected: ${conn.connection.host}`);
    } catch (fallbackErr) {
      console.error(`❌ MongoMemoryServer Error: ${fallbackErr.message}`);
    }
  }
};

module.exports = connectDB;
