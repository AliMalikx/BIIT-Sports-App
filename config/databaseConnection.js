require('dotenv').config();
const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    console.log("Connecting to MongoDB...");

    const conn = await mongoose.connect(
      process.env.MONGODB_URI
    );

    console.log("✅ Mongo DB connected:", conn.connection.host);
  } catch (error) {
    console.error("❌ FULL DB ERROR:");
    console.error(error);
    process.exit(1);
  }
};

module.exports = connectDB;