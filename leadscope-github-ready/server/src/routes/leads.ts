import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { computeNameSimilarity, normalizeDomain } from '../lib/domain';
import {
  AuthenticatedRequest,
  requireAuth,
  requireReviewer,
} from '../middleware/auth';

const router = Router();

export const LEAD_STATUSES = [
  'NEW',
  'RESEARCHING',
  'REVIEWED',
  'CONTACTED',
  'FOLLOW_UP_REQUIRED',
  'CONVERTED',
  'NOT_RELEVANT',
] as const;

const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'] as const;

const leadInclude = {
  createdBy: { select: { id: true, name: true, role: true, title: true, avatarColor: true } },
  assignedTo: { select: { id: true, name: true, role: true, title: true, avatarColor: true } },
  reviewedBy: { select: { id: true, name: true, role: true, title: true, avatarColor: true } },
  archivedBy: { select: { id: true, name: true } },
  serviceTags: { include: { serviceTag: true } },
  sources: {
    orderBy: { researchDate: 'desc' as const },
    include: {
      addedBy: { select: { id: true, name: true } },
      verifiedBy: { select: { id: true, name: true } },
    },
  },
  notes: {
    orderBy: { createdAt: 'desc' as const },
    include: {
      author: { select: { id: true, name: true, role: true, avatarColor: true } },
      resolvedBy: { select: { id: true, name: true } },
    },
  },
};

function computeCompleteness(lead: {
  businessName: string;
  website: string;
  industry: string;
  location: string;
  description: string;
  publicEmail?: string | null;
  publicPhone?: string | null;
  linkedinUrl?: string | null;
  serviceTags: unknown[];
  sources: Array<{ verificationStatus: string }>;
  notes: Array<{ needsVerification: boolean; verificationResolved: boolean }>;
  verificationStatus: string;
}): number {
  let score = 0;
  if (lead.businessName && lead.website) score += 20;
  if (lead.industry && lead.location && lead.description.length >= 20) score += 15;
  if (lead.publicEmail || lead.publicPhone || lead.linkedinUrl) score += 15;
  if (lead.serviceTags.length > 0) score += 15;
  if (lead.sources.length > 0) score += 15;
  if (lead.notes.length > 0) score += 10;
  if (lead.verificationStatus === 'VERIFIED') score += 10;
  return Math.min(100, score);
}

function serializeLead(lead: any) {
  const flaggedNotesCount = (lead.notes || []).filter(
    (n: any) => n.needsVerification && !n.verificationResolved
  ).length;

  return {
    ...lead,
    serviceTags: (lead.serviceTags || []).map((st: any) => st.serviceTag),
    flaggedNotesCount,
    completeness: computeCompleteness(lead),
  };
}

async function findDuplicates(params: {
  businessName?: string;
  website?: string;
  excludeId?: string;
}) {
  const targetDomain = normalizeDomain(params.website || '');
  const targetName = (params.businessName || '').trim();

  if (!targetDomain && targetName.length < 2) {
    return [];
  }

  const allLeads = await prisma.lead.findMany({
    where: params.excludeId ? { id: { not: params.excludeId } } : undefined,
    select: {
      id: true,
      businessName: true,
      website: true,
      normalizedDomain: true,
      status: true,
      verificationStatus: true,
      isArchived: true,
      industry: true,
    },
  });

  const matches: Array<{
    id: string;
    businessName: string;
    website: string;
    status: string;
    verificationStatus: string;
    isArchived: boolean;
    industry: string;
    matchType: 'EXACT_DOMAIN' | 'SIMILAR_NAME' | 'BOTH';
    similarityScore: number;
    reason: string;
  }> = [];

  for (const candidate of allLeads) {
    const domainMatch =
      Boolean(targetDomain) &&
      Boolean(candidate.normalizedDomain) &&
      (candidate.normalizedDomain === targetDomain ||
        candidate.normalizedDomain.endsWith(`.${targetDomain}`) ||
        targetDomain.endsWith(`.${candidate.normalizedDomain}`));

    const nameScore = targetName
      ? computeNameSimilarity(targetName, candidate.businessName)
      : 0;
    const nameMatch = nameScore >= 0.72;

    if (domainMatch || nameMatch) {
      const matchType =
        domainMatch && nameMatch ? 'BOTH' : domainMatch ? 'EXACT_DOMAIN' : 'SIMILAR_NAME';
      const reason =
        matchType === 'BOTH'
          ? 'Matches both normalized website domain and business name'
          : matchType === 'EXACT_DOMAIN'
          ? `Matches normalized domain (${candidate.normalizedDomain})`
          : `Similar business name (${Math.round(nameScore * 100)}% match)`;

      matches.push({
        id: candidate.id,
        businessName: candidate.businessName,
        website: candidate.website,
        status: candidate.status,
        verificationStatus: candidate.verificationStatus,
        isArchived: candidate.isArchived,
        industry: candidate.industry,
        matchType,
        similarityScore: domainMatch ? 1 : Number(nameScore.toFixed(2)),
        reason,
      });
    }
  }

  return matches.sort((a, b) => b.similarityScore - a.similarityScore).slice(0, 6);
}

