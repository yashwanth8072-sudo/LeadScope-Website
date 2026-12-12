import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  CheckSquare,
  Code2,
  Cpu,
  Globe,
  Home,
  LogOut,
  Menu,
  Palette,
  Plus,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import type { User } from '../types';
import BrandLogo from './BrandLogo';
import PurpleBlueWaveBackdrop from './PurpleBlueWaveBackdrop';

interface AppShellProps {
  children: React.ReactNode;
  pendingReviewCount?: number;
}

const SERVICE_TRACKS = [
  { slug: 'website-development', label: 'Website Dev', icon: Globe },
  { slug: 'ui-ux-design', label: 'UI/UX Design', icon: Palette },
  { slug: 'software-development', label: 'Software Dev', icon: Code2 },
  { slug: 'ai-solutions', label: 'AI Solutions', icon: Cpu },
];

export function UserAvatar({
  name,
  color = '#2563EB',
  size = 'md',
}: {
  name: string;
  color?: string;
  size?: 'xs' | 'sm' | 'md';
}) {
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const sizeClasses =
    size === 'xs'
      ? 'h-6 w-6 text-[10px]'
      : size === 'sm'
      ? 'h-7 w-7 text-[11px]'
      : 'h-9 w-9 text-xs';

  return (
    <span
      className={`${sizeClasses} inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-white/15`}
      style={{ backgroundColor: color }}
      title={name}
    >
      {initials}
    </span>
  );
}

export default function AppShell({ children, pendingReviewCount }: AppShellProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [members, setMembers] = useState<User[]>([]);
  const [fetchedQueueCount, setFetchedQueueCount] = useState<number>(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    api
      .getUsers()
      .then((res) => setMembers(res.users.slice(0, 4)))
      .catch(() => {});
    if (pendingReviewCount === undefined) {
      api
        .getAnalyticsOverview()
        .then((ov) => setFetchedQueueCount(ov.summary.unverifiedLeads))
        .catch(() => {});
    }
  }, [pendingReviewCount]);

  const badgeCount =
    pendingReviewCount !== undefined ? pendingReviewCount : fetchedQueueCount;

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: Home },
    { to: '/review', label: 'Review Queue', icon: CheckSquare, badge: badgeCount },
    { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/leads', label: 'Leads', icon: Users },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex h-full min-h-0 flex-col justify-between px-4 py-5 text-white">
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto pr-1">
        {/* Brand Header matching Elevio template */}
        <div className="flex items-center justify-between px-2">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2.5 text-left"
          >
            <BrandLogo size="sm" />
            <div>
              <div className="font-leadscope text-2xl font-normal leading-none text-white">
                LeadScope
              </div>
              <div className="mt-1 text-[10px] font-medium tracking-wider text-zinc-400 uppercase">
                BASIXERA TECH
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Primary Navigation */}
        <nav className="space-y-1" aria-label="Main Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-white/12 text-white'
                      : 'text-zinc-400 hover:bg-white/6 hover:text-zinc-100'
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-[18px] w-[18px] opacity-90" />
                  <span>{item.label}</span>
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="rounded-full bg-[#2563EB] px-2 py-0.5 text-[11px] font-semibold text-white">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Members Section matching template */}
        <div className="border-t border-white/10 pt-5">
          <div className="mb-3 flex items-center justify-between px-2">
            <span className="text-xs font-medium text-zinc-400">Members</span>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                navigate('/settings');
              }}
              className="rounded-md p-1 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
              title="View team & permissions"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-2.5">
            {members.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  navigate(`/leads?assignedToId=${m.id}`);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1 text-left transition-colors hover:bg-white/6"
              >
                <UserAvatar name={m.name} color={m.avatarColor} size="sm" />
                <div className="min-w-0">
                  <div className="truncate text-xs font-medium text-zinc-100">{m.name}</div>
                  <div className="truncate text-[11px] text-zinc-400">{m.title}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Service Tracks Section matching template Projects + */}
        <div className="border-t border-white/10 pt-5">
          <div className="mb-3 flex items-center justify-between px-2">
            <span className="text-xs font-medium text-zinc-400">Service Tracks</span>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                navigate('/leads/new');
              }}
              className="rounded-md p-1 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
              title="Add lead to track"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-1.5">
            {SERVICE_TRACKS.map((track) => {
              const Icon = track.icon;
              return (
                <button
                  key={track.slug}
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate(`/leads?serviceTag=${track.slug}`);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left text-xs font-medium text-zinc-200 transition-colors hover:bg-white/8"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-zinc-200">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="truncate">{track.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Authenticated User Bar matching Diane Cruz footer (always pinned in view) */}
      {user && (
        <div className="mt-4 flex shrink-0 items-center justify-between border-t border-white/15 pt-4 px-1">
          <div className="flex min-w-0 items-center gap-2.5">
            <UserAvatar name={user.name} color={user.avatarColor} size="sm" />
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-white">{user.name}</div>
              <div className="truncate text-[10px] font-medium text-blue-300">
                {user.role === 'REVIEWER' ? 'Reviewer / Admin' : 'Researcher'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/10 px-2 py-1.5 text-[11px] font-medium text-zinc-100 transition-colors hover:bg-white/20 hover:text-white"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Logout</span>
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#050508] lg:flex lg:items-start lg:p-3">
      {/* Black + blurred purple-blue diagonal wave backdrop matching Login page */}
      <PurpleBlueWaveBackdrop variant="sidebar" />

      {/* Mobile Header */}
      <div className="relative z-10 flex items-center justify-between bg-transparent px-4 py-3 text-white lg:hidden">
        <div className="flex items-center gap-2.5">
          <BrandLogo size="sm" />
          <span className="font-leadscope text-xl font-normal">LeadScope</span>
        </div>
        <div className="flex items-center gap-1.5">
          {user && (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-medium text-zinc-100 hover:bg-white/20"
              aria-label="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 text-zinc-300 hover:bg-white/10"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-64 flex-col overflow-hidden bg-[#050508]">
            <PurpleBlueWaveBackdrop variant="sidebar" />
            <div className="relative z-10 h-full">{sidebarContent}</div>
          </aside>
        </div>
      )}

      {/* Desktop Sticky Viewport-Pinned Sidebar */}
      <aside className="relative z-10 hidden lg:sticky lg:top-3 lg:flex lg:h-[calc(100vh-24px)] lg:w-[240px] lg:shrink-0 lg:flex-col">
        {sidebarContent}
      </aside>

      {/* Main Paper-Textured Workspace Canvas matching reference image */}
      <main
        className="relative z-10 min-h-[calc(100vh-56px)] flex-1 overflow-x-hidden bg-[#F3F0E9] p-4 sm:p-6 lg:min-h-[calc(100vh-24px)] lg:rounded-[26px] lg:p-7"
        style={{
          backgroundImage: "url('/textures/paper-bg.jpg')",
          backgroundSize: '560px auto',
          backgroundRepeat: 'repeat',
        }}
      >
        <div className="relative z-10">{children}</div>
      </main>
    </div>
  );
}
