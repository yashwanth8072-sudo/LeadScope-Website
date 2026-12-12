import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Filter,
  Link2,
  ListFilter,
  MessageSquare,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import AppShell, { UserAvatar } from '../components/AppShell';
import PipelineFunnel from '../components/PipelineFunnel';
import { api } from '../lib/api';
import {
  STATUS_LABELS,
  type AnalyticsOverview,
  type Lead,
  type LeadStatus,
  type ServiceTag,
} from '../types';

const CORE_COLUMNS: LeadStatus[] = ['NEW', 'RESEARCHING', 'REVIEWED', 'CONTACTED'];
const ALL_COLUMNS: LeadStatus[] = [
  'NEW',
  'RESEARCHING',
  'REVIEWED',
  'CONTACTED',
  'FOLLOW_UP_REQUIRED',
  'CONVERTED',
  'NOT_RELEVANT',
];

export default function DashboardPage() {
  const navigate = useNavigate();
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [serviceTags, setServiceTags] = useState<ServiceTag[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedServiceSlug, setSelectedServiceSlug] = useState<string>('ALL');
  const [showFilters, setShowFilters] = useState(false);
  const [showAllStages, setShowAllStages] = useState(false);
  const [activeCardId, setActiveCardId] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const [ov, leadsRes, metaRes] = await Promise.all([
        api.getAnalyticsOverview(),
        api.getLeads({ q: searchQuery || undefined, serviceTag: selectedServiceSlug }),
        api.getMeta(),
      ]);
      setOverview(ov);
      setLeads(leadsRes.leads);
      setServiceTags(metaRes.serviceTags);
      if (!activeCardId && leadsRes.leads.length > 0) {
        const featured =
          leadsRes.leads.find((l) => l.status === 'REVIEWED') || leadsRes.leads[0];
        setActiveCardId(featured.id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 180);
    return () => clearTimeout(timer);
  }, [searchQuery, selectedServiceSlug]);

  const columnsToRender = showAllStages ? ALL_COLUMNS : CORE_COLUMNS;

  const leadsByStatus = useMemo(() => {
    const grouped = new Map<LeadStatus, Lead[]>();
    for (const s of ALL_COLUMNS) grouped.set(s, []);
    for (const lead of leads) {
      const list = grouped.get(lead.status);
      if (list) list.push(lead);
    }
    return grouped;
  }, [leads]);

  const pendingReviewCount = overview ? overview.summary.unverifiedLeads : undefined;

  return (
    <AppShell pendingReviewCount={pendingReviewCount}>
      <div className="space-y-6">
        {/* Top Bar matching template photo */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px] max-w-2xl">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search leads by business, website, or industry"
              className="w-full rounded-full border border-slate-200/90 bg-white py-2.5 pl-11 pr-4 text-sm text-[#181614] placeholder:text-slate-400 shadow-[0_1px_2px_rgba(16,24,40,0.03)] outline-none transition focus:border-[#2563EB]"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowAllStages((v) => !v)}
              className={`flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition ${
                showAllStages
                  ? 'border-[#181614] bg-[#181614] text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
              title="Toggle all 7 pipeline stages"
            >
              <ListFilter className="h-4 w-4" />
              <span className="hidden sm:inline">
                {showAllStages ? 'All 7 Stages' : 'Core 4 Stages'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className={`flex h-10 w-10 items-center justify-center rounded-full border transition ${
                showFilters || selectedServiceSlug !== 'ALL'
                  ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
              title="Filter by BASIXERA service need"
              aria-label="Toggle service filters"
            >
              <Filter className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/leads/new')}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#181614] px-4.5 text-xs sm:text-sm font-semibold text-white shadow-sm transition hover:bg-black"
            >
              <Plus className="h-4 w-4" />
              <span>Add new lead</span>
            </button>
          </div>
        </header>

        {/* Optional Quick Service Filter Chips */}
        {showFilters && (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-white px-4 py-3">
            <span className="text-xs font-semibold text-slate-500 mr-1">
              Service Need:
            </span>
            <button
              type="button"
              onClick={() => setSelectedServiceSlug('ALL')}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                selectedServiceSlug === 'ALL'
                  ? 'bg-[#181614] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Services
            </button>
            {serviceTags.map((tag) => (
              <button
                key={tag.id}
                type="button"
                onClick={() => setSelectedServiceSlug(tag.slug)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  selectedServiceSlug === tag.slug
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tag.name}
              </button>
            ))}
          </div>
        )}

        {/* Top Analytics Grid: Funnel (Left) + Priority Tasks (Right) */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <PipelineFunnel
              funnel={overview?.funnel || []}
              totalLeads={overview?.summary.totalLeads ?? leads.length}
              verifiedLeads={overview?.summary.verifiedLeads ?? 0}
              onStageClick={(stageKey) => navigate(`/leads?status=${stageKey}`)}
            />
          </div>

          {/* Priority Tasks / Verification Gate Card matching right card in template */}
          <div className="lg:col-span-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#181614]">
                    Priority reviews
                  </h2>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-display text-3xl font-bold text-[#181614]">
                      {overview?.summary.priorityCount ?? 0}
                    </span>
                    <span className="text-xs text-slate-500">
                      {overview?.summary.flaggedNotesCount ?? 0} flagged notes
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/review')}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#181614] text-white transition hover:bg-black"
                  title="Open Verification & Review Queue"
                  aria-label="Open Review Queue"
                >
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 space-y-4">
                {(overview?.priorityTasks || []).slice(0, 3).map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => navigate(`/leads/${task.id}`)}
                    className="block w-full text-left group"
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-[#181614] group-hover:text-[#2563EB]">
                        {task.taskLabel}
                      </span>
                      <span className="shrink-0 text-[11px] text-slate-500">
                        {new Date(task.dueDate).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-[#2563EB] transition-all duration-300"
                        style={{ width: `${task.progress}%` }}
                      />
                    </div>
                  </button>
                ))}

                {!loading && (overview?.priorityTasks || []).length === 0 && (
                  <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
                    All leads are verified and up to date.
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/analytics')}
              className="mt-5 text-left text-xs font-semibold text-[#2563EB] hover:underline"
            >
              View full analytics &amp; CSV/PDF exports →
            </button>
          </div>
        </section>

        {/* Bottom Kanban Pipeline Columns matching template photo */}
        <section>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {columnsToRender.map((statusKey) => {
              const colLeads = leadsByStatus.get(statusKey) || [];
              return (
                <div key={statusKey} className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="font-display text-lg font-medium text-[#181614]">
                      {STATUS_LABELS[statusKey]}{' '}
                      <span className="text-slate-500">({colLeads.length})</span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => navigate(`/leads?status=${statusKey}`)}
                      className="text-[11px] font-medium text-slate-400 hover:text-[#2563EB]"
                    >
                      View all
                    </button>
                  </div>

                  <div className="space-y-3">
                    {colLeads.map((lead) => {
                      const isDarkCard = activeCardId === lead.id;
                      return (
                        <article
                          key={lead.id}
                          onClick={() => setActiveCardId(lead.id)}
                          onDoubleClick={() => navigate(`/leads/${lead.id}`)}
                          className={`group cursor-pointer rounded-2xl border p-4 transition-all duration-200 ${
                            isDarkCard
                              ? 'border-[#181614] bg-[#181614] text-white shadow-lg'
                              : 'border-slate-200/80 bg-white text-[#181614] hover:border-slate-300 shadow-[0_1px_2px_rgba(16,24,40,0.04)]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-display text-sm font-semibold leading-snug">
                              {lead.businessName}
                            </h4>
                            {lead.verificationStatus === 'VERIFIED' ? (
                              <span
                                title="Verified by Reviewer"
                                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                  isDarkCard
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : 'bg-emerald-50 text-emerald-700'
                                }`}
                              >
                                <ShieldCheck className="h-3 w-3" />
                              </span>
                            ) : (
                              <span
                                title="Pending Verification"
                                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                  isDarkCard
                                    ? 'bg-amber-500/20 text-amber-300'
                                    : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                <ShieldAlert className="h-3 w-3" />
                              </span>
                            )}
                          </div>

                          <p
                            className={`mt-1.5 line-clamp-2 text-xs leading-relaxed ${
                              isDarkCard ? 'text-zinc-300' : 'text-slate-500'
                            }`}
                          >
                            {lead.description}
                          </p>

                          {/* Service Tag Pills */}
                          <div className="mt-3 flex flex-wrap gap-1">
                            {lead.serviceTags.slice(0, 2).map((tag) => (
                              <span
                                key={tag.id}
                                className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                  isDarkCard
                                    ? 'bg-white/10 text-blue-200'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {tag.name}
                              </span>
                            ))}
                          </div>

                          {/* Research Completeness Progress Bar */}
                          <div className="mt-3.5">
                            <div className="mb-1 flex items-center justify-between text-[11px]">
                              <span className={isDarkCard ? 'text-zinc-400' : 'text-slate-400'}>
                                Research
                              </span>
                              <span className="font-semibold">{lead.completeness}%</span>
                            </div>
                            <div
                              className={`h-1.5 w-full overflow-hidden rounded-full ${
                                isDarkCard ? 'bg-white/15' : 'bg-slate-100'
                              }`}
                            >
                              <div
                                className="h-full rounded-full bg-[#3B82F6]"
                                style={{ width: `${lead.completeness}%` }}
                              />
                            </div>
                          </div>

                          {/* Card Footer matching template: Avatars + Comments + Sources */}
                          <div className="mt-4 flex items-center justify-between">
                            <div className="flex items-center -space-x-1.5">
                              {lead.assignedTo && (
                                <UserAvatar
                                  name={lead.assignedTo.name}
                                  color={lead.assignedTo.avatarColor}
                                  size="xs"
                                />
                              )}
                              {lead.reviewedBy &&
                                lead.reviewedBy.id !== lead.assignedTo?.id && (
                                  <UserAvatar
                                    name={lead.reviewedBy.name}
                                    color={lead.reviewedBy.avatarColor}
                                    size="xs"
                                  />
                                )}
                            </div>

                            <div className="flex items-center gap-3">
                              <span
                                className={`inline-flex items-center gap-1 text-[11px] ${
                                  isDarkCard ? 'text-zinc-300' : 'text-slate-500'
                                }`}
                                title="Research notes"
                              >
                                <MessageSquare className="h-3.5 w-3.5" />
                                {lead.notes.length}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 text-[11px] ${
                                  isDarkCard ? 'text-zinc-300' : 'text-slate-500'
                                }`}
                                title="Tracked sources"
                              >
                                <Link2 className="h-3.5 w-3.5" />
                                {lead.sources.length}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigate(`/leads/${lead.id}`);
                                }}
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition ${
                                  isDarkCard
                                    ? 'bg-white text-[#181614] hover:bg-blue-50'
                                    : 'bg-slate-100 text-slate-700 hover:bg-[#181614] hover:text-white'
                                }`}
                              >
                                Open
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}

                    {!loading && colLeads.length === 0 && (
                      <div className="rounded-2xl border border-dashed border-slate-200 bg-white/50 p-5 text-center text-xs text-slate-400">
                        No leads in {STATUS_LABELS[statusKey]}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
