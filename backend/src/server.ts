import 'dotenv/config';
import mongoose from 'mongoose';
import { app } from './application.js';

const port = Number(process.env.PORT ?? 5000);
const uri = process.env.MONGODB_URI;
if (!uri) throw new Error('MONGODB_URI is required. Configure backend/.env.');
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must contain at least 32 characters.');

await mongoose.connect(uri);
app.listen(port, () => console.log(`Eventora API listening on port ${port}`));
