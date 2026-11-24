import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { Request, Response, NextFunction } from 'express';

const secret = process.env.JWT_ACCESS_SECRET || 'local-development-secret-change-me';
export interface Principal { id: string; role: string; sellerId?: string }
export interface AuthRequest extends Request { user?: Principal }
export const hashPassword = (value: string) => bcrypt.hash(value, 12);
export const verifyPassword = (value: string, hash: string) => bcrypt.compare(value, hash);
export const signToken = (user: Principal) => jwt.sign(user, secret, { expiresIn: '30m', issuer: 'marketsphere' });

export function auth(req: AuthRequest, res: Response, next: NextFunction) {
  const token = req.header('authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Sign in required' } });
  try {
    const decoded = jwt.verify(token, secret, { issuer: 'marketsphere' }) as Principal;
    if (!decoded.id) throw new Error('bad token');
    req.user = decoded; next();
  } catch {
    return res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'Session is invalid or expired' } });
  }
}
export const allow = (...roles: string[]) => (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.user || !roles.includes(req.user.role)) return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Insufficient permissions' } });
  next();
};
