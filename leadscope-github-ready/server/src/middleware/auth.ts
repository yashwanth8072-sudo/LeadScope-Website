import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';

const JWT_SECRET = process.env.JWT_SECRET || 'basixera-leadscope-dev-jwt-secret-change-in-production';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'RESEARCHER' | 'REVIEWER';
  title: string;
  avatarColor: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

export function signToken(user: { id: string; email: string; role: string }): string {
  return jwt.sign({ sub: user.id, email: user.email, role: user.role }, JWT_SECRET, {
    expiresIn: '7d',
  });
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { sub: string };
    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        title: true,
        avatarColor: true,
      },
    });

    if (!user) {
      res.status(401).json({ error: 'Session user not found.' });
      return;
    }

    req.user = {
      ...user,
      role: user.role === 'REVIEWER' ? 'REVIEWER' : 'RESEARCHER',
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session token.' });
  }
}

export function requireReviewer(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (req.user.role !== 'REVIEWER') {
    res.status(403).json({
      error: 'Reviewer / Admin permission required for verification or archive actions.',
    });
    return;
  }
  next();
}
