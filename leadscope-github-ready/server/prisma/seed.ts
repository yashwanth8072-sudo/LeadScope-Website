import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma';
import { normalizeDomain } from '../src/lib/domain';

async function main() {
  console.log('Seeding LeadScope database...');

  // Clean existing records in order
  await prisma.activityLog.deleteMany();
  await prisma.researchNote.deleteMany();
  await prisma.leadSource.deleteMany();
  await prisma.leadServiceTag.deleteMany();
  await prisma.lead.deleteMany();
  await prisma.serviceTag.deleteMany();
  await prisma.user.deleteMany();

  const reviewerPass = await bcrypt.hash('reviewer123', 10);
  const researcherPass = await bcrypt.hash('researcher123', 10);

  const [diane, miriam, harris, sandra] = await Promise.all([
    prisma.user.create({
      data: {
        name: 'Diane Cruz',
        email: 'diane.cruz@basixera.tech',
        passwordHash: reviewerPass,
        role: 'REVIEWER',
        title: 'Lead Reviewer & Ops Admin',
        avatarColor: '#181614',
      },
    }),
    prisma.user.create({
      data: {
        name: 'Miriam Slater',
        email: 'miriam.slater@basixera.tech',
        passwordHash: reviewerPass,
        role: 'REVIEWER',
        title: 'Sales & QA Manager',
        avatarColor: '#2563EB',
      },
    }),
    prisma.user.create({
      data: {
        name: 'Harris Whitaker',
        email: 'harris.whitaker@basixera.tech',
        passwordHash: researcherPass,
        role: 'RESEARCHER',
        title: 'B2B Market Researcher',
        avatarColor: '#0EA5E9',
      },
    }),
    prisma.user.create({
      data: {
        name: 'Sandra Perry',
        email: 'sandra.perry@basixera.tech',
        passwordHash: researcherPass,
        role: 'RESEARCHER',
        title: 'AI & UX Prospect Analyst',
        avatarColor: '#4F46E5',
      },
    }),
  ]);

  const tags = await Promise.all([
    prisma.serviceTag.create({
      data: { slug: 'website-development', name: 'Website Development', color: '#2563EB' },
    }),
    prisma.serviceTag.create({
      data: { slug: 'ui-ux-design', name: 'UI/UX Design', color: '#0EA5E9' },
    }),
    prisma.serviceTag.create({
      data: { slug: 'software-development', name: 'Software Development', color: '#4F46E5' },
    }),
    prisma.serviceTag.create({
      data: { slug: 'ai-solutions', name: 'AI Solutions', color: '#0D9488' },
    }),
  ]);

  const tagBySlug = new Map(tags.map((t) => [t.slug, t.id]));

  const daysAgo = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d;
  };
  const daysAhead = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d;
  };

  const sampleLeads = [
    {
      businessName: 'MetricWave Analytics (Sample)',
      website: 'https://www.metricwave-sample.io',
      industry: 'B2B SaaS',
      location: 'Austin, TX',
      description:
        'An analytics platform for KPI tracking, operational reporting, and visualizing executive business metrics across distributed teams.',
      publicEmail: 'partnerships@metricwave-sample.io',
      publicPhone: '+1-512-555-0148',
      linkedinUrl: 'https://www.linkedin.com/company/metricwave-sample',
      status: 'REVIEWED',
      verificationStatus: 'VERIFIED',
      priority: 'HIGH',
      researchDate: daysAgo(2),
      dueDate: daysAhead(2),
      createdById: sandra.id,
      assignedToId: sandra.id,
      reviewedById: diane.id,
      tags: ['ui-ux-design', 'ai-solutions'],
      source: {
        discoveryOrigin: 'Company Website',
        sourceUrl: 'https://www.metricwave-sample.io/platform',
        verified: true,
      },
      notes: [
        {
          authorId: sandra.id,
          content:
            'Legacy dashboard screens show dense tables without progressive disclosure; strong fit for BASIXERA UI/UX overhaul and AI anomaly summaries.',
          needsVerification: false,
        },
        {
          authorId: diane.id,
          content:
            'Verified public product pages and leadership announcements; approved for outbound solution brief.',
          needsVerification: false,
        },
      ],
    },
    {
      businessName: 'SkillPath Learning (Sample)',
      website: 'https://skillpath-sample.org',
      industry: 'EdTech',
      location: 'Bengaluru, India',
      description:
        'A platform for managing corporate learning programs, cohort assessments, and student engagement workflows.',
      publicEmail: 'hello@skillpath-sample.org',
      publicPhone: '+91-80-5550-2210',
      linkedinUrl: 'https://www.linkedin.com/company/skillpath-sample',
      status: 'CONTACTED',
      verificationStatus: 'VERIFIED',
      priority: 'HIGH',
      researchDate: daysAgo(5),
      dueDate: daysAhead(1),
      createdById: harris.id,
      assignedToId: miriam.id,
      reviewedById: miriam.id,
      tags: ['website-development', 'software-development', 'ai-solutions'],
      source: {
        discoveryOrigin: 'LinkedIn Company Page',
        sourceUrl: 'https://www.linkedin.com/company/skillpath-sample/about',
        verified: true,
      },
      notes: [
        {
          authorId: harris.id,
          content:
            'Public careers page indicates expansion into automated quiz grading and learner recommendations.',
          needsVerification: false,
        },
      ],
    },
    {
      businessName: 'CoreLink Integrations (Sample)',
      website: 'https://www.corelink-sample.com',
      industry: 'Enterprise Software',
      location: 'Chicago, IL',
      description:
        'A B2B solution for internal ERP system integration, inventory data synchronization, and process control.',
      publicEmail: 'info@corelink-sample.com',
      publicPhone: '+1-312-555-0192',
      linkedinUrl: '',
      status: 'RESEARCHING',
      verificationStatus: 'UNVERIFIED',
      priority: 'HIGH',
      researchDate: daysAgo(1),
      dueDate: daysAhead(3),
      createdById: harris.id,
      assignedToId: harris.id,
      reviewedById: null,
      tags: ['website-development', 'ui-ux-design'],
      source: {
        discoveryOrigin: 'Search Engine',
        sourceUrl: 'https://www.corelink-sample.com/solutions',
        verified: false,
      },
      notes: [
        {
          authorId: harris.id,
          content:
            'Marketing site is non-responsive on mobile viewports and lacks interactive architecture diagrams. Confirm whether regional office email is monitored.',
          needsVerification: true,
        },
      ],
    },
    {
      businessName: 'CargoSync Logistics (Sample)',
      website: 'https://cargosync-sample.co',
      industry: 'Supply Chain & Logistics',
      location: 'Rotterdam, Netherlands',
      description:
        'A logistics platform for coordinating freight shipments, warehouse slots, and customs documentation.',
      publicEmail: 'contact@cargosync-sample.co',
      publicPhone: '+31-10-555-0184',
      linkedinUrl: 'https://www.linkedin.com/company/cargosync-sample',
      status: 'CONVERTED',
      verificationStatus: 'VERIFIED',
      priority: 'HIGH',
      researchDate: daysAgo(12),
      dueDate: null,
      createdById: sandra.id,
      assignedToId: diane.id,
      reviewedById: diane.id,
      tags: ['software-development', 'ai-solutions'],
      source: {
        discoveryOrigin: 'Business Directory',
        sourceUrl: 'https://directory.logistics-sample.eu/cargosync',
        verified: true,
      },
      notes: [
        {
          authorId: sandra.id,
          content:
            'Signed pilot discovery engagement for AI bill-of-lading document extraction.',
          needsVerification: false,
        },
      ],
    },
    {
      businessName: 'LedgerFlow Systems (Sample)',
      website: 'https://ledgerflow-sample.io',
      industry: 'FinTech',
      location: 'London, UK',
      description:
        'A service for multi-entity transaction tracking, automated data reconciliation, and financial close control.',
      publicEmail: 'enquiries@ledgerflow-sample.io',
      publicPhone: '+44-20-7946-0821',
      linkedinUrl: '',
      status: 'CONTACTED',
      verificationStatus: 'VERIFIED',
      priority: 'MEDIUM',
      researchDate: daysAgo(6),
      dueDate: daysAhead(4),
      createdById: sandra.id,
      assignedToId: miriam.id,
      reviewedById: miriam.id,
      tags: ['ui-ux-design', 'software-development'],
      source: {
        discoveryOrigin: 'Company Website',
        sourceUrl: 'https://ledgerflow-sample.io/about',
        verified: true,
      },
      notes: [
        {
          authorId: sandra.id,
          content:
            'Published product roadmap mentions redesigning client onboarding portal in Q1.',
          needsVerification: false,
        },
      ],
    },
    {
      businessName: 'CarePulse HealthTech (Sample)',
      website: 'https://www.carepulse-sample.health',
      industry: 'Healthcare Tech',
      location: 'Toronto, Canada',
      description:
        'A clinical SaaS tool for outpatient monitoring, appointment triage, and clinic workflow coordination.',
      publicEmail: 'team@carepulse-sample.health',
      publicPhone: '+1-416-555-0133',
      linkedinUrl: 'https://www.linkedin.com/company/carepulse-sample',
      status: 'FOLLOW_UP_REQUIRED',
      verificationStatus: 'VERIFIED',
      priority: 'HIGH',
      researchDate: daysAgo(4),
      dueDate: daysAhead(1),
      createdById: harris.id,
      assignedToId: sandra.id,
      reviewedById: diane.id,
      tags: ['ui-ux-design', 'ai-solutions'],
      source: {
        discoveryOrigin: 'Company Press Release',
        sourceUrl: 'https://www.carepulse-sample.health/news/series-a',
        verified: true,
      },
      notes: [
        {
          authorId: harris.id,
          content:
            'Initial outreach acknowledged by Operations Lead; follow up with healthcare UX case study and AI intake triage demo.',
          needsVerification: false,
        },
      ],
    },
    {
      businessName: 'CloudBridge Automation (Sample)',
      website: 'https://cloudbridge-sample.dev',
      industry: 'Cloud Infrastructure',
      location: 'Seattle, WA',
      description:
        'A cloud automation platform for encrypted B2B data exchange and secure partner team collaboration.',
      publicEmail: 'hello@cloudbridge-sample.dev',
      publicPhone: '',
      linkedinUrl: 'https://www.linkedin.com/company/cloudbridge-sample',
      status: 'REVIEWED',
      verificationStatus: 'VERIFIED',
      priority: 'MEDIUM',
      researchDate: daysAgo(3),
      dueDate: daysAhead(5),
      createdById: sandra.id,
      assignedToId: miriam.id,
      reviewedById: diane.id,
      tags: ['website-development', 'software-development'],
      source: {
        discoveryOrigin: 'GitHub Organization & Website',
        sourceUrl: 'https://cloudbridge-sample.dev/docs',
        verified: true,
      },
      notes: [
        {
          authorId: sandra.id,
          content:
            'Developer documentation and marketing homepage use mismatched design patterns; strong website + docs portal modernization opportunity.',
          needsVerification: false,
        },
      ],
    },
    {
      businessName: 'BuyLoop Commerce (Sample)',
      website: 'https://buyloop-sample.com',
      industry: 'E-Commerce Tech',
      location: 'Pune, India',
      description:
        'A B2B wholesale tool for automating recurring purchase orders, catalog pricing, and distributor fulfillment.',
      publicEmail: 'sales@buyloop-sample.com',
      publicPhone: '+91-20-5550-7712',
      linkedinUrl: '',
      status: 'NEW',
      verificationStatus: 'UNVERIFIED',
      priority: 'MEDIUM',
      researchDate: daysAgo(0),
      dueDate: daysAhead(2),
      createdById: harris.id,
      assignedToId: harris.id,
      reviewedById: null,
      tags: ['website-development', 'ai-solutions'],
      source: {
        discoveryOrigin: 'Industry Conference Directory',
        sourceUrl: 'https://retailtech-sample.in/exhibitors/buyloop',
        verified: false,
      },
      notes: [
        {
          authorId: harris.id,
          content:
            'Listed as growing wholesale SaaS vendor; verify official company domain and public support email before review sign-off.',
          needsVerification: true,
        },
      ],
    },
    {
      businessName: 'Verdant Grid Energy (Sample)',
      website: 'https://verdantgrid-sample.energy',
      industry: 'CleanTech',
      location: 'Austin, TX',
      description:
        'Commercial microgrid telemetry and utility demand forecasting software for industrial campuses.',
      publicEmail: 'info@verdantgrid-sample.energy',
      publicPhone: '+1-512-555-0176',
      linkedinUrl: 'https://www.linkedin.com/company/verdantgrid-sample',
      status: 'RESEARCHING',
      verificationStatus: 'UNVERIFIED',
      priority: 'MEDIUM',
      researchDate: daysAgo(1),
      dueDate: daysAhead(4),
      createdById: sandra.id,
      assignedToId: sandra.id,
      reviewedById: null,
      tags: ['software-development', 'ui-ux-design', 'ai-solutions'],
      source: {
        discoveryOrigin: 'Search Engine',
        sourceUrl: 'https://verdantgrid-sample.energy/platform',
        verified: false,
      },
      notes: [
        {
          authorId: sandra.id,
          content:
            'Public case studies highlight manual CSV exports for facility managers; potential custom portal + forecasting UI project.',
          needsVerification: false,
        },
      ],
    },
    {
      businessName: 'NovaPrint Packaging (Sample)',
      website: 'https://novaprint-sample.biz',
      industry: 'Manufacturing',
      location: 'Mumbai, India',
      description:
        'Custom sustainable packaging manufacturer serving FMCG and D2C retail brands with regional print facilities.',
      publicEmail: 'contact@novaprint-sample.biz',
      publicPhone: '+91-22-5550-9901',
      linkedinUrl: '',
      status: 'NEW',
      verificationStatus: 'UNVERIFIED',
      priority: 'LOW',
      researchDate: daysAgo(2),
      dueDate: daysAhead(6),
      createdById: harris.id,
      assignedToId: harris.id,
      reviewedById: null,
      tags: ['website-development'],
      source: {
        discoveryOrigin: 'Business Directory',
        sourceUrl: 'https://b2b-manufacturers-sample.in/novaprint',
        verified: false,
      },
      notes: [
        {
          authorId: harris.id,
          content:
            'Static brochure site lacks quote request calculator and SSL certificate check needs confirmation.',
          needsVerification: true,
        },
      ],
    },
    {
      businessName: 'CivicDesk LegalOps (Sample)',
      website: 'https://civicdesk-sample.co',
      industry: 'LegalTech',
      location: 'New York, NY',
      description:
        'Contract lifecycle and compliance clause tracking workspace for mid-market corporate legal teams.',
      publicEmail: 'hello@civicdesk-sample.co',
      publicPhone: '+1-212-555-0119',
      linkedinUrl: 'https://www.linkedin.com/company/civicdesk-sample',
      status: 'CONVERTED',
      verificationStatus: 'VERIFIED',
      priority: 'HIGH',
      researchDate: daysAgo(15),
      dueDate: null,
      createdById: sandra.id,
      assignedToId: miriam.id,
      reviewedById: miriam.id,
      tags: ['ai-solutions', 'software-development'],
      source: {
        discoveryOrigin: 'Company Website',
        sourceUrl: 'https://civicdesk-sample.co/features',
        verified: true,
      },
      notes: [
        {
          authorId: sandra.id,
          content:
            'Engaged BASIXERA TECH for AI clause-comparison workflow prototype.',
          needsVerification: false,
        },
      ],
    },
    {
      businessName: 'Apex Local Bakery (Sample)',
      website: 'https://apexbakery-sample.local',
      industry: 'Food & Hospitality',
      location: 'Chicago, IL',
      description:
        'Single-location neighborhood artisan bakery primarily serving walk-in retail customers.',
      publicEmail: 'orders@apexbakery-sample.local',
      publicPhone: '',
      linkedinUrl: '',
      status: 'NOT_RELEVANT',
      verificationStatus: 'VERIFIED',
      priority: 'LOW',
      researchDate: daysAgo(9),
      dueDate: null,
      createdById: harris.id,
      assignedToId: harris.id,
      reviewedById: diane.id,
      tags: ['website-development'],
      source: {
        discoveryOrigin: 'Local Business Listing',
        sourceUrl: 'https://local-listings-sample.com/apex-bakery',
        verified: true,
      },
      notes: [
        {
          authorId: diane.id,
          content:
            'Reviewed and marked Not Relevant — hyper-local retail operation outside BASIXERA TECH B2B target profile.',
          needsVerification: false,
        },
      ],
    },
  ];

  for (const item of sampleLeads) {
    const tagIds = item.tags
      .map((slug) => tagBySlug.get(slug))
      .filter((id): id is string => Boolean(id));

    await prisma.lead.create({
      data: {
        businessName: item.businessName,
        website: item.website,
        normalizedDomain: normalizeDomain(item.website),
        industry: item.industry,
        location: item.location,
        description: item.description,
        publicEmail: item.publicEmail || null,
        publicPhone: item.publicPhone || null,
        linkedinUrl: item.linkedinUrl || null,
        status: item.status,
        verificationStatus: item.verificationStatus,
        priority: item.priority,
        researchDate: item.researchDate,
        dueDate: item.dueDate,
        createdById: item.createdById,
        assignedToId: item.assignedToId,
        reviewedById: item.reviewedById,
        serviceTags: {
          create: tagIds.map((serviceTagId) => ({ serviceTagId })),
        },
        sources: {
          create: {
            discoveryOrigin: item.source.discoveryOrigin,
            sourceUrl: item.source.sourceUrl,
            researchDate: item.researchDate,
            verificationStatus: item.source.verified ? 'VERIFIED' : 'UNVERIFIED',
            verifiedById: item.source.verified ? diane.id : null,
            verifiedAt: item.source.verified ? item.researchDate : null,
            addedById: item.createdById,
          },
        },
        notes: {
          create: item.notes.map((n) => ({
            authorId: n.authorId,
            content: n.content,
            needsVerification: n.needsVerification,
          })),
        },
        activities: {
          create: [
            {
              userId: item.createdById,
              action: 'CREATED',
              details: `Added sample lead from ${item.source.discoveryOrigin}`,
              createdAt: item.researchDate,
            },
            ...(item.verificationStatus === 'VERIFIED'
              ? [
                  {
                    userId: item.reviewedById || diane.id,
                    action: 'VERIFIED',
                    details: `Verified source attribution and moved to ${item.status}`,
                    createdAt: item.researchDate,
                  },
                ]
              : []),
          ],
        },
      },
    });
  }

  console.log(`Seeded ${sampleLeads.length} sample leads and 4 team accounts.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
