if (!globalThis.crypto) {
    globalThis.crypto = require('crypto').webcrypto;
}
const mongoose = require('mongoose');
require('dotenv').config();

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI, {
            serverApi: { version: '1', strict: true, deprecationErrors: true }
        });
        console.log('MongoDB connected successfully');
    } catch (error) {
        console.error('MongoDB connection error:', error.message);
        process.exit(1);
    }
};

module.exports = connectDB;
