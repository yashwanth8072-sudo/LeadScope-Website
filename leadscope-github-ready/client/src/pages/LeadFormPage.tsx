import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import AppShell from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { api, ApiError } from '../lib/api';
import {
  STATUS_LABELS,
  type DuplicateMatch,
  type LeadStatus,
  type PriorityLevel,
  type ServiceTag,
  type User,
} from '../types';

export default function LeadFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();

  const [serviceTags, setServiceTags] = useState<ServiceTag[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(isEdit);

  const [businessName, setBusinessName] = useState('');
  const [website, setWebsite] = useState('');
  const [industry, setIndustry] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [publicEmail, setPublicEmail] = useState('');
  const [publicPhone, setPublicPhone] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [status, setStatus] = useState<LeadStatus>('NEW');
  const [priority, setPriority] = useState<PriorityLevel>('MEDIUM');
  const [researchDate, setResearchDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [dueDate, setDueDate] = useState('');
  const [assignedToId, setAssignedToId] = useState('');
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);

  // Source tracking (required on creation)
  const [discoveryOrigin, setDiscoveryOrigin] = useState('Company Website');
  const [sourceUrl, setSourceUrl] = useState('');

  // Initial research note
  const [initialNote, setInitialNote] = useState('');
  const [noteNeedsVerification, setNoteNeedsVerification] = useState(false);

  // Duplicate detection state (Requirement 14)
  const [duplicates, setDuplicates] = useState<DuplicateMatch[]>([]);
  const [acknowledgeDuplicate, setAcknowledgeDuplicate] = useState(false);

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .getMeta()
      .then((meta) => {
        setServiceTags(meta.serviceTags);
        setUsers(meta.users);
        if (!isEdit && meta.serviceTags.length > 0 && selectedTagIds.length === 0) {
          setSelectedTagIds([meta.serviceTags[0].id]);
        }
      })
      .catch(() => {});

    if (isEdit && id) {
      api
        .getLead(id)
        .then(({ lead }) => {
          setBusinessName(lead.businessName);
          setWebsite(lead.website);
          setIndustry(lead.industry);
          setLocation(lead.location);
          setDescription(lead.description);
          setPublicEmail(lead.publicEmail || '');
          setPublicPhone(lead.publicPhone || '');
          setLinkedinUrl(lead.linkedinUrl || '');
          setStatus(lead.status);
          setPriority(lead.priority);
          setResearchDate(lead.researchDate.slice(0, 10));
          setDueDate(lead.dueDate ? lead.dueDate.slice(0, 10) : '');
          setAssignedToId(lead.assignedTo?.id || '');
          setSelectedTagIds(lead.serviceTags.map((t) => t.id));
        })
        .catch((err) => setError(err?.message || 'Failed to load lead'))
        .finally(() => setLoading(false));
    }
  }, [id, isEdit]);

  // Real-time debounced duplicate check on businessName or website
  useEffect(() => {
    if (businessName.trim().length < 2 && website.trim().length < 4) {
      setDuplicates([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await api.checkDuplicates({
          businessName,
          website,
          excludeId: id,
        });
        setDuplicates(res.matches);
        if (res.matches.length === 0) {
          setAcknowledgeDuplicate(false);
        }
      } catch {
        // Ignore transient network errors during typing
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [businessName, website, id]);

  const toggleServiceTag = (tagId: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((t) => t !== tagId) : [...prev, tagId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (selectedTagIds.length === 0) {
      setError('Select at least one BASIXERA TECH service category.');
      return;
    }

    if (!isEdit && duplicates.length > 0 && !acknowledgeDuplicate) {
      setError(
        'Potential duplicate detected above. Inspect existing matches or check the override confirmation.'
      );
      return;
    }

    setSubmitting(true);
    try {
      if (isEdit && id) {
        await api.updateLead(id, {
          businessName,
          website,
          industry,
          location,
          description,
          publicEmail,
          publicPhone,
          linkedinUrl,
          status,
          priority,
          researchDate,
          dueDate: dueDate || null,
          assignedToId: assignedToId || null,
          serviceTagIds: selectedTagIds,
        });
        navigate(`/leads/${id}`);
      } else {
        const { lead } = await api.createLead({
          businessName,
          website,
          industry,
          location,
          description,
          publicEmail,
          publicPhone,
          linkedinUrl,
          status,
          priority,
          researchDate,
          dueDate: dueDate || null,
          assignedToId: assignedToId || null,
          serviceTagIds: selectedTagIds,
          discoveryOrigin,
          sourceUrl: sourceUrl || website,
          initialNote,
          noteNeedsVerification,
          acknowledgeDuplicate,
        });
        navigate(`/leads/${lead.id}`);
      }
    } catch (err: any) {
      if (err instanceof ApiError && err.status === 409 && err.data?.duplicates) {
        setDuplicates(err.data.duplicates);
      }
      setError(err?.message || 'Failed to save lead record.');
    } finally {
      setSubmitting(false);
    }
  };

  const availableStatuses: LeadStatus[] =
    user?.role === 'REVIEWER'
      ? [
          'NEW',
          'RESEARCHING',
          'REVIEWED',
          'CONTACTED',
          'FOLLOW_UP_REQUIRED',
          'CONVERTED',
          'NOT_RELEVANT',
        ]
      : ['NEW', 'RESEARCHING', 'CONTACTED', 'FOLLOW_UP_REQUIRED', 'CONVERTED', 'NOT_RELEVANT'];

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              aria-label="Go back"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <h1 className="font-display text-2xl font-bold text-[#181614]">
                {isEdit ? 'Edit Lead Record' : 'Add Researched Business Lead'}
              </h1>
              <p className="text-xs text-slate-500">
                Record publicly listed business details, source attribution, and BASIXERA TECH service fit.
              </p>
            </div>
          </div>
        </div>

        {/* Duplicate Warning Banner (Requirement 14 - Warning vs Hard Block) */}
        {duplicates.length > 0 && (
          <div
            role="alert"
            className="rounded-2xl border border-amber-300 bg-amber-50 p-4 space-y-3"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div className="space-y-1">
                <h2 className="text-sm font-bold text-amber-900">
                  Potential Duplicate Lead Detected ({duplicates.length})
                </h2>
                <p className="text-xs text-amber-800">
                  A similar business name or normalized website domain already exists in LeadScope. Review existing records before adding a duplicate.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              {duplicates.map((dup) => (
                <div
                  key={dup.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[#181614]">
                      {dup.businessName}{' '}
                      {dup.isArchived && (
                        <span className="ml-1 rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] text-zinc-600">
                          Archived
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {dup.website} · {dup.reason}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/leads/${dup.id}`)}
                    className="inline-flex items-center gap-1 rounded-full bg-[#181614] px-3 py-1 text-[11px] font-semibold text-white hover:bg-black"
                  >
                    <span>Open Existing</span>
                    <ExternalLink className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>

            {!isEdit && (
              <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs font-semibold text-amber-900">
                <input
                  type="checkbox"
                  checked={acknowledgeDuplicate}
                  onChange={(e) => setAcknowledgeDuplicate(e.target.checked)}
                  className="rounded border-amber-400 text-[#181614]"
                />
                <span>
                  I confirm this is a distinct business entity and deliberately want to create a separate record.
                </span>
              </label>
            )}
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl bg-white p-8 text-center text-sm text-slate-500">
            Loading lead details...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Core Business Information */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="font-display text-base font-semibold text-[#181614]">
                  1. Core Business Details &amp; Public Contact Channels
                </h2>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Public business info only
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="lead-business-name"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Business Name *
                  </label>
                  <input
                    id="lead-business-name"
                    type="text"
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g., MetricWave Analytics"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="lead-website"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Official Website URL *
                  </label>
                  <input
                    id="lead-website"
                    type="text"
                    required
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://www.company-example.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="lead-industry"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Industry *
                  </label>
                  <input
                    id="lead-industry"
                    type="text"
                    required
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    placeholder="e.g., FinTech, Healthcare Tech, B2B SaaS"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="lead-location"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Location *
                  </label>
                  <input
                    id="lead-location"
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g., Austin, TX or Bengaluru, India"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="lead-description"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Business Description *
                </label>
                <textarea
                  id="lead-description"
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what the company builds or offers and its B2B digital footprint..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Public Contact Email
                  </label>
                  <input
                    type="email"
                    value={publicEmail}
                    onChange={(e) => setPublicEmail(e.target.value)}
                    placeholder="contact@company.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-xs outline-none focus:border-[#2563EB] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Public Office Phone
                  </label>
                  <input
                    type="text"
                    value={publicPhone}
                    onChange={(e) => setPublicPhone(e.target.value)}
                    placeholder="+1-512-555-0100"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-xs outline-none focus:border-[#2563EB] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    LinkedIn Company Page
                  </label>
                  <input
                    type="text"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://linkedin.com/company/..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-xs outline-none focus:border-[#2563EB] focus:bg-white"
                  />
                </div>
              </div>
            </div>

            {/* Service Categorisation & Pipeline Stage */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-4">
              <h2 className="font-display text-base font-semibold text-[#181614] border-b border-slate-100 pb-3">
                2. BASIXERA TECH Service Needs &amp; Pipeline Stage
              </h2>

              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-700">
                  Applicable Service Categories (Multi-select) *
                </label>
                <div className="flex flex-wrap gap-2">
                  {serviceTags.map((tag) => {
                    const active = selectedTagIds.includes(tag.id);
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => toggleServiceTag(tag.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'border-[#2563EB] bg-[#2563EB] text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {active && <CheckCircle2 className="h-3.5 w-3.5" />}
                        <span>{tag.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Pipeline Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as LeadStatus)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs outline-none focus:border-[#2563EB]"
                  >
                    {availableStatuses.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs outline-none focus:border-[#2563EB]"
                  >
                    <option value="HIGH">High Priority</option>
                    <option value="MEDIUM">Medium Priority</option>
                    <option value="LOW">Low Priority</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Assigned Researcher
                  </label>
                  <select
                    value={assignedToId}
                    onChange={(e) => setAssignedToId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs outline-none focus:border-[#2563EB]"
                  >
                    <option value="">Assign to me</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.role === 'REVIEWER' ? 'Reviewer' : 'Researcher'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Research Date
                  </label>
                  <input
                    type="date"
                    value={researchDate}
                    onChange={(e) => setResearchDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs outline-none focus:border-[#2563EB]"
                  />
                </div>
              </div>
            </div>

            {/* Source Tracking & Initial Research Note (on Create) */}
            {!isEdit && (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h2 className="font-display text-base font-semibold text-[#181614]">
                    3. Source Attribution &amp; Initial Research Rationale
                  </h2>
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                    Defaults to Unverified Gate
                  </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Discovery Origin *
                    </label>
                    <select
                      value={discoveryOrigin}
                      onChange={(e) => setDiscoveryOrigin(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB]"
                    >
                      <option value="Company Website">Company Website</option>
                      <option value="Search Engine">Search Engine</option>
                      <option value="LinkedIn Company Page">LinkedIn Company Page</option>
                      <option value="Business Directory">Business Directory</option>
                      <option value="Industry Conference Directory">
                        Industry Conference Directory
                      </option>
                      <option value="Company Press Release">Company Press Release</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Exact Source URL *
                    </label>
                    <input
                      type="text"
                      required
                      value={sourceUrl}
                      onChange={(e) => setSourceUrl(e.target.value)}
                      placeholder="https://www.company-example.com/about"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Prospect Suitability Rationale
                  </label>
                  <textarea
                    rows={3}
                    value={initialNote}
                    onChange={(e) => setInitialNote(e.target.value)}
                    placeholder="Why is this company a good prospect for BASIXERA TECH? Note any gaps or outreach angles..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
                  />
                  <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
                    <input
                      type="checkbox"
                      checked={noteNeedsVerification}
                      onChange={(e) => setNoteNeedsVerification(e.target.checked)}
                      className="rounded border-slate-300 text-amber-600"
                    />
                    <span>Flag details in this note as requiring reviewer verification</span>
                  </label>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-full bg-[#181614] px-6 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-black disabled:opacity-60"
              >
                {submitting
                  ? 'Saving...'
                  : isEdit
                  ? 'Save Changes'
                  : 'Create Lead Record'}
              </button>
            </div>
          </form>
        )}
      </div>
    </AppShell>
  );
}
