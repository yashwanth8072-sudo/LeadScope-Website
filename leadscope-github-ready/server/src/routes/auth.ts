import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import {
  AuthenticatedRequest,
  requireAuth,
  requireReviewer,
  signToken,
} from '../middleware/auth';

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4),
});

const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email(),
  password: z.string().min(6).max(100),
  title: z.string().min(2).max(60).optional(),
});

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid email and password are required.' });
    return;
  }

  const email = parsed.data.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = signToken(user);
  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      title: user.title,
      avatarColor: user.avatarColor,
    },
  });
});

// Public self-registration defaults strictly to RESEARCHER role (least-privilege)
router.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid registration data.',
    });
    return;
  }

  const email = parsed.data.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const colors = ['#2563EB', '#0EA5E9', '#4F46E5', '#0D9488'];
  const avatarColor = colors[Math.floor(Math.random() * colors.length)];

  const user = await prisma.user.create({
    data: {
      name: parsed.data.name.trim(),
      email,
      passwordHash,
      role: 'RESEARCHER',
      title: parsed.data.title?.trim() || 'Lead Researcher',
      avatarColor,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      title: true,
      avatarColor: true,
    },
  });

  const token = signToken(user);
  res.status(201).json({ token, user });
});

router.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

router.get('/users', requireAuth, async (_req, res) => {
  const users = await prisma.user.findMany({
    orderBy: [{ role: 'desc' }, { name: 'asc' }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      title: true,
      avatarColor: true,
      createdAt: true,
      _count: {
        select: {
          createdLeads: true,
          assignedLeads: true,
          reviewedLeads: true,
        },
      },
    },
  });
  res.json({ users });
});

router.patch(
  '/users/:id/role',
  requireAuth,
  requireReviewer,
  async (req: AuthenticatedRequest, res) => {
    const roleSchema = z.object({ role: z.enum(['RESEARCHER', 'REVIEWER']) });
    const parsed = roleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid role value.' });
      return;
    }

    const targetId = String(req.params.id);
    if (targetId === req.user?.id && parsed.data.role !== 'REVIEWER') {
      res.status(400).json({ error: 'Cannot downgrade your own active reviewer session.' });
      return;
    }

    const updated = await prisma.user.update({
      where: { id: targetId },
      data: { role: parsed.data.role },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        title: true,
        avatarColor: true,
      },
    });
    res.json({ user: updated });
  }
);

export default router;
