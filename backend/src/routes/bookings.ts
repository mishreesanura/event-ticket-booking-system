import { Router } from 'express';
import mongoose from 'mongoose';
import { randomBytes } from 'node:crypto';
import { Booking } from '../models/Booking.js';
import { Event } from '../models/Event.js';
import { requireAuth } from '../middleware/auth.js';

export const bookingRouter = Router();
bookingRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const userId = (req as typeof req & { user: { id: string } }).user.id;
    const bookings = await Booking.find({ userId }).populate('eventId').sort({ bookedAt: -1 });
    res.json({ bookings });
  } catch (error) { next(error); }
});

bookingRouter.post('/:id/cancel', requireAuth, async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid booking id' });
  let session: mongoose.ClientSession | undefined;
  try {
    session = await mongoose.startSession();
    const userId = (req as typeof req & { user: { id: string } }).user.id;
    let cancelled;
    await session.withTransaction(async () => {
      const booking = await Booking.findOneAndUpdate({ _id: req.params.id, userId, status: 'CONFIRMED' }, { $set: { status: 'CANCELLED', cancelledAt: new Date() } }, { new: true, session });
      if (!booking) throw Object.assign(new Error('Booking not found or already cancelled'), { status: 404 });
      const event = await Event.findOneAndUpdate({ _id: booking.eventId, eventDateTime: { $gt: new Date() } }, { $inc: { seatsAvailable: booking.tickets } }, { new: true, session });
      if (!event) throw Object.assign(new Error('This booking can no longer be cancelled'), { status: 400 });
      cancelled = booking;
    });
    res.json({ booking: cancelled });
  } catch (error) { next(error); } finally { await session?.endSession(); }
});
