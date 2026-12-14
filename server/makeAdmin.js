// Usage: node makeAdmin.js user@example.com
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';

dotenv.config();

const email = String(process.argv[2] || '').trim().toLowerCase();
if (!email) {
  console.error('Usage: node makeAdmin.js <email>');
  process.exit(1);
}

await mongoose.connect(process.env.MONGO_URI);
const user = await User.findOneAndUpdate({ email }, { role: 'admin' }, { new: true });
console.log(user ? `${user.email} is now an admin` : `No user with email ${email}`);
await mongoose.disconnect();
process.exit(user ? 0 : 1);
