import dns from 'node:dns';
import mongoose from 'mongoose';
import env from './env.js';

// Resolve querySrv ECONNREFUSED on Windows / restrictive local ISP resolvers without interfering with Linux container DNS
if (process.platform === 'win32' || process.env.CUSTOM_DNS === 'true') {
  try {
    dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
  } catch (e) {
    // Ignore if not supported in environment
  }
}

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(env.MONGODB_URI);
    console.log(`✅ MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    // Optional direct replica set URI via environment variable if SRV DNS fails
    const fallbackUri = process.env.MONGODB_FALLBACK_URI;
    if (
      fallbackUri &&
      (error.message?.includes('querySrv') || error.message?.includes('ECONNREFUSED'))
    ) {
      console.warn('⚠️  SRV DNS query failed. Attempting MONGODB_FALLBACK_URI...');
      try {
        const conn = await mongoose.connect(fallbackUri);
        console.log(`✅ MongoDB connected (fallback URI): ${conn.connection.host}`);
        return conn;
      } catch (fallbackError) {
        console.error(`❌ MongoDB fallback connection failed: ${fallbackError.message}`);
        process.exit(1);
      }
    }
    console.error(`❌ MongoDB connection failed: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
