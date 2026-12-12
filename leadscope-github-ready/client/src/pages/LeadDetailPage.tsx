import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  ArrowLeft,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Flag,
  Globe,
  Link2,
  Mail,
  MapPin,
  MessageSquarePlus,
  Phone,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import AppShell, { UserAvatar } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import {
  STATUS_COLORS,
  STATUS_LABELS,
  VERIFICATION_LABELS,
  type DuplicateMatch,
  type Lead,
  type LeadStatus,
} from '../types';

const ALL_STATUSES: LeadStatus[] = [
  'NEW',
  'RESEARCHING',
  'REVIEWED',
  'CONTACTED',
  'FOLLOW_UP_REQUIRED',
  'CONVERTED',
  'NOT_RELEVANT',
];

export default function LeadDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isReviewer = user?.role === 'REVIEWER';

  const [lead, setLead] = useState<Lead | null>(null);
  const [duplicates, setDuplicates] = useState<DuplicateMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  // Add source state
  const [newOrigin, setNewOrigin] = useState('Company Website');
  const [newSourceUrl, setNewSourceUrl] = useState('');

  // Add note state
  const [newNote, setNewNote] = useState('');
  const [flagNote, setFlagNote] = useState(false);

  // Reviewer verify comment
  const [verifyComment, setVerifyComment] = useState('');

  const loadLead = async () => {
    if (!id) return;
    try {
      const res = await api.getLead(id);
      setLead(res.lead);
      setDuplicates(res.potentialDuplicates);
    } catch (err: any) {
      setError(err?.message || 'Failed to load lead details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLead();
  }, [id]);

  const handleStatusChange = async (nextStatus: LeadStatus) => {
    if (!lead) return;
    setError('');
    setActionMsg('');
    try {
      const { lead: updated } = await api.updateLeadStatus(lead.id, nextStatus);
      setLead((prev) => (prev ? { ...prev, ...updated } : updated));
      setActionMsg(`Pipeline stage updated to ${STATUS_LABELS[nextStatus]}.`);
      loadLead();
    } catch (err: any) {
      setError(err?.message || 'Could not update pipeline stage.');
    }
  };

  const handleVerifyLead = async (
    verificationStatus: 'VERIFIED' | 'NEEDS_CORRECTION'
  ) => {
    if (!lead) return;
    setError('');
    setActionMsg('');
    try {
      await api.verifyLead(lead.id, {
        verificationStatus,
        verifySources: verificationStatus === 'VERIFIED',
        markReviewed: verificationStatus === 'VERIFIED',
        comment: verifyComment,
      });
      setVerifyComment('');
      setActionMsg(
        verificationStatus === 'VERIFIED'
          ? 'Lead and tracked sources verified.'
          : 'Lead flagged as needing correction.'
      );
      loadLead();
    } catch (err: any) {
      setError(err?.message || 'Verification action failed.');
    }
  };

  const handleArchiveToggle = async () => {
    if (!lead) return;
    setError('');
    try {
      await api.archiveLead(lead.id, !lead.isArchived);
      setActionMsg(lead.isArchived ? 'Lead restored from archive.' : 'Lead soft-archived.');
      loadLead();
    } catch (err: any) {
      setError(err?.message || 'Archive action failed.');
    }
  };

  const handleAddSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead || !newSourceUrl.trim()) return;
    try {
      await api.addSource(lead.id, {
        discoveryOrigin: newOrigin,
        sourceUrl: newSourceUrl.trim(),
      });
      setNewSourceUrl('');
      setActionMsg('Source attribution added (pending verification).');
      loadLead();
    } catch (err: any) {
      setError(err?.message || 'Failed to add source.');
    }
  };

  const handleVerifySource = async (sourceId: string) => {
    if (!lead) return;
    try {
      await api.verifySource(lead.id, sourceId);
      loadLead();
    } catch (err: any) {
      setError(err?.message || 'Failed to verify source.');
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead || !newNote.trim()) return;
    try {
      await api.addNote(lead.id, {
        content: newNote.trim(),
        needsVerification: flagNote,
      });
      setNewNote('');
      setFlagNote(false);
      setActionMsg('Research note recorded.');
      loadLead();
    } catch (err: any) {
      setError(err?.message || 'Failed to add note.');
    }
  };

  const handleResolveNote = async (noteId: string) => {
    if (!lead) return;
    try {
      await api.resolveNote(lead.id, noteId);
      loadLead();
    } catch (err: any) {
      setError(err?.message || 'Failed to resolve note flag.');
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/leads')}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Leads</span>
          </button>

          {lead && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => navigate(`/leads/${lead.id}/edit`)}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit Lead</span>
              </button>

              {isReviewer && (
                <button
                  type="button"
                  onClick={handleArchiveToggle}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                    lead.isArchived
                      ? 'bg-[#2563EB] text-white hover:bg-blue-700'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-rose-50 hover:text-rose-700'
                  }`}
                >
                  {lead.isArchived ? (
                    <>
                      <ArchiveRestore className="h-3.5 w-3.5" />
                      <span>Restore Lead</span>
                    </>
                  ) : (
                    <>
                      <Archive className="h-3.5 w-3.5" />
                      <span>Soft Archive</span>
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}
        {actionMsg && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">
            {actionMsg}
          </div>
        )}

        {loading || !lead ? (
          <div className="rounded-2xl bg-white p-8 text-center text-sm text-slate-500">
            {loading ? 'Loading lead record...' : 'Lead not found.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Main Column */}
            <div className="space-y-5 lg:col-span-8">
              {/* Header Profile Card */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="font-display text-2xl font-bold text-[#181614]">
                        {lead.businessName}
                      </h1>
                      {lead.isArchived && (
                        <span className="rounded-full bg-zinc-200 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-700">
                          Archived
                        </span>
                      )}
                      {lead.isImported && (
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                          Imported Record
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <a
                        href={lead.website}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#2563EB] hover:underline"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        <span>{lead.website}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      <span>·</span>
                      <span>{lead.industry}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {lead.location}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                        STATUS_COLORS[lead.status]
                      }`}
                    >
                      {STATUS_LABELS[lead.status]}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                        lead.verificationStatus === 'VERIFIED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : lead.verificationStatus === 'NEEDS_CORRECTION'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {lead.verificationStatus === 'VERIFIED' ? (
                        <ShieldCheck className="h-3.5 w-3.5" />
                      ) : (
                        <ShieldAlert className="h-3.5 w-3.5" />
                      )}
                      {VERIFICATION_LABELS[lead.verificationStatus]}
                    </span>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-slate-700">
                  {lead.description}
                </p>

                {/* Service Categories */}
                <div className="mt-4 flex flex-wrap gap-2">
                  {lead.serviceTags.map((tag) => (
                    <span
                      key={tag.id}
                      className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#2563EB]"
                    >
                      {tag.name}
                    </span>
                  ))}
                </div>

                {/* Public Contact Channels */}
                <div className="mt-5 grid gap-3 rounded-xl bg-[#F7F8FA] p-4 sm:grid-cols-3 text-xs">
                  <div className="flex items-center gap-2 text-slate-700">
                    <Mail className="h-4 w-4 text-slate-400" />
                    <span className="truncate">
                      {lead.publicEmail || 'No public email listed'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <Phone className="h-4 w-4 text-slate-400" />
                    <span className="truncate">
                      {lead.publicPhone || 'No public phone listed'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <Link2 className="h-4 w-4 text-slate-400" />
                    {lead.linkedinUrl ? (
                      <a
                        href={lead.linkedinUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="truncate text-[#2563EB] hover:underline"
                      >
                        LinkedIn Company Profile
                      </a>
                    ) : (
                      <span>No LinkedIn listed</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Duplicate Awareness Notice */}
              {duplicates.length > 0 && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-amber-900">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    <span>Similar records exist in LeadScope:</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {duplicates.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => navigate(`/leads/${d.id}`)}
                        className="rounded-full bg-white px-3 py-1 font-medium text-amber-900 border border-amber-200 hover:border-amber-400"
                      >
                        {d.businessName} ({d.reason})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Source Tracking Panel */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-semibold text-[#181614]">
                    Source Attribution ({lead.sources.length})
                  </h2>
                  <span className="text-[11px] text-slate-500">
                    Researched {new Date(lead.researchDate).toLocaleDateString()}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {lead.sources.map((src) => (
                    <div
                      key={src.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 px-4 py-3 text-xs"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#181614]">
                            {src.discoveryOrigin}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              src.verificationStatus === 'VERIFIED'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {src.verificationStatus === 'VERIFIED'
                              ? 'Verified Source'
                              : 'Unverified'}
                          </span>
                        </div>
                        <a
                          href={src.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex max-w-full items-center gap-1 truncate text-[#2563EB] hover:underline"
                        >
                          <span className="truncate">{src.sourceUrl}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                        <div className="text-[11px] text-slate-400">
                          Added {new Date(src.researchDate).toLocaleDateString()}
                          {src.addedBy ? ` by ${src.addedBy.name}` : ''}
                        </div>
                      </div>

                      {isReviewer && src.verificationStatus !== 'VERIFIED' && (
                        <button
                          type="button"
                          onClick={() => handleVerifySource(src.id)}
                          className="rounded-full bg-[#181614] px-3 py-1 text-[11px] font-semibold text-white hover:bg-black"
                        >
                          Verify Source
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Add New Source */}
                <form
                  onSubmit={handleAddSource}
                  className="grid gap-2.5 border-t border-slate-100 pt-4 sm:grid-cols-12"
                >
                  <select
                    value={newOrigin}
                    onChange={(e) => setNewOrigin(e.target.value)}
                    className="sm:col-span-4 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-[#2563EB]"
                  >
                    <option value="Company Website">Company Website</option>
                    <option value="Search Engine">Search Engine</option>
                    <option value="LinkedIn Company Page">LinkedIn Company Page</option>
                    <option value="Business Directory">Business Directory</option>
                    <option value="Company Press Release">Company Press Release</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={newSourceUrl}
                    onChange={(e) => setNewSourceUrl(e.target.value)}
                    placeholder="https://source-url.example/..."
                    className="sm:col-span-6 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-[#2563EB]"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-2 rounded-xl bg-[#181614] px-3 py-2 text-xs font-semibold text-white hover:bg-black"
                  >
                    Add Source
                  </button>
                </form>
              </div>

              {/* Research Notes & Verification Flags */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-4">
                <h2 className="font-display text-base font-semibold text-[#181614]">
                  Research Rationale &amp; Verification Notes ({lead.notes.length})
                </h2>

                <form onSubmit={handleAddNote} className="space-y-2.5">
                  <textarea
                    rows={2}
                    required
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Document prospect rationale, technology gaps, or details requiring verification..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs outline-none focus:border-[#2563EB] focus:bg-white"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
                      <input
                        type="checkbox"
                        checked={flagNote}
                        onChange={(e) => setFlagNote(e.target.checked)}
                        className="rounded border-slate-300 text-amber-600"
                      />
                      <span>Flag this note for Reviewer verification</span>
                    </label>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#181614] px-4 py-1.5 text-xs font-semibold text-white hover:bg-black"
                    >
                      <MessageSquarePlus className="h-3.5 w-3.5" />
                      <span>Add Note</span>
                    </button>
                  </div>
                </form>

                <div className="space-y-2.5 pt-2">
                  {lead.notes.map((note) => (
                    <div
                      key={note.id}
                      className={`rounded-xl border p-4 text-xs ${
                        note.needsVerification && !note.verificationResolved
                          ? 'border-amber-200 bg-amber-50/60'
                          : 'border-slate-200/70 bg-slate-50/50'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <UserAvatar
                            name={note.author.name}
                            color={note.author.avatarColor}
                            size="xs"
                          />
                          <span className="font-semibold text-[#181614]">
                            {note.author.name}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {new Date(note.createdAt).toLocaleString()}
                          </span>
                        </div>

                        {note.needsVerification && !note.verificationResolved && (
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                              <Flag className="h-3 w-3" />
                              Needs Verification
                            </span>
                            {isReviewer && (
                              <button
                                type="button"
                                onClick={() => handleResolveNote(note.id)}
                                className="rounded-full bg-[#181614] px-2.5 py-0.5 text-[10px] font-semibold text-white hover:bg-black"
                              >
                                Resolve Flag
                              </button>
                            )}
                          </div>
                        )}

                        {note.needsVerification && note.verificationResolved && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" />
                            Verified by {note.resolvedBy?.name || 'Reviewer'}
                          </span>
                        )}
                      </div>
                      <p className="mt-2 leading-relaxed text-slate-700">{note.content}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Sidebar Column: Pipeline Stage, Verification Gate, Audit Log */}
            <div className="space-y-5 lg:col-span-4">
              {/* Pipeline Stage Selector */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-3">
                <h2 className="font-display text-sm font-semibold text-[#181614]">
                  Pipeline Stage
                </h2>
                <div className="grid grid-cols-1 gap-1.5">
                  {ALL_STATUSES.map((s) => {
                    const active = lead.status === s;
                    const disabled = s === 'REVIEWED' && !isReviewer && !active;
                    return (
                      <button
                        key={s}
                        type="button"
                        disabled={disabled}
                        onClick={() => handleStatusChange(s)}
                        className={`flex items-center justify-between rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                          active
                            ? 'bg-[#181614] text-white'
                            : disabled
                            ? 'cursor-not-allowed bg-slate-50 text-slate-300'
                            : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span>{STATUS_LABELS[s]}</span>
                        {active && <CheckCircle2 className="h-3.5 w-3.5 text-blue-400" />}
                        {disabled && <span className="text-[10px]">Reviewer only</span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Verification Gate Card */}
              <div className="rounded-2xl border border-slate-200/80 bg-[#181614] p-5 text-white shadow-lg space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-semibold">
                    Verification Gate
                  </h2>
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-blue-200">
                    {VERIFICATION_LABELS[lead.verificationStatus]}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-zinc-300">
                  All newly added or imported leads start unverified until a Reviewer confirms public source attribution and prospect fit.
                </p>

                {isReviewer ? (
                  <div className="space-y-2.5 pt-1">
                    <input
                      type="text"
                      value={verifyComment}
                      onChange={(e) => setVerifyComment(e.target.value)}
                      placeholder="Optional reviewer note..."
                      className="w-full rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-xs text-white placeholder:text-zinc-400 outline-none focus:border-blue-400"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleVerifyLead('VERIFIED')}
                        className="rounded-full bg-[#2563EB] px-3 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                      >
                        Approve &amp; Verify
                      </button>
                      <button
                        type="button"
                        onClick={() => handleVerifyLead('NEEDS_CORRECTION')}
                        className="rounded-full bg-white/10 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-white/20"
                      >
                        Flag Correction
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl bg-white/10 p-3 text-[11px] text-zinc-300">
                    Signed in as Researcher. Ask a Reviewer (e.g., Diane Cruz) to verify this lead before outreach sign-off.
                  </div>
                )}
              </div>

              {/* Audit Trail */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-3">
                <h2 className="font-display text-sm font-semibold text-[#181614]">
                  Audit Trail
                </h2>
                <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                  {(lead.activities || []).map((act) => (
                    <div key={act.id} className="flex items-start gap-2.5 text-xs">
                      <UserAvatar
                        name={act.user.name}
                        color={act.user.avatarColor}
                        size="xs"
                      />
                      <div className="min-w-0">
                        <div className="font-medium text-[#181614]">
                          {act.user.name}{' '}
                          <span className="font-normal text-slate-500">
                            · {act.action.toLowerCase().replace('_', ' ')}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600">{act.details}</div>
                        <div className="text-[10px] text-slate-400">
                          {new Date(act.createdAt).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
