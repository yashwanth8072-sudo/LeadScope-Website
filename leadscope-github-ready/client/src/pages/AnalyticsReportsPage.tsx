import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Layers,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import AppShell, { UserAvatar } from '../components/AppShell';
import { api, exportLeadsToPdf } from '../lib/api';
import {
  STATUS_LABELS,
  type AnalyticsOverview,
  type Lead,
  type LeadStatus,
} from '../types';

function Vertical3DBarShape(props: any) {
  const { x, y, width, height, fill = '#2563EB' } = props;
  if (!width || !height || height <= 0) return null;

  const depth = 5;
  const r = Math.min(7, width / 2);

  return (
    <g filter="url(#bar3dShadowStatus)">
      {/* 3D extruded right/bottom depth shadow face */}
      <path
        d={`M ${x + 3} ${y + 3} L ${x + width + depth} ${y + 3} L ${
          x + width + depth
        } ${y + height + 3} L ${x + 3} ${y + height + 3} Z`}
        fill="#0F172A"
        fillOpacity="0.18"
      />
      {/* Main front bar body with subtle gradient */}
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={r}
        ry={r}
        fill={fill}
      />
      {/* Glossy vertical reflection highlight */}
      <rect
        x={x + 2}
        y={y + 2}
        width={Math.max(4, width * 0.34)}
        height={Math.max(2, height - 4)}
        rx={Math.max(2, r - 2)}
        fill="url(#barGlossVertical)"
      />
    </g>
  );
}

function Horizontal3DBarShape(props: any) {
  const { x, y, width, height, payload } = props;
  if (!width || !height || width <= 0) return null;

  const baseColor = payload?.color || '#2563EB';
  const depth = 5;
  const r = Math.min(8, height / 2);

  return (
    <g filter="url(#bar3dShadowCategory)">
      {/* Extruded 3D bottom-right face for tactile depth */}
      <rect
        x={x + 2}
        y={y + depth}
        width={width}
        height={height}
        rx={r}
        ry={r}
        fill="#0F172A"
        fillOpacity="0.22"
      />
      {/* Main 3D bar face */}
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        rx={r}
        ry={r}
        fill={baseColor}
      />
      {/* Bottom bevel shade */}
      <rect
        x={x}
        y={y + height * 0.58}
        width={width}
        height={height * 0.42}
        rx={r}
        fill="#000000"
        fillOpacity="0.16"
      />
      {/* Top specular glass reflection strip */}
      <rect
        x={x + 3}
        y={y + 2.5}
        width={Math.max(6, width - 8)}
        height={Math.max(3, height * 0.32)}
        rx={Math.max(2, r - 3)}
        fill="url(#barGlossHorizontal)"
      />
    </g>
  );
}

