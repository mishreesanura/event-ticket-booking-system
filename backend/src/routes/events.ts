import { Router } from 'express';
import { z } from 'zod';
import { Event } from '../models/Event.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import mongoose from 'mongoose';
import { randomBytes } from 'node:crypto';
import { Booking } from '../models/Booking.js';
export const eventRouter = Router();
const eventInput = z.object({ eventCode: z.string().min(2), name: z.string().min(2), venue: z.string().min(2), category: z.string().min(2), eventDateTime: z.coerce.date(), ticketPrice: z.number().nonnegative(), seats: z.number().int().positive(), description: z.string().optional(), city: z.string().optional() });
eventRouter.post('/:id/book', requireAuth, async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    const tickets = z.number().int().positive().parse(req.body.tickets);
    const userId = (req as typeof req & { user: { id: string } }).user.id;
    let booking;
    await session.withTransaction(async () => {
      const event = await Event.findOneAndUpdate({ _id: req.params.id, isArchived: false, eventDateTime: { $gt: new Date() }, seatsAvailable: { $gte: tickets } }, { $inc: { seatsAvailable: -tickets } }, { new: true, session });
      if (!event) throw Object.assign(new Error('Event is unavailable, has started, or does not have enough seats'), { status: 409 });
      booking = await Booking.create([{ bookingReference: `EVT-${randomBytes(5).toString('hex').toUpperCase()}`, userId, eventId: event.id, tickets, ticketPriceAtBooking: event.ticketPrice, totalPrice: event.ticketPrice * tickets }], { session }).then((items) => items[0]);
    });
    res.status(201).json({ booking });
  } catch (error) { next(error); } finally { await session.endSession(); }
});
eventRouter.get('/', requireAuth, async (req, res, next) => { try { const q = String(req.query.q ?? '').trim(); const date: Record<string, Date> = { $gte: new Date() }; if (req.query.from) date.$gte = new Date(String(req.query.from)); if (req.query.to) date.$lte = new Date(String(req.query.to)); const filter: Record<string, unknown> = { isArchived: false, eventDateTime: date }; if (req.query.category) filter.category = new RegExp(`^${String(req.query.category).replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')}$`, 'i'); if (req.query.minPrice || req.query.maxPrice) filter.ticketPrice = { ...(req.query.minPrice ? { $gte: Number(req.query.minPrice) } : {}), ...(req.query.maxPrice ? { $lte: Number(req.query.maxPrice) } : {}) }; if (q) filter.$or = [{ name: new RegExp(q, 'i') }, { venue: new RegExp(q, 'i') }, { category: new RegExp(q, 'i') }]; res.json({ events: await Event.find(filter).sort({ eventDateTime: 1 }).limit(100) }); } catch (e) { next(e); } });
eventRouter.get('/search', requireAuth, async (req, res, next) => { try { const q = String(req.query.q ?? '').trim(); const filter = { isArchived: false, eventDateTime: { $gte: new Date() }, ...(q ? { $or: [{ name: new RegExp(q, 'i') }, { venue: new RegExp(q, 'i') }, { category: new RegExp(q, 'i') }] } : {}) }; res.json({ events: await Event.find(filter).sort({ eventDateTime: 1 }).limit(100) }); } catch (e) { next(e); } });
eventRouter.get('/:id', requireAuth, async (req, res, next) => { try { const event = await Event.findOne({ _id: req.params.id, isArchived: false }); if (!event) return res.status(404).json({ error: 'Event not found' }); res.json({ event }); } catch (e) { next(e); } });
eventRouter.post('/', requireAuth, requireAdmin, async (req, res, next) => { try { const input = eventInput.parse(req.body); const event = await Event.create({ ...input, eventCode: input.eventCode.toUpperCase(), totalSeats: input.seats, seatsAvailable: input.seats }); res.status(201).json({ event }); } catch (e) { next(e); } });
eventRouter.put('/:id', requireAuth, requireAdmin, async (req, res, next) => { try { const input = eventInput.partial().parse(req.body); if (input.seats !== undefined) { const current = await Event.findById(req.params.id); if (!current || input.seats < current.totalSeats - current.seatsAvailable) return res.status(400).json({ error: 'Total seats cannot be lower than tickets already sold' }); (input as Record<string, unknown>).totalSeats = input.seats; (input as Record<string, unknown>).seatsAvailable = input.seats - (current.totalSeats - current.seatsAvailable); delete (input as Record<string, unknown>).seats; } if (input.eventCode) input.eventCode = input.eventCode.toUpperCase(); const event = await Event.findByIdAndUpdate(req.params.id, input, { new: true, runValidators: true }); if (!event) return res.status(404).json({ error: 'Event not found' }); res.json({ event }); } catch (e) { next(e); } });
eventRouter.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => { try { const event = await Event.findByIdAndUpdate(req.params.id, { isArchived: true }, { new: true }); if (!event) return res.status(404).json({ error: 'Event not found' }); res.json({ message: 'Event archived' }); } catch (e) { next(e); } });
eventRouter.post('/:id/add-seats', requireAuth, requireAdmin, async (req, res, next) => { try { const seats = z.number().int().positive().parse(req.body.seats); const event = await Event.findByIdAndUpdate(req.params.id, { $inc: { seatsAvailable: seats, totalSeats: seats } }, { new: true }); if (!event) return res.status(404).json({ error: 'Event not found' }); res.json({ event }); } catch (e) { next(e); } });
