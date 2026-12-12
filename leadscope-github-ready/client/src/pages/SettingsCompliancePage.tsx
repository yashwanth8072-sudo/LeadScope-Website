import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Lock,
  ShieldCheck,
  UploadCloud,
  Users,
} from 'lucide-react';
import AppShell, { UserAvatar } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import type { User, UserRole } from '../types';

const SAMPLE_IMPORT_JSON = JSON.stringify(
  [
    {
      businessName: 'PulseGrid Robotics (Imported Sample)',
      website: 'https://www.pulsegrid-sample.ai',
      industry: 'Industrial Automation',
      location: 'Munich, Germany',
      description:
        'Warehouse robotics telemetry software seeking modern operator UI and predictive maintenance AI dashboards.',
      publicEmail: 'info@pulsegrid-sample.ai',
      discoveryOrigin: 'Robotics Trade Directory',
      sourceUrl: 'https://trade-directory-sample.eu/pulsegrid',
      serviceSlugs: ['ui-ux-design', 'ai-solutions'],
    },
  ],
  null,
  2
);

export default function SettingsCompliancePage() {
  const { user } = useAuth();
  const isReviewer = user?.role === 'REVIEWER';

  const [users, setUsers] = useState<User[]>([]);
  const [importJson, setImportJson] = useState(SAMPLE_IMPORT_JSON);
  const [importMsg, setImportMsg] = useState('');
  const [importErr, setImportErr] = useState('');
  const [importing, setImporting] = useState(false);

  const loadUsers = () => {
    api
      .getUsers()
      .then((res) => setUsers(res.users))
      .catch(() => {});
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleRoleToggle = async (targetUser: User) => {
    if (!isReviewer || targetUser.id === user?.id) return;
    const nextRole: UserRole =
      targetUser.role === 'REVIEWER' ? 'RESEARCHER' : 'REVIEWER';
    await api.updateUserRole(targetUser.id, nextRole);
    loadUsers();
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setImportMsg('');
    setImportErr('');
    setImporting(true);
    try {
      const parsed = JSON.parse(importJson);
      const records = Array.isArray(parsed) ? parsed : [parsed];
      const res = await api.importLeads(records);
      setImportMsg(
        `Imported ${res.importedCount} lead(s) into Unverified Queue. Skipped ${res.skippedDuplicates.length} duplicate(s).`
      );
    } catch (err: any) {
      setImportErr(
        err?.message || 'Invalid JSON or missing mandatory sourceUrl / discoveryOrigin.'
      );
    } finally {
      setImporting(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#181614]">
            Team, Permissions &amp; Compliance
          </h1>
          <p className="text-xs text-slate-500">
            Manage role-based permissions, review ethical boundaries, and perform source-attributed imports.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Team Directory & Role Scopes */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#2563EB]" />
                <h2 className="font-display text-base font-semibold text-[#181614]">
                  Workspace Members &amp; Role Scopes
                </h2>
              </div>
              <span className="text-[11px] text-slate-500">
                {users.length} active accounts
              </span>
            </div>

            <div className="space-y-2.5">
              {users.map((member) => (
                <div
                  key={member.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/70 bg-slate-50/50 px-4 py-3 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <UserAvatar
                      name={member.name}
                      color={member.avatarColor}
                      size="md"
                    />
                    <div>
                      <div className="font-semibold text-[#181614]">
                        {member.name}{' '}
                        {member.id === user?.id && (
                          <span className="ml-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] text-[#2563EB]">
                            You
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {member.title} · {member.email}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        member.role === 'REVIEWER'
                          ? 'bg-[#181614] text-white'
                          : 'bg-blue-50 text-[#2563EB]'
                      }`}
                    >
                      {member.role === 'REVIEWER'
                        ? 'Reviewer / Admin'
                        : 'Researcher'}
                    </span>

                    {isReviewer && member.id !== user?.id && (
                      <button
                        type="button"
                        onClick={() => handleRoleToggle(member)}
                        className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-[#2563EB] hover:text-[#2563EB]"
                      >
                        Switch Role
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Role Matrix */}
            <div className="grid gap-3 pt-2 sm:grid-cols-2 text-xs">
              <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-4 space-y-1.5">
                <div className="font-semibold text-[#181614]">
                  Researcher / Contributor
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Can discover and add leads, attach public source URLs, tag BASIXERA TECH services, update outreach stages, and flag verification notes.
                </p>
              </div>
              <div className="rounded-xl border border-[#181614] bg-[#181614] p-4 text-white space-y-1.5">
                <div className="font-semibold">Reviewer / Admin</div>
                <p className="text-[11px] text-zinc-300 leading-relaxed">
                  Full researcher permissions plus Verification Gate sign-off, source verification, flag resolution, soft-archiving, and team role management.
                </p>
              </div>
            </div>
          </div>

          {/* Ethical & Compliance Charter */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl border border-slate-200/80 bg-[#141210] p-6 text-white space-y-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-blue-400" />
                <h2 className="font-display text-base font-semibold">
                  BASIXERA TECH Compliance Charter
                </h2>
              </div>

              <div className="space-y-3 text-xs">
                <div className="rounded-xl bg-white/8 p-3.5 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Permitted Discovery</span>
                  </div>
                  <p className="text-zinc-300 leading-relaxed">
                    Responsible manual research and structured imports using publicly listed business info, retaining source URLs and undergoing mandatory review.
                  </p>
                </div>

                <div className="rounded-xl bg-white/8 p-3.5 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-semibold text-amber-300">
                    <Lock className="h-3.5 w-3.5" />
                    <span>Strictly Prohibited</span>
                  </div>
                  <ul className="space-y-1 text-zinc-300 list-disc pl-4">
                    <li>Collecting private personal information</li>
                    <li>Sending unsolicited bulk messages</li>
                    <li>Bypassing website access restrictions</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Source-Attributed Compliant Import */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <UploadCloud className="h-4 w-4 text-[#2563EB]" />
                  <h2 className="font-display text-sm font-semibold text-[#181614]">
                    Compliant Batch Import
                  </h2>
                </div>
                <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                  Enforces Unverified Gate
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Imported records must include <code className="text-[#181614]">discoveryOrigin</code> and{' '}
                <code className="text-[#181614]">sourceUrl</code> and automatically enter the Review Queue as Unverified.
              </p>

              {importMsg && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                  {importMsg}
                </div>
              )}
              {importErr && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {importErr}
                </div>
              )}

              <form onSubmit={handleImport} className="space-y-2.5">
                <textarea
                  rows={6}
                  value={importJson}
                  onChange={(e) => setImportJson(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] text-[#181614] outline-none focus:border-[#2563EB]"
                />
                <button
                  type="submit"
                  disabled={importing}
                  className="w-full rounded-full bg-[#181614] py-2 text-xs font-semibold text-white hover:bg-black disabled:opacity-60"
                >
                  {importing ? 'Importing...' : 'Import with Source Attribution'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