router.use(requireAuth);

router.get('/meta', async (_req, res) => {
  const [serviceTags, users, leads] = await Promise.all([
    prisma.serviceTag.findMany({ orderBy: { name: 'asc' } }),
    prisma.user.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, role: true, title: true, avatarColor: true },
    }),
    prisma.lead.findMany({
      select: { industry: true, location: true },
      distinct: ['industry', 'location'],
    }),
  ]);

  const industries = Array.from(new Set(leads.map((l) => l.industry))).sort();
  const locations = Array.from(new Set(leads.map((l) => l.location))).sort();

  res.json({
    serviceTags,
    users,
    industries,
    locations,
    statuses: LEAD_STATUSES,
  });
});

router.get('/duplicates', async (req, res) => {
  const businessName = String(req.query.businessName || '');
  const website = String(req.query.website || '');
  const excludeId = req.query.excludeId ? String(req.query.excludeId) : undefined;

  const matches = await findDuplicates({ businessName, website, excludeId });
  res.json({ matches });
});

router.get('/', async (req, res) => {
  const {
    q,
    industry,
    location,
    serviceTag,
    status,
    verificationStatus,
    dateFrom,
    dateTo,
    includeArchived,
    priority,
    assignedToId,
  } = req.query;

  const where: any = {};

  if (includeArchived !== 'true') {
    where.isArchived = false;
  }

  if (industry && industry !== 'ALL') {
    where.industry = String(industry);
  }
  if (location && location !== 'ALL') {
    where.location = String(location);
  }
  if (status && status !== 'ALL') {
    where.status = String(status);
  }
  if (verificationStatus && verificationStatus !== 'ALL') {
    where.verificationStatus = String(verificationStatus);
  }
  if (priority && priority !== 'ALL') {
    where.priority = String(priority);
  }
  if (assignedToId && assignedToId !== 'ALL') {
    where.assignedToId = String(assignedToId);
  }

  if (serviceTag && serviceTag !== 'ALL') {
    const slugs = String(serviceTag)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (slugs.length > 0) {
      where.serviceTags = {
        some: {
          serviceTag: {
            slug: { in: slugs },
          },
        },
      };
    }
  }

  if (dateFrom || dateTo) {
    where.researchDate = {};
    if (dateFrom) {
      where.researchDate.gte = new Date(String(dateFrom));
    }
    if (dateTo) {
      const end = new Date(String(dateTo));
      end.setHours(23, 59, 59, 999);
      where.researchDate.lte = end;
    }
  }

  if (q && String(q).trim()) {
    const query = String(q).trim();
    where.OR = [
      { businessName: { contains: query } },
      { website: { contains: query } },
      { normalizedDomain: { contains: query.toLowerCase() } },
      { industry: { contains: query } },
      { location: { contains: query } },
      { description: { contains: query } },
    ];
  }

  const leads = await prisma.lead.findMany({
    where,
    include: leadInclude,
    orderBy: [{ updatedAt: 'desc' }],
  });

  res.json({ leads: leads.map(serializeLead) });
});

router.get('/:id', async (req, res) => {
  const leadId = String(req.params.id);
  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
    include: {
      ...leadInclude,
      activities: {
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { id: true, name: true, role: true, avatarColor: true } } },
      },
    },
  });

  if (!lead) {
    res.status(404).json({ error: 'Lead record not found.' });
    return;
  }

  const duplicates = await findDuplicates({
    businessName: lead.businessName,
    website: lead.website,
    excludeId: lead.id,
  });

  res.json({ lead: serializeLead(lead), potentialDuplicates: duplicates });
});

