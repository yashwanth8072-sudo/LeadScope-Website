import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  Flag,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import AppShell, { UserAvatar } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { STATUS_COLORS, STATUS_LABELS, type Lead } from '../types';

export default function ReviewQueuePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isReviewer = user?.role === 'REVIEWER';

  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const loadQueue = async () => {
    setLoading(true);
    try {
      const res = await api.getLeads({ includeArchived: false });
      const pending = res.leads.filter(
        (l) => l.verificationStatus !== 'VERIFIED' || l.flaggedNotesCount > 0
      );
      setLeads(pending);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQueue();
  }, []);

  const quickVerify = async (leadId: string, businessName: string) => {
    await api.verifyLead(leadId, {
      verificationStatus: 'VERIFIED',
      verifySources: true,
      markReviewed: true,
      comment: 'Approved via Review Queue',
    });
    setMessage(`Verified ${businessName} and its source attribution.`);
    loadQueue();
  };

  return (
    <AppShell pendingReviewCount={leads.length}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#181614]">
              Verification &amp; Review Queue
            </h1>
            <p className="text-xs text-slate-500">
              All unverified leads, imported records, and flagged research notes awaiting Reviewer sign-off.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              isReviewer
                ? 'bg-[#181614] text-white'
                : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>
              {isReviewer
                ? 'Reviewer Mode Active (Can Verify & Resolve)'
                : 'Researcher View (Read-Only Queue)'}
            </span>
          </span>
        </div>

        {message && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">
            {message}
          </div>
        )}

        <div className="space-y-3">
          {leads.map((lead) => (
            <div
              key={lead.id}
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex flex-wrap items-center justify-between gap-4"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/leads/${lead.id}`)}
                    className="font-display text-base font-bold text-[#181614] hover:text-[#2563EB]"
                  >
                    {lead.businessName}
                  </button>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                      STATUS_COLORS[lead.status]
                    }`}
                  >
                    {STATUS_LABELS[lead.status]}
                  </span>
                  {lead.verificationStatus !== 'VERIFIED' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                      <ShieldAlert className="h-3 w-3" />
                      Unverified Lead
                    </span>
                  )}
                  {lead.flaggedNotesCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                      <Flag className="h-3 w-3" />
                      {lead.flaggedNotesCount} Flagged Note(s)
                    </span>
                  )}
                  {lead.isImported && (
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                      Imported
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-600 line-clamp-2">{lead.description}</p>

                <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <UserAvatar
                      name={lead.createdBy.name}
                      color={lead.createdBy.avatarColor}
                      size="xs"
                    />
                    Added by {lead.createdBy.name}
                  </span>
                  {lead.sources[0] && (
                    <a
                      href={lead.sources[0].sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#2563EB] hover:underline"
                    >
                      <span>Source: {lead.sources[0].discoveryOrigin}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate(`/leads/${lead.id}`)}
                  className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#181614] hover:bg-slate-50"
                >
                  Inspect Record
                </button>
                {isReviewer && lead.verificationStatus !== 'VERIFIED' && (
                  <button
                    type="button"
                    onClick={() => quickVerify(lead.id, lead.businessName)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Verify &amp; Approve</span>
                  </button>
                )}
              </div>
            </div>
          ))}

          {!loading && leads.length === 0 && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center space-y-2">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
              <div className="font-display text-base font-semibold text-[#181614]">
                Verification Queue Clear
              </div>
              <p className="text-xs text-slate-500">
                All active B2B leads and research notes have passed verification review.
              </p>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
