require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const connectDB = require('../config/db');

const seedAdmin = async () => {
  try {
    // Connect to database
    await connectDB();

    const adminEmail = 'admin@society.com';
    const adminExists = await User.findOne({ email: adminEmail });

    if (adminExists) {
      console.log(`Admin account already exists: ${adminEmail}`);
      process.exit(0);
    }

    // Create Admin
    const adminUser = new User({
      name: 'System Admin',
      email: adminEmail,
      password: 'admin123', // Will be hashed automatically by the pre-save hook
      flatNumber: 'Admin-HQ',
      role: 'admin',
    });

    await adminUser.save();
    console.log(`Admin account seeded successfully:`);
    console.log(`Email: ${adminEmail}`);
    console.log(`Password: admin123`);
    process.exit(0);
  } catch (error) {
    console.error(`Failed to seed admin: ${error.message}`);
    process.exit(1);
  }
};

seedAdmin();
