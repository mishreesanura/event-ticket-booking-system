import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from './application.js';
describe('API boundaries', () => {
  it('returns health', async () => { const response = await request(app).get('/api/health'); expect(response.status).toBe(200); expect(response.body).toEqual({ status: 'ok' }); });
  it('protects event listing', async () => { const response = await request(app).get('/api/events'); expect(response.status).toBe(401); });
  it('validates registration input', async () => { const response = await request(app).post('/api/auth/register').send({ email: 'invalid', password: 'short' }); expect(response.status).toBe(400); });
});
