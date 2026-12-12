import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';

const { MONGODB_URI, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!MONGODB_URI || !ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error('MONGODB_URI, ADMIN_EMAIL, and ADMIN_PASSWORD are required');
if (ADMIN_PASSWORD.length < 12) throw new Error('ADMIN_PASSWORD must be at least 12 characters');
await mongoose.connect(MONGODB_URI);
await User.findOneAndUpdate({ email: ADMIN_EMAIL.toLowerCase() }, { name: 'Eventora Admin', email: ADMIN_EMAIL.toLowerCase(), passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12), role: 'ADMIN' }, { upsert: true, new: true, setDefaultsOnInsert: true });
console.log(`Admin account provisioned for ${ADMIN_EMAIL.toLowerCase()}`);
await mongoose.disconnect();