const createLeadSchema = z.object({
  businessName: z.string().min(2).max(160),
  website: z.string().min(3).max(300),
  industry: z.string().min(2).max(100),
  location: z.string().min(2).max(120),
  description: z.string().min(10).max(2000),
  publicEmail: z.string().email().optional().or(z.literal('')),
  publicPhone: z.string().max(40).optional().or(z.literal('')),
  linkedinUrl: z.string().max(300).optional().or(z.literal('')),
  status: z.enum(LEAD_STATUSES).default('NEW'),
  priority: z.enum(PRIORITIES).default('MEDIUM'),
  researchDate: z.string().optional(),
  dueDate: z.string().optional().nullable(),
  assignedToId: z.string().optional().nullable(),
  serviceTagIds: z.array(z.string()).min(1, 'Select at least one service need tag.'),
  discoveryOrigin: z.string().min(2).max(120),
  sourceUrl: z.string().min(4).max(400),
  initialNote: z.string().max(2000).optional(),
  noteNeedsVerification: z.boolean().optional(),
  acknowledgeDuplicate: z.boolean().optional(),
});

router.post('/', async (req: AuthenticatedRequest, res) => {
  const parsed = createLeadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid lead payload.',
    });
    return;
  }

  const data = parsed.data;
  const normalizedDomain = normalizeDomain(data.website);
  const duplicates = await findDuplicates({
    businessName: data.businessName,
    website: data.website,
  });

  if (duplicates.length > 0 && !data.acknowledgeDuplicate) {
    res.status(409).json({
      error: 'Potential duplicate lead detected. Review matches or confirm override.',
      duplicates,
    });
    return;
  }

  const researchDate = data.researchDate ? new Date(data.researchDate) : new Date();
  const dueDate = data.dueDate ? new Date(data.dueDate) : null;

  // Verification gate: newly created leads always start as UNVERIFIED
  const created = await prisma.lead.create({
    data: {
      businessName: data.businessName.trim(),
      website: data.website.trim(),
      normalizedDomain,
      industry: data.industry.trim(),
      location: data.location.trim(),
      description: data.description.trim(),
      publicEmail: data.publicEmail?.trim() || null,
      publicPhone: data.publicPhone?.trim() || null,
      linkedinUrl: data.linkedinUrl?.trim() || null,
      status: data.status === 'REVIEWED' ? 'RESEARCHING' : data.status,
      verificationStatus: 'UNVERIFIED',
      priority: data.priority,
      researchDate,
      dueDate,
      createdById: req.user!.id,
      assignedToId: data.assignedToId || req.user!.id,
      serviceTags: {
        create: data.serviceTagIds.map((serviceTagId) => ({ serviceTagId })),
      },
      sources: {
        create: {
          discoveryOrigin: data.discoveryOrigin.trim(),
          sourceUrl: data.sourceUrl.trim(),
          researchDate,
          verificationStatus: 'UNVERIFIED',
          addedById: req.user!.id,
        },
      },
      ...(data.initialNote?.trim()
        ? {
            notes: {
              create: {
                authorId: req.user!.id,
                content: data.initialNote.trim(),
                needsVerification: Boolean(data.noteNeedsVerification),
              },
            },
          }
        : {}),
      activities: {
        create: {
          userId: req.user!.id,
          action: 'CREATED',
          details: data.acknowledgeDuplicate
            ? `Created lead (duplicate warning acknowledged) from ${data.discoveryOrigin}`
            : `Created lead from ${data.discoveryOrigin}`,
        },
      },
    },
    include: leadInclude,
  });

  res.status(201).json({ lead: serializeLead(created) });
});

