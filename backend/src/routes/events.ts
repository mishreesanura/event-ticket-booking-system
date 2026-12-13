import { Router } from 'express';
import { z } from 'zod';
import { Event } from '../models/Event.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import mongoose from 'mongoose';
import { randomBytes } from 'node:crypto';
import { Booking } from '../models/Booking.js';
export const eventRouter = Router();
const eventInput = z.object({ eventCode: z.string().min(2), name: z.string().min(2), venue: z.string().min(2), category: z.string().min(2), eventDateTime: z.coerce.date(), ticketPrice: z.number().nonnegative(), seats: z.number().int().positive(), description: z.string().optional(), city: z.string().optional() });
const searchFilters = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().max(60).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
});
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
eventRouter.post('/:id/book', requireAuth, async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid event id' });
  let session: mongoose.ClientSession | undefined;
  try {
    session = await mongoose.startSession();
    const tickets = z.number().int().positive().parse(req.body.tickets);
    const userId = (req as typeof req & { user: { id: string } }).user.id;
    let booking;
    await session.withTransaction(async () => {
      const event = await Event.findOneAndUpdate({ _id: req.params.id, isArchived: false, eventDateTime: { $gt: new Date() }, seatsAvailable: { $gte: tickets } }, { $inc: { seatsAvailable: -tickets } }, { new: true, session });
      if (!event) throw Object.assign(new Error('Event is unavailable, has started, or does not have enough seats'), { status: 409 });
      booking = await Booking.create([{ bookingReference: `EVT-${randomBytes(5).toString('hex').toUpperCase()}`, userId, eventId: event.id, tickets, ticketPriceAtBooking: event.ticketPrice, totalPrice: event.ticketPrice * tickets }], { session }).then((items) => items[0]);
    });
    res.status(201).json({ booking });
  } catch (error) { next(error); } finally { await session?.endSession(); }
});
eventRouter.get('/', async (req, res, next) => {
  try {
    const parsed = searchFilters.safeParse(req.query);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid search filters', details: parsed.error.issues.map((issue) => issue.message) });
    const { q, category, from, to, minPrice, maxPrice } = parsed.data;
    if (from && to && from > to) return res.status(400).json({ error: 'The end date must be on or after the start date' });
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) return res.status(400).json({ error: 'Maximum price must be greater than or equal to minimum price' });

    const today = new Date();
    const date: Record<string, Date> = { $gte: from && from > today ? from : today };
    if (to) {
      const inclusiveEnd = new Date(to);
      inclusiveEnd.setUTCHours(23, 59, 59, 999);
      date.$lte = inclusiveEnd;
    }
    const filter: Record<string, unknown> = { isArchived: false, eventDateTime: date };
    if (category) filter.category = new RegExp(`^${escapeRegex(category)}$`, 'i');
    if (minPrice !== undefined || maxPrice !== undefined) filter.ticketPrice = { ...(minPrice !== undefined ? { $gte: minPrice } : {}), ...(maxPrice !== undefined ? { $lte: maxPrice } : {}) };
    if (q) {
      const query = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ name: query }, { venue: query }, { category: query }, { city: query }];
    }
    return res.json({ events: await Event.find(filter).sort({ eventDateTime: 1 }).limit(100) });
  } catch (error) { return next(error); }
});
eventRouter.get('/search', async (req, res, next) => { try { const params = new URLSearchParams(); for (const key of ['q','category','from','to','minPrice','maxPrice']) { const value = req.query[key]; if (typeof value === 'string' && value.trim()) params.set(key, value.trim()); } return res.redirect(307, `/api/events?${params.toString()}`); } catch (e) { next(e); } });
eventRouter.get('/:id', async (req, res, next) => { try { if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid event id' }); const event = await Event.findOne({ _id: req.params.id, isArchived: false }); if (!event) return res.status(404).json({ error: 'Event not found' }); res.json({ event }); } catch (e) { next(e); } });
eventRouter.post('/', requireAuth, requireAdmin, async (req, res, next) => { try { const input = eventInput.parse(req.body); const event = await Event.create({ ...input, eventCode: input.eventCode.toUpperCase(), totalSeats: input.seats, seatsAvailable: input.seats }); res.status(201).json({ event }); } catch (e) { next(e); } });
eventRouter.put('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid event id' });
    const input = eventInput.partial().parse(req.body);
    if (input.eventCode) input.eventCode = input.eventCode.toUpperCase();

    let event;
    if (input.seats !== undefined) {
      const requestedTotal = input.seats;
      const session = await mongoose.startSession();
      let invalidSeatTotal = false;
      try {
        await session.withTransaction(async () => {
          const current = await Event.findById(req.params.id).session(session);
          if (!current) return;
          const sold = current.totalSeats - current.seatsAvailable;
          if (requestedTotal < sold) { invalidSeatTotal = true; return; }
          const update = { ...input, totalSeats: requestedTotal, seatsAvailable: requestedTotal - sold };
          delete (update as Partial<typeof input>).seats;
          event = await Event.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true, session });
        });
      } finally { await session.endSession(); }
      if (invalidSeatTotal) return res.status(400).json({ error: 'Total seats cannot be lower than tickets already sold' });
    } else {
      event = await Event.findByIdAndUpdate(req.params.id, input, { new: true, runValidators: true });
    }
    if (!event) return res.status(404).json({ error: 'Event not found' });
    return res.json({ event });
  } catch (error) { return next(error); }
});
eventRouter.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => { try { if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid event id' }); const event = await Event.findByIdAndUpdate(req.params.id, { isArchived: true }, { new: true }); if (!event) return res.status(404).json({ error: 'Event not found' }); res.json({ message: 'Event archived' }); } catch (e) { next(e); } });
eventRouter.post('/:id/add-seats', requireAuth, requireAdmin, async (req, res, next) => { try { if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid event id' }); const seats = z.number().int().positive().parse(req.body.seats); const event = await Event.findOneAndUpdate({ _id: req.params.id, isArchived: false, eventDateTime: { $gt: new Date() } }, { $inc: { seatsAvailable: seats, totalSeats: seats } }, { new: true }); if (!event) return res.status(404).json({ error: 'Upcoming event not found' }); res.json({ event }); } catch (e) { next(e); } });
