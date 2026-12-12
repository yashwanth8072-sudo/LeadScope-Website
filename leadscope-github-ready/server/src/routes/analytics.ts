import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { LEAD_STATUSES } from './leads';

const router = Router();
router.use(requireAuth);

router.get('/overview', async (_req, res) => {
  const [leads, serviceTags, activities, archivedCount] = await Promise.all([
    prisma.lead.findMany({
      where: { isArchived: false },
      include: {
        serviceTags: { include: { serviceTag: true } },
        sources: true,
        notes: true,
        assignedTo: { select: { id: true, name: true, avatarColor: true } },
      },
      orderBy: { updatedAt: 'desc' },
    }),
    prisma.serviceTag.findMany({ orderBy: { name: 'asc' } }),
    prisma.activityLog.findMany({
      take: 14,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, role: true, avatarColor: true } },
        lead: { select: { id: true, businessName: true, status: true } },
      },
    }),
    prisma.lead.count({ where: { isArchived: true } }),
  ]);

  const totalLeads = leads.length;
  const verifiedLeads = leads.filter((l) => l.verificationStatus === 'VERIFIED').length;
  const unverifiedLeads = leads.filter((l) => l.verificationStatus !== 'VERIFIED').length;
  const convertedLeads = leads.filter((l) => l.status === 'CONVERTED').length;

  const flaggedNotesCount = leads.reduce(
    (sum, l) =>
      sum + l.notes.filter((n) => n.needsVerification && !n.verificationResolved).length,
    0
  );

  // Status distribution across all 7 stages
  const statusMap = new Map<string, number>();
  for (const s of LEAD_STATUSES) statusMap.set(s, 0);
  for (const l of leads) {
    statusMap.set(l.status, (statusMap.get(l.status) || 0) + 1);
  }
  const statusDistribution = LEAD_STATUSES.map((status) => ({
    status,
    count: statusMap.get(status) || 0,
  }));

  // Funnel stages matching the template's smooth layered progression chart
  // Counts represent cumulative progression through key pipeline milestones
  const activeNonRejected = leads.filter((l) => l.status !== 'NOT_RELEVANT');
  const funnelBase = Math.max(activeNonRejected.length, 1);

  const stageOrder = ['NEW', 'RESEARCHING', 'REVIEWED', 'CONTACTED', 'CONVERTED'];
  const reachedStage = (leadStatus: string, targetIdx: number) => {
    const normalized =
      leadStatus === 'FOLLOW_UP_REQUIRED' ? 'CONTACTED' : leadStatus;
    const idx = stageOrder.indexOf(normalized);
    return idx >= targetIdx;
  };

  const funnel = [
    {
      stage: 'Researched',
      key: 'RESEARCHING',
      count: activeNonRejected.filter((l) => reachedStage(l.status, 1)).length,
    },
    {
      stage: 'Reviewed',
      key: 'REVIEWED',
      count: activeNonRejected.filter((l) => reachedStage(l.status, 2)).length,
    },
    {
      stage: 'Contacted',
      key: 'CONTACTED',
      count: activeNonRejected.filter((l) => reachedStage(l.status, 3)).length,
    },
    {
      stage: 'Converted',
      key: 'CONVERTED',
      count: activeNonRejected.filter((l) => reachedStage(l.status, 4)).length,
    },
  ].map((item) => ({
    ...item,
    percentage: Math.round((item.count / funnelBase) * 100),
  }));

  // Leads by service category
  const categoryMap = new Map<string, { id: string; name: string; slug: string; color: string; count: number }>();
  for (const tag of serviceTags) {
    categoryMap.set(tag.id, { ...tag, count: 0 });
  }
  for (const l of leads) {
    for (const st of l.serviceTags) {
      const entry = categoryMap.get(st.serviceTagId);
      if (entry) entry.count += 1;
    }
  }
  const leadsByCategory = Array.from(categoryMap.values());

  // Leads by industry
  const industryCounts = new Map<string, number>();
  for (const l of leads) {
    industryCounts.set(l.industry, (industryCounts.get(l.industry) || 0) + 1);
  }
  const leadsByIndustry = Array.from(industryCounts.entries())
    .map(([industry, count]) => ({ industry, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  // Priority tasks: leads needing verification, follow-up, or flagged notes
  const priorityTasks = leads
    .filter(
      (l) =>
        l.verificationStatus !== 'VERIFIED' ||
        l.status === 'FOLLOW_UP_REQUIRED' ||
        l.notes.some((n) => n.needsVerification && !n.verificationResolved)
    )
    .slice(0, 6)
    .map((l) => {
      const unresolvedFlags = l.notes.filter(
        (n) => n.needsVerification && !n.verificationResolved
      ).length;
      const taskLabel =
        l.status === 'FOLLOW_UP_REQUIRED'
          ? `Follow up: ${l.businessName}`
          : unresolvedFlags > 0
          ? `Resolve flags: ${l.businessName}`
          : `Verify lead: ${l.businessName}`;

      let progress = 35;
      if (l.sources.length > 0) progress += 25;
      if (l.notes.length > 0) progress += 20;
      if (l.verificationStatus === 'VERIFIED') progress += 20;

      return {
        id: l.id,
        businessName: l.businessName,
        taskLabel,
        status: l.status,
        verificationStatus: l.verificationStatus,
        dueDate: l.dueDate || l.researchDate,
        progress: Math.min(100, progress),
        priority: l.priority,
      };
    });

  // Research activity by date (last 10 distinct research dates)
  const dayMap = new Map<string, number>();
  for (const l of leads) {
    const day = l.researchDate.toISOString().slice(0, 10);
    dayMap.set(day, (dayMap.get(day) || 0) + 1);
  }
  const researchTimeline = Array.from(dayMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-10)
    .map(([date, leadsResearched]) => ({ date, leadsResearched }));

  res.json({
    summary: {
      totalLeads,
      verifiedLeads,
      unverifiedLeads,
      convertedLeads,
      archivedCount,
      flaggedNotesCount,
      priorityCount: priorityTasks.length,
    },
    funnel,
    statusDistribution,
    leadsByCategory,
    leadsByIndustry,
    priorityTasks,
    researchTimeline,
    recentActivity: activities,
  });
});

function escapeCsv(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

router.get('/export/csv', async (req, res) => {
  const idsParam = req.query.ids ? String(req.query.ids) : '';
  const ids = idsParam
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const status = req.query.status ? String(req.query.status) : undefined;
  const includeArchived = req.query.includeArchived === 'true';

  const where: any = {};
  if (ids.length > 0) {
    where.id = { in: ids };
  } else {
    if (!includeArchived) where.isArchived = false;
    if (status && status !== 'ALL') where.status = status;
  }

  const leads = await prisma.lead.findMany({
    where,
    include: {
      serviceTags: { include: { serviceTag: true } },
      sources: { orderBy: { researchDate: 'desc' } },
      notes: true,
      createdBy: { select: { name: true } },
    },
    orderBy: { updatedAt: 'desc' },
  });

  const headers = [
    'ID',
    'Business Name',
    'Website',
    'Industry',
    'Location',
    'Status',
    'Verification Status',
    'Priority',
    'Service Needs',
    'Public Email',
    'Public Phone',
    'Primary Discovery Origin',
    'Primary Source URL',
    'Research Date',
    'Researcher',
    'Flagged Notes',
    'Archived',
  ];

  const rows = leads.map((l) => {
    const primarySource = l.sources[0];
    const flagged = l.notes.filter((n) => n.needsVerification && !n.verificationResolved).length;
    return [
      l.id,
      l.businessName,
      l.website,
      l.industry,
      l.location,
      l.status,
      l.verificationStatus,
      l.priority,
      l.serviceTags.map((st) => st.serviceTag.name).join('; '),
      l.publicEmail || '',
      l.publicPhone || '',
      primarySource?.discoveryOrigin || '',
      primarySource?.sourceUrl || '',
      l.researchDate.toISOString().slice(0, 10),
      l.createdBy.name,
      flagged,
      l.isArchived ? 'Yes' : 'No',
    ]
      .map(escapeCsv)
      .join(',');
  });

  const csvContent = [headers.map(escapeCsv).join(','), ...rows].join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="leadscope-export.csv"');
  res.send(csvContent);
});

export default router;