const updateLeadSchema = z.object({
  businessName: z.string().min(2).max(160).optional(),
  website: z.string().min(3).max(300).optional(),
  industry: z.string().min(2).max(100).optional(),
  location: z.string().min(2).max(120).optional(),
  description: z.string().min(10).max(2000).optional(),
  publicEmail: z.string().email().optional().or(z.literal('')).nullable(),
  publicPhone: z.string().max(40).optional().or(z.literal('')).nullable(),
  linkedinUrl: z.string().max(300).optional().or(z.literal('')).nullable(),
  status: z.enum(LEAD_STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  researchDate: z.string().optional(),
  dueDate: z.string().optional().nullable(),
  assignedToId: z.string().optional().nullable(),
  serviceTagIds: z.array(z.string()).min(1).optional(),
});

router.put('/:id', async (req: AuthenticatedRequest, res) => {
  const leadId = String(req.params.id);
  const existing = await prisma.lead.findUnique({ where: { id: leadId } });
  if (!existing) {
    res.status(404).json({ error: 'Lead not found.' });
    return;
  }

  const parsed = updateLeadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid update data.',
    });
    return;
  }

  const data = parsed.data;
  if (data.status === 'REVIEWED' && req.user!.role !== 'REVIEWER') {
    res.status(403).json({
      error: 'Only Reviewers can move a lead directly to Reviewed status.',
    });
    return;
  }

  const nextDomain = data.website ? normalizeDomain(data.website) : existing.normalizedDomain;

  const updated = await prisma.lead.update({
    where: { id: leadId },
    data: {
      ...(data.businessName !== undefined ? { businessName: data.businessName.trim() } : {}),
      ...(data.website !== undefined
        ? { website: data.website.trim(), normalizedDomain: nextDomain }
        : {}),
      ...(data.industry !== undefined ? { industry: data.industry.trim() } : {}),
      ...(data.location !== undefined ? { location: data.location.trim() } : {}),
      ...(data.description !== undefined ? { description: data.description.trim() } : {}),
      ...(data.publicEmail !== undefined
        ? { publicEmail: data.publicEmail?.trim() || null }
        : {}),
      ...(data.publicPhone !== undefined
        ? { publicPhone: data.publicPhone?.trim() || null }
        : {}),
      ...(data.linkedinUrl !== undefined
        ? { linkedinUrl: data.linkedinUrl?.trim() || null }
        : {}),
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(data.priority !== undefined ? { priority: data.priority } : {}),
      ...(data.researchDate ? { researchDate: new Date(data.researchDate) } : {}),
      ...(data.dueDate !== undefined
        ? { dueDate: data.dueDate ? new Date(data.dueDate) : null }
        : {}),
      ...(data.assignedToId !== undefined ? { assignedToId: data.assignedToId || null } : {}),
      ...(data.serviceTagIds
        ? {
            serviceTags: {
              deleteMany: {},
              create: data.serviceTagIds.map((serviceTagId) => ({ serviceTagId })),
            },
          }
        : {}),
      activities: {
        create: {
          userId: req.user!.id,
          action: 'UPDATED',
          details: 'Updated lead profile details',
        },
      },
    },
    include: leadInclude,
  });

  res.json({ lead: serializeLead(updated) });
});

