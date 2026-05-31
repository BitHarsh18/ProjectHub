/**
 * config/db.js
 * MongoDB connection configuration using Mongoose.
 * Reads MONGO_URI from the .env file.
 */
const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`\n❌ MongoDB connection failed!\n`);
    console.error(`   Error: ${error.message}\n`);
    console.error(`   ──────────────────────────────────────────────────`);
    console.error(`   FIX — Choose one of these options:\n`);
    console.error(`   Option A: Use MongoDB Atlas (free, no install)`);
    console.error(`     1. Go to https://cloud.mongodb.com → sign up free`);
    console.error(`     2. Create a free M0 cluster`);
    console.error(`     3. Get connection string → paste in .env as MONGO_URI\n`);
    console.error(`   Option B: Install MongoDB locally`);
    console.error(`     Download: https://www.mongodb.com/try/download/community`);
    console.error(`     Then run it as a Windows service and restart the server.\n`);
    console.error(`   ──────────────────────────────────────────────────\n`);
    process.exit(1);
  }
};

module.exports = connectDB;
