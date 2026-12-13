import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';

const { mockFind, mockFindOne } = vi.hoisted(() => ({ mockFind: vi.fn(), mockFindOne: vi.fn() }));
vi.mock('./models/Event.js', () => ({ Event: { find: mockFind, findOne: mockFindOne } }));

import { app } from './application.js';

describe('API boundaries', () => {
  beforeEach(() => { vi.clearAllMocks(); vi.unstubAllEnvs(); });

  it('returns health', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('lets guests browse upcoming events', async () => {
    const events = [{ _id: 'event-1', name: 'Demo concert' }];
    mockFind.mockReturnValue({ sort: () => ({ limit: async () => events }) });
    const response = await request(app).get('/api/events');
    expect(response.status).toBe(200);
    expect(response.body.events).toEqual(events);
    expect(mockFind).toHaveBeenCalledWith(expect.objectContaining({ isArchived: false, eventDateTime: { $gte: expect.any(Date) } }));
  });

  it('includes events through the end of the selected end date and treats search text literally', async () => {
    mockFind.mockReturnValue({ sort: () => ({ limit: async () => [] }) });
    const response = await request(app).get('/api/events').query({ from: '2027-01-01', to: '2027-01-31', q: '[indie]+' });
    expect(response.status).toBe(200);
    const filter = mockFind.mock.calls[0][0];
    expect(filter.eventDateTime.$lte.toISOString()).toBe('2027-01-31T23:59:59.999Z');
    expect(filter.$or[0].name).toBeInstanceOf(RegExp);
    expect(filter.$or[0].name.test('[indie]+')).toBe(true);
    expect(filter.$or[0].name.test('indie indie')).toBe(false);
  });

  it('rejects inverted date and price ranges without querying MongoDB', async () => {
    const badDates = await request(app).get('/api/events').query({ from: '2027-02-01', to: '2027-01-01' });
    const badPrices = await request(app).get('/api/events').query({ minPrice: '500', maxPrice: '100' });
    const malformedPrice = await request(app).get('/api/events').query({ minPrice: 'free' });
    expect(badDates.status).toBe(400);
    expect(badPrices.status).toBe(400);
    expect(malformedPrice.status).toBe(400);
    expect(mockFind).not.toHaveBeenCalled();
  });

  it('rejects invalid registration input', async () => {
    const response = await request(app).post('/api/auth/register').send({ email: 'invalid', password: 'short' });
    expect(response.status).toBe(400);
  });

  it('requires a session for booking and booking history', async () => {
    const booking = await request(app).post('/api/events/507f1f77bcf86cd799439011/book').send({ tickets: 1 });
    const history = await request(app).get('/api/bookings/me');
    expect(booking.status).toBe(401);
    expect(history.status).toBe(401);
  });

  it('requires an admin session to publish events', async () => {
    const response = await request(app).post('/api/events').send({});
    expect(response.status).toBe(401);
  });

  it('returns client errors for malformed document ids instead of database cast errors', async () => {
    const secret = 'a'.repeat(40);
    vi.stubEnv('JWT_SECRET', secret);
    const userToken = jwt.sign({ id: '507f1f77bcf86cd799439011', role: 'USER' }, secret);
    const adminToken = jwt.sign({ id: '507f1f77bcf86cd799439011', role: 'ADMIN' }, secret);
    const detail = await request(app).get('/api/events/not-an-object-id');
    const booking = await request(app).post('/api/events/not-an-object-id/book').set('Authorization', `Bearer ${userToken}`).send({ tickets: 1 });
    const cancellation = await request(app).post('/api/bookings/not-an-object-id/cancel').set('Authorization', `Bearer ${userToken}`);
    const archive = await request(app).delete('/api/events/not-an-object-id').set('Authorization', `Bearer ${adminToken}`);
    expect(detail.status).toBe(400);
    expect(booking.status).toBe(400);
    expect(cancellation.status).toBe(400);
    expect(archive.status).toBe(400);
    expect(mockFindOne).not.toHaveBeenCalled();
  });

  it('does not allow a regular session to publish events', async () => {
    const secret = 'b'.repeat(40);
    vi.stubEnv('JWT_SECRET', secret);
    const userToken = jwt.sign({ id: '507f1f77bcf86cd799439011', role: 'USER' }, secret);
    const response = await request(app).post('/api/events').set('Authorization', `Bearer ${userToken}`).send({});
    expect(response.status).toBe(403);
    expect(response.body.error).toBe('Admin access required');
  });
});
