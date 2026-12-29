import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';

/**
 * Securely provisions the initial Placement Officer (admin) account
 * using environment variables. Public admin registration is disabled.
 */
const seedAdmin = async () => {
  const adminName = process.env.ADMIN_NAME || 'Placement Officer';
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    console.error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in server/.env');
    process.exit(1);
  }

  const connected = await connectDB();
  if (!connected) {
    process.exit(1);
  }

  try {
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (existingAdmin) {
      console.log(`Admin account already exists for ${adminEmail}`);
    } else {
      await User.create({
        name: adminName,
        email: adminEmail,
        password: adminPassword,
        role: 'admin',
        isVerified: true,
        isActive: true,
      });
      console.log(`Seeded admin account: ${adminEmail}`);
    }
  } finally {
    await mongoose.connection.close();
  }
};

seedAdmin();