router.patch('/:id/status', async (req: AuthenticatedRequest, res) => {
  const leadId = String(req.params.id);
  const schema = z.object({ status: z.enum(LEAD_STATUSES) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid status stage.' });
    return;
  }

  const existing = await prisma.lead.findUnique({ where: { id: leadId } });
  if (!existing) {
    res.status(404).json({ error: 'Lead not found.' });
    return;
  }

  if (parsed.data.status === 'REVIEWED' && req.user!.role !== 'REVIEWER') {
    res.status(403).json({
      error: 'Reviewer sign-off is required to mark a lead as Reviewed.',
    });
    return;
  }

  const updated = await prisma.lead.update({
    where: { id: leadId },
    data: {
      status: parsed.data.status,
      activities: {
        create: {
          userId: req.user!.id,
          action: 'STATUS_CHANGED',
          details: `Moved stage from ${existing.status} to ${parsed.data.status}`,
        },
      },
    },
    include: leadInclude,
  });

  res.json({ lead: serializeLead(updated) });
});

// Verification gate: Reviewer/Admin only
router.patch('/:id/verify', requireReviewer, async (req: AuthenticatedRequest, res) => {
  const leadId = String(req.params.id);
  const schema = z.object({
    verificationStatus: z.enum(['VERIFIED', 'NEEDS_CORRECTION', 'UNVERIFIED']),
    verifySources: z.boolean().optional(),
    markReviewed: z.boolean().optional(),
    comment: z.string().max(500).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid verification status.' });
    return;
  }

  const existing = await prisma.lead.findUnique({ where: { id: leadId } });
  if (!existing) {
    res.status(404).json({ error: 'Lead not found.' });
    return;
  }

  const { verificationStatus, verifySources, markReviewed, comment } = parsed.data;

  await prisma.$transaction(async (tx) => {
    if (verifySources && verificationStatus === 'VERIFIED') {
      await tx.leadSource.updateMany({
        where: { leadId },
        data: {
          verificationStatus: 'VERIFIED',
          verifiedById: req.user!.id,
          verifiedAt: new Date(),
        },
      });
    }

    await tx.lead.update({
      where: { id: leadId },
      data: {
        verificationStatus,
        reviewedById: req.user!.id,
        ...(markReviewed && verificationStatus === 'VERIFIED' && existing.status === 'NEW'
          ? { status: 'REVIEWED' }
          : {}),
        ...(markReviewed &&
        verificationStatus === 'VERIFIED' &&
        existing.status === 'RESEARCHING'
          ? { status: 'REVIEWED' }
          : {}),
        activities: {
          create: {
            userId: req.user!.id,
            action: verificationStatus === 'VERIFIED' ? 'VERIFIED' : 'FLAGGED',
            details: comment?.trim()
              ? `Verification set to ${verificationStatus}: ${comment.trim()}`
              : `Verification status updated to ${verificationStatus}`,
          },
        },
      },
    });
  });

  const updated = await prisma.lead.findUnique({
    where: { id: leadId },
    include: leadInclude,
  });

  res.json({ lead: serializeLead(updated) });
});

// Soft archive/restore: Reviewer/Admin only
router.patch('/:id/archive', requireReviewer, async (req: AuthenticatedRequest, res) => {
  const leadId = String(req.params.id);
  const schema = z.object({ isArchived: z.boolean() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid archive payload.' });
    return;
  }

  const updated = await prisma.lead.update({
    where: { id: leadId },
    data: {
      isArchived: parsed.data.isArchived,
      archivedAt: parsed.data.isArchived ? new Date() : null,
      archivedById: parsed.data.isArchived ? req.user!.id : null,
      activities: {
        create: {
          userId: req.user!.id,
          action: parsed.data.isArchived ? 'ARCHIVED' : 'RESTORED',
          details: parsed.data.isArchived
            ? 'Soft-archived lead record'
            : 'Restored lead from archive',
        },
      },
    },
    include: leadInclude,
  });

  res.json({ lead: serializeLead(updated) });
});

router.post('/:id/sources', async (req: AuthenticatedRequest, res) => {
  const leadId = String(req.params.id);
  const schema = z.object({
    discoveryOrigin: z.string().min(2).max(120),
    sourceUrl: z.string().min(4).max(400),
    researchDate: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Discovery origin and source URL are required.' });
    return;
  }

  const source = await prisma.leadSource.create({
    data: {
      leadId,
      discoveryOrigin: parsed.data.discoveryOrigin.trim(),
      sourceUrl: parsed.data.sourceUrl.trim(),
      researchDate: parsed.data.researchDate ? new Date(parsed.data.researchDate) : new Date(),
      verificationStatus: 'UNVERIFIED',
      addedById: req.user!.id,
    },
    include: {
      addedBy: { select: { id: true, name: true } },
      verifiedBy: { select: { id: true, name: true } },
    },
  });

  await prisma.activityLog.create({
    data: {
      leadId,
      userId: req.user!.id,
      action: 'SOURCE_ADDED',
      details: `Added source reference (${parsed.data.discoveryOrigin.trim()})`,
    },
  });

  res.status(201).json({ source });
});

router.patch(
  '/:id/sources/:sourceId/verify',
  requireReviewer,
  async (req: AuthenticatedRequest, res) => {
    const leadId = String(req.params.id);
    const sourceId = String(req.params.sourceId);
    const source = await prisma.leadSource.update({
      where: { id: sourceId },
      data: {
        verificationStatus: 'VERIFIED',
        verifiedById: req.user!.id,
        verifiedAt: new Date(),
      },
      include: {
        addedBy: { select: { id: true, name: true } },
        verifiedBy: { select: { id: true, name: true } },
      },
    });

    await prisma.activityLog.create({
      data: {
        leadId,
        userId: req.user!.id,
        action: 'SOURCE_VERIFIED',
        details: `Verified source URL (${source.discoveryOrigin})`,
      },
    });

    res.json({ source });
  }
);

router.post('/:id/notes', async (req: AuthenticatedRequest, res) => {
  const leadId = String(req.params.id);
  const schema = z.object({
    content: z.string().min(3).max(2000),
    needsVerification: z.boolean().default(false),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Note content must be at least 3 characters.' });
    return;
  }

  const note = await prisma.researchNote.create({
    data: {
      leadId,
      authorId: req.user!.id,
      content: parsed.data.content.trim(),
      needsVerification: parsed.data.needsVerification,
    },
    include: {
      author: { select: { id: true, name: true, role: true, avatarColor: true } },
      resolvedBy: { select: { id: true, name: true } },
    },
  });

  await prisma.activityLog.create({
    data: {
      leadId,
      userId: req.user!.id,
      action: 'NOTE_ADDED',
      details: parsed.data.needsVerification
        ? 'Added research rationale flagged for verification'
        : 'Added research rationale note',
    },
  });

  res.status(201).json({ note });
});

router.patch(
  '/:id/notes/:noteId/resolve',
  requireReviewer,
  async (req: AuthenticatedRequest, res) => {
    const leadId = String(req.params.id);
    const noteId = String(req.params.noteId);
    const note = await prisma.researchNote.update({
      where: { id: noteId },
      data: {
        verificationResolved: true,
        resolvedById: req.user!.id,
        resolvedAt: new Date(),
      },
      include: {
        author: { select: { id: true, name: true, role: true, avatarColor: true } },
        resolvedBy: { select: { id: true, name: true } },
      },
    });

    await prisma.activityLog.create({
      data: {
        leadId,
        userId: req.user!.id,
        action: 'NOTE_RESOLVED',
        details: 'Resolved verification flag on research note',
      },
    });

    res.json({ note });
  }
);

// Compliant batch import: preserves source attribution and enforces UNVERIFIED gate
router.post('/import', async (req: AuthenticatedRequest, res) => {
  const itemSchema = z.object({
    businessName: z.string().min(2),
    website: z.string().min(3),
    industry: z.string().min(2),
    location: z.string().min(2),
    description: z.string().min(10),
    publicEmail: z.string().email().optional().or(z.literal('')),
    publicPhone: z.string().optional().or(z.literal('')),
    discoveryOrigin: z.string().min(2),
    sourceUrl: z.string().min(4),
    serviceSlugs: z.array(z.string()).optional(),
  });

  const parsed = z.object({ records: z.array(itemSchema).min(1).max(50) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid import payload. Every record requires source attribution.',
    });
    return;
  }

  const allTags = await prisma.serviceTag.findMany();
  const tagMap = new Map(allTags.map((t) => [t.slug, t.id]));
  const fallbackTagId = allTags[0]?.id;

  const createdIds: string[] = [];
  const skippedDuplicates: Array<{ businessName: string; reason: string }> = [];

  for (const rec of parsed.data.records) {
    const duplicates = await findDuplicates({
      businessName: rec.businessName,
      website: rec.website,
    });
    if (duplicates.length > 0) {
      skippedDuplicates.push({
        businessName: rec.businessName,
        reason: duplicates[0].reason,
      });
      continue;
    }

    const tagIds = (rec.serviceSlugs || [])
      .map((slug) => tagMap.get(slug))
      .filter((id): id is string => Boolean(id));
    if (tagIds.length === 0 && fallbackTagId) {
      tagIds.push(fallbackTagId);
    }

    const created = await prisma.lead.create({
      data: {
        businessName: rec.businessName.trim(),
        website: rec.website.trim(),
        normalizedDomain: normalizeDomain(rec.website),
        industry: rec.industry.trim(),
        location: rec.location.trim(),
        description: rec.description.trim(),
        publicEmail: rec.publicEmail?.trim() || null,
        publicPhone: rec.publicPhone?.trim() || null,
        status: 'NEW',
        verificationStatus: 'UNVERIFIED',
        isImported: true,
        createdById: req.user!.id,
        assignedToId: req.user!.id,
        serviceTags: {
          create: tagIds.map((serviceTagId) => ({ serviceTagId })),
        },
        sources: {
          create: {
            discoveryOrigin: rec.discoveryOrigin.trim(),
            sourceUrl: rec.sourceUrl.trim(),
            verificationStatus: 'UNVERIFIED',
            addedById: req.user!.id,
          },
        },
        activities: {
          create: {
            userId: req.user!.id,
            action: 'IMPORTED',
            details: `Imported with source attribution (${rec.discoveryOrigin.trim()}); pending verification review`,
          },
        },
      },
    });
    createdIds.push(created.id);
  }

  res.status(201).json({
    importedCount: createdIds.length,
    skippedDuplicates,
  });
});

export default router;
