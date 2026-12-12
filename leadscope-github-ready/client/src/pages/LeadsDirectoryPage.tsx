import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Archive,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import AppShell, { UserAvatar } from '../components/AppShell';
import { api, exportLeadsToPdf } from '../lib/api';
import {
  STATUS_COLORS,
  STATUS_LABELS,
  VERIFICATION_LABELS,
  type Lead,
  type LeadStatus,
  type ServiceTag,
} from '../types';

export default function LeadsDirectoryPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [leads, setLeads] = useState<Lead[]>([]);
  const [industries, setIndustries] = useState<string[]>([]);
  const [locations, setLocations] = useState<string[]>([]);
  const [serviceTags, setServiceTags] = useState<ServiceTag[]>([]);
  const [statuses, setStatuses] = useState<LeadStatus[]>([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [industry, setIndustry] = useState(searchParams.get('industry') || 'ALL');
  const [location, setLocation] = useState(searchParams.get('location') || 'ALL');
  const [serviceTag, setServiceTag] = useState(searchParams.get('serviceTag') || 'ALL');
  const [status, setStatus] = useState(searchParams.get('status') || 'ALL');
  const [verificationStatus, setVerificationStatus] = useState(
    searchParams.get('verificationStatus') || 'ALL'
  );
  const [assignedToId, setAssignedToId] = useState(
    searchParams.get('assignedToId') || 'ALL'
  );
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [includeArchived, setIncludeArchived] = useState(false);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    api
      .getMeta()
      .then((meta) => {
        setIndustries(meta.industries);
        setLocations(meta.locations);
        setServiceTags(meta.serviceTags);
        setStatuses(meta.statuses);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const paramService = searchParams.get('serviceTag');
    const paramStatus = searchParams.get('status');
    const paramAssigned = searchParams.get('assignedToId');
    if (paramService) setServiceTag(paramService);
    if (paramStatus) setStatus(paramStatus);
    if (paramAssigned) setAssignedToId(paramAssigned);
  }, [searchParams]);

  const fetchLeads = async () => {
    setLoading(true);
    try {
      const res = await api.getLeads({
        q,
        industry,
        location,
        serviceTag,
        status,
        verificationStatus,
        assignedToId,
        dateFrom,
        dateTo,
        includeArchived,
      });
      setLeads(res.leads);
      setSelectedIds([]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(fetchLeads, 150);
    return () => clearTimeout(t);
  }, [
    q,
    industry,
    location,
    serviceTag,
    status,
    verificationStatus,
    assignedToId,
    dateFrom,
    dateTo,
    includeArchived,
  ]);

  const resetFilters = () => {
    setQ('');
    setIndustry('ALL');
    setLocation('ALL');
    setServiceTag('ALL');
    setStatus('ALL');
    setVerificationStatus('ALL');
    setAssignedToId('ALL');
    setDateFrom('');
    setDateTo('');
    setIncludeArchived(false);
    setSearchParams({});
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    if (selectedIds.length === leads.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(leads.map((l) => l.id));
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await api.downloadCsvExport({
        ids: selectedIds.length > 0 ? selectedIds : leads.map((l) => l.id),
        includeArchived,
      });
    } finally {
      setExporting(false);
    }
  };

  const handleExportPdf = () => {
    const targetLeads =
      selectedIds.length > 0
        ? leads.filter((l) => selectedIds.includes(l.id))
        : leads;
    exportLeadsToPdf(targetLeads, 'Filtered Leads Directory Export');
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#181614]">
              Leads Directory
            </h1>
            <p className="text-xs text-slate-500">
              Search, filter, verify, and export structured B2B prospect records
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={exporting || leads.length === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              <span>Export CSV {selectedIds.length > 0 ? `(${selectedIds.length})` : ''}</span>
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={leads.length === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <FileText className="h-3.5 w-3.5 text-[#2563EB]" />
              <span>Export PDF {selectedIds.length > 0 ? `(${selectedIds.length})` : ''}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/leads/new')}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#181614] px-4 text-xs font-semibold text-white hover:bg-black"
            >
              <Plus className="h-4 w-4" />
              <span>Add Lead</span>
            </button>
          </div>
        </div>

        {/* Multi-Criteria Filter Card */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search business name, domain, location, or notes..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-10 pr-3 text-xs text-[#181614] outline-none focus:border-[#2563EB] focus:bg-white"
              />
            </div>

            <select
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              aria-label="Filter by industry"
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-[#181614] outline-none focus:border-[#2563EB]"
            >
              <option value="ALL">All Industries</option>
              {industries.map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </select>

            <select
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              aria-label="Filter by location"
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-[#181614] outline-none focus:border-[#2563EB]"
            >
              <option value="ALL">All Locations</option>
              {locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6 items-center">
            <select
              value={serviceTag}
              onChange={(e) => setServiceTag(e.target.value)}
              aria-label="Filter by service category"
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-[#181614] outline-none focus:border-[#2563EB]"
            >
              <option value="ALL">All Service Needs</option>
              {serviceTags.map((t) => (
                <option key={t.id} value={t.slug}>
                  {t.name}
                </option>
              ))}
            </select>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label="Filter by pipeline status"
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-[#181614] outline-none focus:border-[#2563EB]"
            >
              <option value="ALL">All Pipeline Stages</option>
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>

            <select
              value={verificationStatus}
              onChange={(e) => setVerificationStatus(e.target.value)}
              aria-label="Filter by verification status"
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-[#181614] outline-none focus:border-[#2563EB]"
            >
              <option value="ALL">All Verification States</option>
              <option value="VERIFIED">Verified Only</option>
              <option value="UNVERIFIED">Unverified Only</option>
              <option value="NEEDS_CORRECTION">Needs Correction</option>
            </select>

            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="Research date from"
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-[#181614] outline-none focus:border-[#2563EB]"
            />

            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="Research date to"
              className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-[#181614] outline-none focus:border-[#2563EB]"
            />

            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600">
                <input
                  type="checkbox"
                  checked={includeArchived}
                  onChange={(e) => setIncludeArchived(e.target.checked)}
                  className="rounded border-slate-300 text-[#2563EB]"
                />
                <span>Archived</span>
              </label>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#181614]"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Results Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div className="text-xs font-medium text-slate-600">
              Showing <span className="font-semibold text-[#181614]">{leads.length}</span>{' '}
              records
              {selectedIds.length > 0 && (
                <span className="ml-2 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB]">
                  {selectedIds.length} selected for export
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-slate-400">
              <Download className="h-3.5 w-3.5" />
              <span>Select rows or export all filtered results</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 pl-4 pr-2 w-10">
                    <input
                      type="checkbox"
                      checked={leads.length > 0 && selectedIds.length === leads.length}
                      onChange={toggleAll}
                      aria-label="Select all visible leads"
                    />
                  </th>
                  <th className="px-3 py-3">Business &amp; Website</th>
                  <th className="px-3 py-3">Industry &amp; Location</th>
                  <th className="px-3 py-3">Service Needs</th>
                  <th className="px-3 py-3">Stage</th>
                  <th className="px-3 py-3">Verification</th>
                  <th className="px-3 py-3">Researched</th>
                  <th className="px-3 py-3 text-right pr-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {leads.map((lead) => (
                  <tr
                    key={lead.id}
                    className={`transition hover:bg-slate-50/90 ${
                      lead.isArchived ? 'opacity-65 bg-slate-50/40' : ''
                    }`}
                  >
                    <td className="py-3.5 pl-4 pr-2">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(lead.id)}
                        onChange={() => toggleSelect(lead.id)}
                        aria-label={`Select ${lead.businessName}`}
                      />
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => navigate(`/leads/${lead.id}`)}
                          className="font-semibold text-[#181614] hover:text-[#2563EB] text-left"
                        >
                          {lead.businessName}
                        </button>
                        {lead.isArchived && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-600">
                            <Archive className="h-2.5 w-2.5" />
                            Archived
                          </span>
                        )}
                      </div>
                      <a
                        href={lead.website}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-[#2563EB]"
                      >
                        <span>{lead.normalizedDomain || lead.website}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="font-medium text-slate-800">{lead.industry}</div>
                      <div className="text-[11px] text-slate-500">{lead.location}</div>
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="flex flex-wrap gap-1 max-w-[210px]">
                        {lead.serviceTags.map((tag) => (
                          <span
                            key={tag.id}
                            className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-[#2563EB]"
                          >
                            {tag.name}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          STATUS_COLORS[lead.status]
                        }`}
                      >
                        {STATUS_LABELS[lead.status]}
                      </span>
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="flex items-center gap-1.5">
                        {lead.verificationStatus === 'VERIFIED' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            <ShieldCheck className="h-3 w-3" />
                            Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                            <ShieldAlert className="h-3 w-3" />
                            {VERIFICATION_LABELS[lead.verificationStatus]}
                          </span>
                        )}
                        {lead.flaggedNotesCount > 0 && (
                          <span className="whitespace-nowrap rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                            {lead.flaggedNotesCount} flag
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="flex items-center gap-2">
                        <UserAvatar
                          name={lead.createdBy.name}
                          color={lead.createdBy.avatarColor}
                          size="xs"
                        />
                        <span className="text-[11px] text-slate-600">
                          {new Date(lead.researchDate).toLocaleDateString()}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-right pr-4">
                      <button
                        type="button"
                        onClick={() => navigate(`/leads/${lead.id}`)}
                        className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-[#181614] hover:bg-[#181614] hover:text-white transition"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}

                {!loading && leads.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-sm text-slate-400">
                      No leads match your current filter criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
