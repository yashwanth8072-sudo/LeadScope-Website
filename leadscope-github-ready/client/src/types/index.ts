export type UserRole = 'RESEARCHER' | 'REVIEWER';

export type LeadStatus =
  | 'NEW'
  | 'RESEARCHING'
  | 'REVIEWED'
  | 'CONTACTED'
  | 'FOLLOW_UP_REQUIRED'
  | 'CONVERTED'
  | 'NOT_RELEVANT';

export type VerificationStatus = 'UNVERIFIED' | 'VERIFIED' | 'NEEDS_CORRECTION';

export type PriorityLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  title: string;
  avatarColor: string;
  createdAt?: string;
  _count?: {
    createdLeads: number;
    assignedLeads: number;
    reviewedLeads: number;
  };
}

export interface ServiceTag {
  id: string;
  slug: string;
  name: string;
  color: string;
}

export interface LeadSource {
  id: string;
  leadId: string;
  discoveryOrigin: string;
  sourceUrl: string;
  researchDate: string;
  verificationStatus: 'UNVERIFIED' | 'VERIFIED';
  verifiedById?: string | null;
  verifiedBy?: { id: string; name: string } | null;
  verifiedAt?: string | null;
  addedBy?: { id: string; name: string };
  createdAt: string;
}

export interface ResearchNote {
  id: string;
  leadId: string;
  content: string;
  needsVerification: boolean;
  verificationResolved: boolean;
  author: { id: string; name: string; role: string; avatarColor: string };
  resolvedBy?: { id: string; name: string } | null;
  resolvedAt?: string | null;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  leadId?: string | null;
  action: string;
  details: string;
  createdAt: string;
  user: { id: string; name: string; role: string; avatarColor: string };
  lead?: { id: string; businessName: string; status: string } | null;
}

export interface Lead {
  id: string;
  businessName: string;
  website: string;
  normalizedDomain: string;
  industry: string;
  location: string;
  description: string;
  publicEmail?: string | null;
  publicPhone?: string | null;
  linkedinUrl?: string | null;
  status: LeadStatus;
  verificationStatus: VerificationStatus;
  priority: PriorityLevel;
  researchDate: string;
  dueDate?: string | null;
  isImported: boolean;
  isArchived: boolean;
  archivedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: { id: string; name: string; role: string; title: string; avatarColor: string };
  assignedTo?: { id: string; name: string; role: string; title: string; avatarColor: string } | null;
  reviewedBy?: { id: string; name: string; role: string; title: string; avatarColor: string } | null;
  serviceTags: ServiceTag[];
  sources: LeadSource[];
  notes: ResearchNote[];
  activities?: ActivityLog[];
  flaggedNotesCount: number;
  completeness: number;
}

export interface DuplicateMatch {
  id: string;
  businessName: string;
  website: string;
  status: LeadStatus;
  verificationStatus: VerificationStatus;
  isArchived: boolean;
  industry: string;
  matchType: 'EXACT_DOMAIN' | 'SIMILAR_NAME' | 'BOTH';
  similarityScore: number;
  reason: string;
}

export interface AnalyticsOverview {
  summary: {
    totalLeads: number;
    verifiedLeads: number;
    unverifiedLeads: number;
    convertedLeads: number;
    archivedCount: number;
    flaggedNotesCount: number;
    priorityCount: number;
  };
  funnel: Array<{
    stage: string;
    key: string;
    count: number;
    percentage: number;
  }>;
  statusDistribution: Array<{
    status: LeadStatus;
    count: number;
  }>;
  leadsByCategory: Array<{
    id: string;
    name: string;
    slug: string;
    color: string;
    count: number;
  }>;
  leadsByIndustry: Array<{
    industry: string;
    count: number;
  }>;
  priorityTasks: Array<{
    id: string;
    businessName: string;
    taskLabel: string;
    status: LeadStatus;
    verificationStatus: VerificationStatus;
    dueDate: string;
    progress: number;
    priority: PriorityLevel;
  }>;
  researchTimeline: Array<{
    date: string;
    leadsResearched: number;
  }>;
  recentActivity: ActivityLog[];
}

export const STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: 'New',
  RESEARCHING: 'Researching',
  REVIEWED: 'Reviewed',
  CONTACTED: 'Contacted',
  FOLLOW_UP_REQUIRED: 'Follow-up Required',
  CONVERTED: 'Converted',
  NOT_RELEVANT: 'Not Relevant',
};

export const STATUS_COLORS: Record<LeadStatus, string> = {
  NEW: 'bg-slate-100 text-slate-700 border-slate-200',
  RESEARCHING: 'bg-sky-50 text-sky-700 border-sky-200',
  REVIEWED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  CONTACTED: 'bg-blue-50 text-blue-700 border-blue-200',
  FOLLOW_UP_REQUIRED: 'bg-amber-50 text-amber-700 border-amber-200',
  CONVERTED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  NOT_RELEVANT: 'bg-zinc-100 text-zinc-500 border-zinc-200',
};

export const VERIFICATION_LABELS: Record<VerificationStatus, string> = {
  UNVERIFIED: 'Unverified',
  VERIFIED: 'Verified',
  NEEDS_CORRECTION: 'Needs Correction',
};
