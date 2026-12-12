import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/BrandLogo';
import PurpleBlueWaveBackdrop from '../components/PurpleBlueWaveBackdrop';

export default function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [title, setTitle] = useState('B2B Market Researcher');
  const [email, setEmail] = useState('diane.cruz@basixera.tech');
  const [password, setPassword] = useState('reviewer123');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register({ name, email, password, title });
      }
      navigate('/dashboard');
    } catch (err: any) {
      setError(err?.message || 'Authentication failed. Please check credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (role: 'REVIEWER' | 'RESEARCHER') => {
    setMode('login');
    setError('');
    if (role === 'REVIEWER') {
      setEmail('diane.cruz@basixera.tech');
      setPassword('reviewer123');
    } else {
      setEmail('harris.whitaker@basixera.tech');
      setPassword('researcher123');
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#050508] px-4 py-24 sm:px-6 flex items-center justify-center">
      {/* Black backdrop with blurred purple-blue diagonal wave */}
      <PurpleBlueWaveBackdrop variant="full" />

      {/* Larger Centered Sign-In to LeadScope Card (~1 inch top/bottom margin) */}
      <div className="relative z-10 flex min-h-[820px] w-full max-w-[640px] flex-col justify-between rounded-[32px] border border-purple-400/25 bg-white p-10 sm:p-14 shadow-2xl">
        <div className="space-y-8">
          {/* Brand Header */}
          <div className="flex items-center gap-3.5">
            <BrandLogo size="md" />
            <div>
              <div className="font-leadscope text-2xl font-normal leading-none text-[#181614]">
                LeadScope
              </div>
              <div className="mt-1 text-[10px] font-semibold tracking-widest text-slate-500 uppercase">
                BASIXERA TECH
              </div>
            </div>
          </div>

          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#181614]">
              {mode === 'login' ? 'Sign in to LeadScope' : 'Create researcher account'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              {mode === 'login'
                ? 'Access your pipeline, verification queue, and analytics.'
                : 'New accounts start with Contributor / Researcher permissions.'}
            </p>
          </div>

          {/* Sign In / Register Toggles with border */}
          <div className="grid grid-cols-2 gap-1 rounded-full border border-slate-300 bg-slate-100/90 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`rounded-full border py-2.5 text-xs font-semibold transition-all ${
                mode === 'login'
                  ? 'border-[#181614] bg-[#181614] text-white shadow-sm ring-2 ring-[#2563EB]/20'
                  : 'border-slate-300 bg-white/70 text-slate-700 hover:border-slate-400 hover:text-[#181614]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
                setEmail('');
                setPassword('');
              }}
              className={`rounded-full border py-2.5 text-xs font-semibold transition-all ${
                mode === 'register'
                  ? 'border-[#181614] bg-[#181614] text-white shadow-sm ring-2 ring-[#2563EB]/20'
                  : 'border-transparent text-slate-600 hover:text-[#181614]'
              }`}
            >
              Register
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
            >
              {error}
            </div>
          )}

          {/* Email & Password Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
          {mode === 'register' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="login-name"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Full Name
                </label>
                <input
                  id="login-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-[#181614] outline-none transition focus:border-[#2563EB] focus:bg-white"
                />
              </div>
              <div>
                <label
                  htmlFor="login-title"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Team Title
                </label>
                <input
                  id="login-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Lead Researcher"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-[#181614] outline-none transition focus:border-[#2563EB] focus:bg-white"
                />
              </div>
            </div>
          )}

            <div>
              <label
                htmlFor="login-email"
                className="mb-2 block text-xs font-semibold text-slate-700"
              >
                Work Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@basixera.tech"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5 text-sm text-[#181614] outline-none transition focus:border-[#2563EB] focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-2 block text-xs font-semibold text-slate-700"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                minLength={4}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5 text-sm text-[#181614] outline-none transition focus:border-[#2563EB] focus:bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#181614] px-6 py-4 text-sm font-semibold text-white transition hover:bg-black disabled:opacity-60"
            >
              <span>
                {submitting
                  ? 'Authenticating...'
                  : mode === 'login'
                  ? 'Enter LeadScope Workspace'
                  : 'Create Account & Continue'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* Demo Accounts at Bottom */}
        <div className="mt-8 rounded-2xl border border-slate-200/80 bg-[#F7F8FA] p-5 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <UserCheck className="h-3.5 w-3.5 text-[#2563EB]" />
            Demo Accounts (Test Role-Based Permissions)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => fillDemo('REVIEWER')}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left transition hover:border-[#2563EB]"
            >
              <div className="text-xs font-semibold text-[#181614]">Diane Cruz</div>
              <div className="text-[11px] text-[#2563EB] font-medium">
                Reviewer / Admin
              </div>
            </button>
            <button
              type="button"
              onClick={() => fillDemo('RESEARCHER')}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left transition hover:border-[#2563EB]"
            >
              <div className="text-xs font-semibold text-[#181614]">
                Harris Whitaker
              </div>
              <div className="text-[11px] text-slate-500 font-medium">Researcher</div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
