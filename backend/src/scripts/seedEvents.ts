import 'dotenv/config';
import mongoose from 'mongoose';
import { Event } from '../models/Event.js';

if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required');
const at = (days: number, hour: number) => { const date = new Date(); date.setDate(date.getDate() + days); date.setHours(hour, 0, 0, 0); return date; };
const demoEvents = [
  { eventCode: 'EV-MUM-001', name: 'Indie by the Sea', venue: 'NCPA Open Air Theatre', city: 'Mumbai', category: 'Concert', eventDateTime: at(12, 19), ticketPrice: 1499, totalSeats: 180, seatsAvailable: 180, description: 'An evening of independent music beside the Arabian Sea.' },
  { eventCode: 'EV-MUM-002', name: 'The Sunday Table', venue: 'The Bombay Canteen', city: 'Mumbai', category: 'Food & Drink', eventDateTime: at(18, 12), ticketPrice: 850, totalSeats: 36, seatsAvailable: 36, description: 'A guided seasonal tasting with the chefs behind the menu.' },
  { eventCode: 'EV-MUM-003', name: 'Stories After Dark', venue: 'Prithvi Theatre', city: 'Mumbai', category: 'Theatre', eventDateTime: at(24, 20), ticketPrice: 1200, totalSeats: 90, seatsAvailable: 90, description: 'New short plays from Mumbai writers and performers.' },
  { eventCode: 'EV-BLR-004', name: 'Future of Good Work', venue: 'The Humming Tree', city: 'Bengaluru', category: 'Conference', eventDateTime: at(31, 10), ticketPrice: 2200, totalSeats: 120, seatsAvailable: 120, description: 'A one-day gathering on building thoughtful teams and products.' },
  { eventCode: 'EV-DEL-005', name: 'City Run Club: India Gate', venue: 'Central Park, Connaught Place', city: 'Delhi', category: 'Sports', eventDateTime: at(8, 6), ticketPrice: 300, totalSeats: 60, seatsAvailable: 60, description: 'A friendly 5K loop with a post-run coffee stop.' },
  { eventCode: 'EV-PUN-006', name: 'Make Your Own Zine', venue: 'Pagdandi Books Chai Cafe', city: 'Pune', category: 'Workshop', eventDateTime: at(15, 15), ticketPrice: 650, totalSeats: 24, seatsAvailable: 24, description: 'An easygoing print workshop. Materials and chai included.' },
  { eventCode: 'EV-MUM-007', name: 'Laughing Matters', venue: 'Canvas Laugh Club', city: 'Mumbai', category: 'Comedy', eventDateTime: at(10, 21), ticketPrice: 700, totalSeats: 75, seatsAvailable: 75, description: 'A rotating line-up of stand-up comics and fresh material.' },
  { eventCode: 'EV-HYD-008', name: 'Deccan Night Market', venue: 'Taramati Baradari', city: 'Hyderabad', category: 'Festival', eventDateTime: at(27, 17), ticketPrice: 500, totalSeats: 250, seatsAvailable: 250, description: 'Local food, craft stalls and live folk music under the stars.' },
];
await mongoose.connect(process.env.MONGODB_URI);
for (const event of demoEvents) await Event.updateOne({ eventCode: event.eventCode }, { $setOnInsert: event }, { upsert: true });
console.log(`Demo seed complete: ${demoEvents.length} sample events checked (existing events preserved).`);
await mongoose.disconnect();
