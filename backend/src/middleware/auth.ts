import type { Request, RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
export type AuthUser = { id: string; role: 'USER' | 'ADMIN' };
export const requireAuth: RequestHandler = (req, res, next) => { const token = req.headers.authorization?.replace(/^Bearer\s+/i, ''); if (!token) return res.status(401).json({ error: 'Authentication required' }); try { (req as Request & { user?: AuthUser }).user = jwt.verify(token, process.env.JWT_SECRET!) as AuthUser; next(); } catch { return res.status(401).json({ error: 'Invalid or expired token' }); } };
export const requireAdmin: RequestHandler = (req, res, next) => { if ((req as Request & { user?: AuthUser }).user?.role !== 'ADMIN') return res.status(403).json({ error: 'Admin access required' }); next(); };
