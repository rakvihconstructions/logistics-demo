'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Lock,
  Mail,
  Zap,
  Shield,
  LayoutDashboard,
  Smartphone,
  User,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Logo } from './Logo';
import { useLogistics } from '@/context/LogisticsContext';
import { UserRole } from '@/types/logistics';

interface PortalMeta {
  title: string;
  subtitle: string;
  demoEmail: string;
  demoLabel: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PORTAL_META: Record<UserRole, PortalMeta> = {
  customer: {
    title: 'Customer Portal Sign In',
    subtitle: 'Book shipments, track parcels in real time, and manage your invoices.',
    demoEmail: 'customer@demologistics.demo',
    demoLabel: '1-Click Demo Customer Login',
    badge: 'Customer Access',
    icon: User,
  },
  admin: {
    title: 'Admin Control Centre',
    subtitle: 'Sign in to manage shipments, fleet, branches, finance, and company settings.',
    demoEmail: 'admin@demologistics.demo',
    demoLabel: '1-Click Demo Admin Login',
    badge: 'Administrator Access',
    icon: Shield,
  },
  dispatcher: {
    title: 'Dispatcher Operations Login',
    subtitle: 'Coordinate pickups, assign delivery partners, and monitor active routes.',
    demoEmail: 'dispatcher@demologistics.demo',
    demoLabel: '1-Click Demo Dispatcher Login',
    badge: 'Operations Dispatch',
    icon: LayoutDashboard,
  },
  driver: {
    title: 'Delivery Partner App',
    subtitle: 'Sign in to view assigned pickups, scan parcels, and complete OTP deliveries.',
    demoEmail: 'driver@demologistics.demo',
    demoLabel: '1-Click Demo Driver Login',
    badge: 'Driver Mobile App',
    icon: Smartphone,
  },
};

interface PortalLoginGateProps {
  role: UserRole;
  children: React.ReactNode;
}

export function PortalLoginGate({ role, children }: PortalLoginGateProps) {
  const { hydrated, currentUser, login, loginAsRole } = useLogistics();
  const router = useRouter();
  const meta = PORTAL_META[role];
  const Icon = meta.icon;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (role === 'admin' && hydrated && (!currentUser || currentUser.role !== 'admin')) {
      router.replace('/admin-login');
    }
  }, [role, hydrated, currentUser, router]);

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 rounded-full border-4 border-brand-orange/30 border-t-brand-orange animate-spin mx-auto" />
          <p className="text-xs font-semibold text-slate-500">Loading {meta.title}...</p>
        </div>
      </div>
    );
  }

  if (currentUser && currentUser.role === role) {
    return <>{children}</>;
  }

  if (role === 'admin') {
    return (
      <div className="min-h-screen bg-navy-900 flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-4 border-brand-orange/30 border-t-brand-orange animate-spin" />
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = login(email, password, ['customer', 'dispatcher', 'driver']);
    if (!res.ok || !res.user) {
      setError(res.error || 'Invalid email or password.');
      return;
    }
    if (res.user.role !== role) {
      setError(
        `This account belongs to the ${res.user.role.replace('_', ' ')} portal. Use ${meta.demoEmail} or the 1-Click Demo Login below.`
      );
    }
  };

  return (
    <div className="min-h-screen bg-navy-900 dotted-map-bg flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar */}
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between">
        <Link href="/">
          <Logo variant="light" />
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/15 text-xs font-semibold text-white border border-white/15 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Website
        </Link>
      </div>

      {/* Centered Login Card */}
      <div className="my-8 w-full max-w-md mx-auto">
        <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden">
          <div className="p-6 sm:p-8">
            <div className="flex items-center justify-between gap-2">
              <div className="w-12 h-12 rounded-2xl bg-navy text-brand-orange flex items-center justify-center shadow-sm">
                <Icon className="w-6 h-6" />
              </div>
              <span className="px-3 py-1 rounded-full bg-brand-orange-light text-brand-orange text-xs font-bold">
                {meta.badge}
              </span>
            </div>

            <h1 className="mt-5 text-2xl font-extrabold text-navy tracking-tight">{meta.title}</h1>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-500 leading-relaxed">{meta.subtitle}</p>

            {error && (
              <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-navy mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={meta.demoEmail}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-navy placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-orange/30 focus:border-brand-orange transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-navy mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password (demo123)"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm text-navy placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-orange/30 focus:border-brand-orange transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy"
                    aria-label="Toggle password visibility"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-navy hover:bg-navy-700 text-white text-sm font-bold shadow-sm transition"
              >
                Sign In to Portal
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {role === 'customer' && (
              <p className="mt-4 text-center text-xs text-slate-500">
                New to Demo Logistics?{' '}
                <Link href="/register" className="font-bold text-brand-orange hover:underline">
                  Create Customer Account
                </Link>
              </p>
            )}
          </div>

          {/* Bottom 1-Click Demo Login Bar */}
          <div className="px-6 sm:px-8 py-5 bg-brand-surface border-t border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold uppercase tracking-wider text-slate-500">
                Demo Quick Access
              </span>
              <span className="font-mono text-slate-500">
                {meta.demoEmail} / demo123
              </span>
            </div>

            <button
              type="button"
              onClick={() => loginAsRole(role)}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-bold shadow-sm transition"
            >
              <Zap className="w-4 h-4 fill-white" />
              {meta.demoLabel}
            </button>
          </div>
        </div>

        {/* Other Portals Quick Links */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs">
          <span className="text-slate-400">Other portals:</span>
          {(
            [
              { r: 'customer', href: '/customer', label: 'Customer' },
              { r: 'dispatcher', href: '/dispatcher', label: 'Dispatcher' },
              { r: 'driver', href: '/driver', label: 'Driver App' },
            ] as const
          )
            .filter((p) => p.r !== role)
            .map((p) => (
              <Link
                key={p.r}
                href={p.href}
                className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 font-medium transition"
              >
                {p.label}
              </Link>
            ))}
        </div>
      </div>

      <p className="text-center text-[11px] text-slate-400">
        Demo Logistics Frontend Demo • Role-based session persisted in browser localStorage
      </p>
    </div>
  );
}
