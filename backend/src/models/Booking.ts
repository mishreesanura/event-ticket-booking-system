import { Schema, model } from 'mongoose';

const bookingSchema = new Schema({
  bookingReference: { type: String, required: true, unique: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  eventId: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  tickets: { type: Number, required: true, min: 1 },
  ticketPriceAtBooking: { type: Number, required: true, min: 0 },
  totalPrice: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ['CONFIRMED', 'CANCELLED'], default: 'CONFIRMED', index: true },
  bookedAt: { type: Date, default: Date.now },
  cancelledAt: Date,
}, { timestamps: true });

export const Booking = model('Booking', bookingSchema);
