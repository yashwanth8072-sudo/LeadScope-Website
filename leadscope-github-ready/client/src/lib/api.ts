import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  AnalyticsOverview,
  DuplicateMatch,
  Lead,
  LeadSource,
  LeadStatus,
  ResearchNote,
  ServiceTag,
  User,
  UserRole,
  VerificationStatus,
} from '../types';
import { STATUS_LABELS, VERIFICATION_LABELS } from '../types';

const TOKEN_KEY = 'leadscope_jwt';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  data?: any;
  constructor(message: string, status: number, data?: any) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let body: any = {};
    try {
      body = await res.json();
    } catch {
      body = { error: res.statusText };
    }
    throw new ApiError(body.error || 'Request failed', res.status, body);
  }

  return res.json();
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    request<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (payload: { name: string; email: string; password: string; title?: string }) =>
    request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => request<{ user: User }>('/auth/me'),

  getUsers: () => request<{ users: User[] }>('/auth/users'),

  updateUserRole: (id: string, role: UserRole) =>
    request<{ user: User }>(`/auth/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  // Leads
  getMeta: () =>
    request<{
      serviceTags: ServiceTag[];
      users: User[];
      industries: string[];
      locations: string[];
      statuses: LeadStatus[];
    }>('/leads/meta'),

  getLeads: (params: Record<string, string | boolean | undefined> = {}) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== '' && val !== 'ALL') {
        search.set(key, String(val));
      }
    });
    const qs = search.toString();
    return request<{ leads: Lead[] }>(`/leads${qs ? `?${qs}` : ''}`);
  },

  getLead: (id: string) =>
    request<{ lead: Lead; potentialDuplicates: DuplicateMatch[] }>(`/leads/${id}`),

  checkDuplicates: (params: {
    businessName?: string;
    website?: string;
    excludeId?: string;
  }) => {
    const search = new URLSearchParams();
    if (params.businessName) search.set('businessName', params.businessName);
    if (params.website) search.set('website', params.website);
    if (params.excludeId) search.set('excludeId', params.excludeId);
    return request<{ matches: DuplicateMatch[] }>(`/leads/duplicates?${search.toString()}`);
  },

  createLead: (payload: Record<string, unknown>) =>
    request<{ lead: Lead }>('/leads', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateLead: (id: string, payload: Record<string, unknown>) =>
    request<{ lead: Lead }>(`/leads/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  updateLeadStatus: (id: string, status: LeadStatus) =>
    request<{ lead: Lead }>(`/leads/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  verifyLead: (
    id: string,
    payload: {
      verificationStatus: VerificationStatus;
      verifySources?: boolean;
      markReviewed?: boolean;
      comment?: string;
    }
  ) =>
    request<{ lead: Lead }>(`/leads/${id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  archiveLead: (id: string, isArchived: boolean) =>
    request<{ lead: Lead }>(`/leads/${id}/archive`, {
      method: 'PATCH',
      body: JSON.stringify({ isArchived }),
    }),

  addSource: (
    leadId: string,
    payload: { discoveryOrigin: string; sourceUrl: string; researchDate?: string }
  ) =>
    request<{ source: LeadSource }>(`/leads/${leadId}/sources`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  verifySource: (leadId: string, sourceId: string) =>
    request<{ source: LeadSource }>(`/leads/${leadId}/sources/${sourceId}/verify`, {
      method: 'PATCH',
    }),

  addNote: (leadId: string, payload: { content: string; needsVerification: boolean }) =>
    request<{ note: ResearchNote }>(`/leads/${leadId}/notes`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  resolveNote: (leadId: string, noteId: string) =>
    request<{ note: ResearchNote }>(`/leads/${leadId}/notes/${noteId}/resolve`, {
      method: 'PATCH',
    }),

  importLeads: (records: Array<Record<string, unknown>>) =>
    request<{
      importedCount: number;
      skippedDuplicates: Array<{ businessName: string; reason: string }>;
    }>('/leads/import', {
      method: 'POST',
      body: JSON.stringify({ records }),
    }),

  // Analytics & Export
  getAnalyticsOverview: () => request<AnalyticsOverview>('/analytics/overview'),

  downloadCsvExport: async (params: { ids?: string[]; status?: string; includeArchived?: boolean }) => {
    const token = getToken();
    const search = new URLSearchParams();
    if (params.ids && params.ids.length > 0) search.set('ids', params.ids.join(','));
    if (params.status && params.status !== 'ALL') search.set('status', params.status);
    if (params.includeArchived) search.set('includeArchived', 'true');

    const res = await fetch(`/api/analytics/export/csv?${search.toString()}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      throw new Error('CSV export failed');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `basixera-leadscope-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};

export function exportLeadsToPdf(leads: Lead[], reportTitle = 'LeadScope Intelligence Report') {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });

  // Header band matching dark charcoal + blue accent aesthetic
  doc.setFillColor(20, 18, 16);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 68, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text('LeadScope', 36, 32);

  doc.setFontSize(10);
  doc.setTextColor(147, 197, 253);
  doc.text('BASIXERA TECH — Business Lead Discovery & Enquiry Intelligence', 36, 50);

  doc.setTextColor(226, 232, 240);
  doc.setFontSize(9);
  doc.text(
    `${reportTitle} | Generated: ${new Date().toLocaleDateString()} | Records: ${leads.length}`,
    doc.internal.pageSize.getWidth() - 36,
    42,
    { align: 'right' }
  );

  const rows = leads.map((lead) => [
    lead.businessName,
    lead.industry,
    lead.location,
    STATUS_LABELS[lead.status] || lead.status,
    VERIFICATION_LABELS[lead.verificationStatus] || lead.verificationStatus,
    lead.serviceTags.map((t) => t.name).join(', '),
    lead.sources[0]?.discoveryOrigin
      ? `${lead.sources[0].discoveryOrigin}\n${lead.sources[0].sourceUrl}`
      : lead.website,
    new Date(lead.researchDate).toLocaleDateString(),
  ]);

  autoTable(doc, {
    startY: 84,
    head: [
      [
        'Business Name',
        'Industry',
        'Location',
        'Pipeline Stage',
        'Verification',
        'Service Needs',
        'Source Attribution',
        'Researched',
      ],
    ],
    body: rows,
    styles: {
      fontSize: 8,
      cellPadding: 6,
      overflow: 'linebreak',
      textColor: [24, 22, 20],
    },
    headStyles: {
      fillColor: [37, 99, 235],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 115, fontStyle: 'bold' },
      5: { cellWidth: 110 },
      6: { cellWidth: 155 },
    },
  });

  doc.save(`basixera-leadscope-${new Date().toISOString().slice(0, 10)}.pdf`);
}
