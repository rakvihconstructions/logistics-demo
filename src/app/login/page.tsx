'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Shield, LayoutDashboard, Smartphone, User, ArrowRight, Lock, Info } from 'lucide-react';
import { PublicNavbar } from '@/components/PublicNavbar';
import { PublicFooter } from '@/components/PublicFooter';
import { useLogistics } from '@/context/LogisticsContext';
import { UserRole } from '@/types/logistics';

const ROLE_CARDS: {
  role: UserRole;
  title: string;
  email: string;
  href: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    role: 'customer',
    title: 'Customer Portal',
    email: 'customer@demologistics.demo',
    href: '/customer',
    desc: 'Book shipments, pay, track & download invoices',
    icon: User,
  },
  {
    role: 'dispatcher',
    title: 'Dispatcher Panel',
    email: 'dispatcher@demologistics.demo',
    href: '/dispatcher',
    desc: 'Assign & reassign drivers, monitor active routes',
    icon: LayoutDashboard,
  },
  {
    role: 'driver',
    title: 'Delivery Partner App',
    email: 'driver@demologistics.demo',
    href: '/driver',
    desc: 'Mobile pickup scan, OTP verification & POD upload',
    icon: Smartphone,
  },
];

// Only allow same-site relative paths (blocks open redirects like //evil.com)
function safeRedirect(value: string | null): string | null {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return null;
  return value;
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-slate-500">Loading sign in...</div>}>
      <LoginContent />
    </Suspense>
  );
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = safeRedirect(searchParams.get('redirect'));
  const { login, loginAsRole } = useLogistics();
  const [email, setEmail] = useState('customer@demologistics.demo');
  const [password, setPassword] = useState('demo123');
  const [error, setError] = useState('');

  const routeForRole = (role: UserRole) =>
    ROLE_CARDS.find((r) => r.role === role)?.href || '/customer';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    // Admin accounts can only sign in at /admin-login
    const res = login(email, password, ['customer', 'dispatcher', 'driver']);
    if (!res.ok || !res.user) {
      setError(res.error || 'Login failed');
      return;
    }
    router.push(redirectTo || routeForRole(res.user.role));
  };

  const handleQuickRole = (role: UserRole, href: string) => {
    loginAsRole(role);
    router.push(redirectTo || href);
  };

  return (
    <div className="min-h-screen flex flex-col bg-brand-bg">
      <PublicNavbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Login Form */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-card p-5 sm:p-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-orange-light text-brand-orange text-xs font-bold">
              <Lock className="w-3.5 h-3.5" />
              Frontend Demo Login
            </span>
            <h1 className="mt-3 text-2xl font-extrabold text-navy">Sign In to Demo Logistics</h1>
            <p className="text-xs text-slate-500 mt-1">
              Use any demo account credentials (password: <code className="font-mono font-bold text-navy">demo123</code>) or pick a role on the right.
            </p>

            {redirectTo?.startsWith('/track') && (
              <div className="mt-4 p-3 rounded-xl bg-brand-orange-light border border-orange-200 text-xs font-medium text-navy">
                Please sign in to continue to shipment tracking.
              </div>
            )}

            {error && (
              <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-brand-orange/30 focus:border-brand-orange"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-brand-orange/30 focus:border-brand-orange"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-bold transition"
              >
                Sign In <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-5 pt-5 border-t border-slate-100 text-center text-xs text-slate-600">
              New customer?{' '}
              <Link href="/register" className="font-bold text-brand-orange hover:underline">
                Create a Demo Account
              </Link>
            </div>

            <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2 text-[11px] text-slate-500">
              <Info className="w-4 h-4 text-navy shrink-0 mt-0.5" />
              <span>
                This is a frontend-only demo using browser localStorage for session state — not production authentication.
              </span>
            </div>
          </div>

          {/* Instant Role Selector */}
          <div className="lg:col-span-7 space-y-4">
            <div>
              <h2 className="text-xl font-extrabold text-navy">One-Click Demo Role Access</h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Jump directly into any portal to test the complete customer-to-delivery workflow.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {ROLE_CARDS.map((card) => (
                <button
                  key={card.role}
                  onClick={() => handleQuickRole(card.role, card.href)}
                  className="text-left bg-white rounded-2xl p-5 border border-slate-200 shadow-card hover:shadow-card-hover hover:border-brand-orange transition group"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-navy text-brand-orange flex items-center justify-center group-hover:bg-brand-orange group-hover:text-white transition">
                      <card.icon className="w-5 h-5" />
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-brand-orange group-hover:translate-x-1 transition" />
                  </div>
                  <h3 className="mt-3.5 font-bold text-navy text-base">{card.title}</h3>
                  <p className="text-xs text-slate-500 mt-1">{card.desc}</p>
                  <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] font-mono text-slate-500">
                    {card.email} / demo123
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