export default function AnalyticsReportsPage() {
  const navigate = useNavigate();
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [exportStatus, setExportStatus] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.getAnalyticsOverview(), api.getLeads()])
      .then(([ov, leadsRes]) => {
        setOverview(ov);
        setLeads(leadsRes.leads);
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredExportLeads =
    exportStatus === 'ALL' ? leads : leads.filter((l) => l.status === exportStatus);

  const statusChartData = (overview?.statusDistribution || []).map((item) => ({
    name: STATUS_LABELS[item.status],
    count: item.count,
    status: item.status,
  }));

  const categoryChartData = overview?.leadsByCategory || [];
  const timelineData = overview?.researchTimeline || [];

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header & Export Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#181614]">
              Analytics &amp; Intelligence Reports
            </h1>
            <p className="text-xs text-slate-500">
              Live database metrics across service demand, pipeline stages, and recent research activity.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={exportStatus}
              onChange={(e) => setExportStatus(e.target.value)}
              aria-label="Filter export by pipeline stage"
              className="h-9 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 outline-none focus:border-[#2563EB]"
            >
              <option value="ALL">All Active Stages ({leads.length})</option>
              {(Object.keys(STATUS_LABELS) as LeadStatus[]).map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => api.downloadCsvExport({ status: exportStatus })}
              disabled={filteredExportLeads.length === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-xs font-semibold text-[#181614] hover:bg-slate-50 disabled:opacity-50"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={() =>
                exportLeadsToPdf(
                  filteredExportLeads,
                  exportStatus === 'ALL'
                    ? 'Full Active Pipeline Report'
                    : `${STATUS_LABELS[exportStatus as LeadStatus]} Stage Report`
                )
              }
              disabled={filteredExportLeads.length === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#181614] px-4 text-xs font-semibold text-white hover:bg-black disabled:opacity-50"
            >
              <FileText className="h-3.5 w-3.5 text-blue-300" />
              <span>Export PDF</span>
            </button>
          </div>
        </div>

        {/* KPI Strip - All 4 white cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Total Active Leads</span>
              <Layers className="h-4 w-4 text-[#2563EB]" />
            </div>
            <div className="mt-2 font-display text-3xl font-bold text-[#181614]">
              {overview?.summary.totalLeads ?? 0}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">
              {overview?.summary.archivedCount ?? 0} archived historical records
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Verified Records</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-2 font-display text-3xl font-bold text-[#181614]">
              {overview?.summary.verifiedLeads ?? 0}
            </div>
            <div className="mt-1 text-[11px] text-emerald-600 font-medium">
              Passed source &amp; fit verification gate
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Pending Verification</span>
              <ShieldAlert className="h-4 w-4 text-amber-500" />
            </div>
            <div className="mt-2 font-display text-3xl font-bold text-[#181614]">
              {overview?.summary.unverifiedLeads ?? 0}
            </div>
            <div className="mt-1 text-[11px] text-amber-600 font-medium">
              {overview?.summary.flaggedNotesCount ?? 0} flagged rationale notes
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Converted Clients</span>
              <TrendingUp className="h-4 w-4 text-[#2563EB]" />
            </div>
            <div className="mt-2 font-display text-3xl font-bold text-[#181614]">
              {overview?.summary.convertedLeads ?? 0}
            </div>
            <div className="mt-1 text-[11px] font-medium text-[#2563EB]">
              {overview?.summary.totalLeads
                ? `${Math.round(
                    ((overview.summary.convertedLeads || 0) /
                      overview.summary.totalLeads) *
                      100
                  )}% conversion rate`
                : '0% conversion rate'}
            </div>
          </div>
        </div>

        {/* Row 1: Pipeline Status Distribution Bar Graph + 3D Leads by Service Category */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <h2 className="font-display text-base font-semibold text-[#181614]">
              Pipeline Status Distribution
            </h2>
            <p className="mb-4 text-xs text-slate-500">
              Lead count across all 7 BASIXERA TECH lifecycle stages
            </p>
            <div className="h-[270px] w-full">
              {!loading && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={statusChartData}
                    margin={{ top: 10, right: 14, left: -16, bottom: 22 }}
                  >
                    <defs>
                      <filter id="bar3dShadowStatus" x="-20%" y="-20%" width="150%" height="160%">
                        <feDropShadow
                          dx="2"
                          dy="5"
                          stdDeviation="3.5"
                          floodColor="#0F172A"
                          floodOpacity="0.22"
                        />
                      </filter>
                      <linearGradient id="barGlossVertical" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
                        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.05" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      interval={0}
                      angle={-15}
                      textAnchor="end"
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="count"
                      name="Leads"
                      fill="#2563EB"
                      shape={<Vertical3DBarShape />}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <h2 className="font-display text-base font-semibold text-[#181614]">
              Leads by Service Category
            </h2>
            <p className="mb-4 text-xs text-slate-500">
              Multi-tag service demand with 3D depth, highlights, and drop shadows
            </p>
            <div className="h-[270px] w-full">
              {!loading && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={categoryChartData}
                    layout="vertical"
                    margin={{ top: 10, right: 24, left: 26, bottom: 10 }}
                    barSize={24}
                  >
                    <defs>
                      <filter id="bar3dShadowCategory" x="-20%" y="-20%" width="150%" height="160%">
                        <feDropShadow
                          dx="2"
                          dy="5"
                          stdDeviation="3.5"
                          floodColor="#0F172A"
                          floodOpacity="0.24"
                        />
                      </filter>
                      <linearGradient id="barGlossHorizontal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.55" />
                        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.06" />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={125}
                      tick={{ fontSize: 11, fill: '#181614' }}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="count"
                      name="Leads"
                      shape={<Horizontal3DBarShape />}
                    >
                      {categoryChartData.map((entry) => (
                        <Cell key={entry.id} fill={entry.color || '#2563EB'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* Row 2: Research Discovery Velocity (Area Graph) + Recent Research Activity */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <h2 className="font-display text-base font-semibold text-[#181614]">
              Research Discovery Velocity
            </h2>
            <p className="mb-4 text-xs text-slate-500">
              Leads researched by discovery date
            </p>
            <div className="h-[240px] w-full">
              {!loading && (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={timelineData}
                    margin={{ top: 8, right: 12, left: -16, bottom: 8 }}
                  >
                    <defs>
                      <linearGradient id="areaBlue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563EB" stopOpacity={0.48} />
                        <stop offset="95%" stopColor="#2563EB" stopOpacity={0.05} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="leadsResearched"
                      name="Leads Researched"
                      stroke="#2563EB"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#areaBlue)"
                      dot={{ r: 3.5, fill: '#2563EB', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                      activeDot={{ r: 5.5, fill: '#181614', stroke: '#FFFFFF', strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-[#181614]">
                  Recent Research Activity
                </h2>
                <p className="text-xs text-slate-500">
                  Live audit feed across researchers and reviewers
                </p>
              </div>
              <Activity className="h-4 w-4 text-[#2563EB]" />
            </div>
            <div className="space-y-3 max-h-[245px] overflow-y-auto pr-1">
              {(overview?.recentActivity || []).map((act) => (
                <div
                  key={act.id}
                  className="flex items-start justify-between gap-3 rounded-xl bg-slate-50/70 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <UserAvatar
                      name={act.user.name}
                      color={act.user.avatarColor}
                      size="xs"
                    />
                    <div className="min-w-0">
                      <div className="font-semibold text-[#181614]">
                        {act.user.name}{' '}
                        {act.lead && (
                          <button
                            type="button"
                            onClick={() => navigate(`/leads/${act.lead!.id}`)}
                            className="font-semibold text-[#2563EB] hover:underline"
                          >
                            · {act.lead.businessName}
                          </button>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-600 truncate">
                        {act.details}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 text-[10px] text-slate-400">
                    {new Date(act.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
