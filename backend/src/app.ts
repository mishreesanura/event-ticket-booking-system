import express from 'express';
import type { RequestHandler } from 'express';
import cors from 'cors';
import helmetModule from 'helmet';
import { authRouter } from './routes/auth.js';
import { eventRouter } from './routes/events.js';
import { bookingRouter } from './routes/bookings.js';

export const app = express();
const helmet = helmetModule as unknown as () => RequestHandler;
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL ?? 'http://localhost:5173' }));
app.use(express.json({ limit: '100kb' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRouter);
app.use('/api/events', eventRouter);
app.use('/api/bookings', bookingRouter);
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error instanceof Error && error.name === 'ZodError') return res.status(400).json({ error: 'Invalid request', details: error.message });
  if (error instanceof Error && (error as { code?: number }).code === 11000) return res.status(409).json({ error: 'A unique value already exists' });
  const status = (error as { status?: number }).status;
  if (status) return res.status(status).json({ error: error instanceof Error ? error.message : 'Request failed' });
  console.error(error); return res.status(500).json({ error: 'Internal server error' });
});

export default function handler(req: express.Request, res: express.Response) {
  return app(req, res);
}
