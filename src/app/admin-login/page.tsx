'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, Shield } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { useLogistics } from '@/context/LogisticsContext';

export default function AdminLoginPage() {
  const router = useRouter();
  const { hydrated, currentUser, login } = useLogistics();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (hydrated && currentUser?.role === 'admin') {
      router.replace('/admin');
    }
  }, [hydrated, currentUser, router]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const result = login(email, password, ['admin']);
    if (!result.ok || !result.user) {
      setError('Invalid admin ID or password.');
      return;
    }

    router.push('/admin');
  };

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-navy-900 flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-4 border-brand-orange/30 border-t-brand-orange animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-navy-900 dotted-map-bg flex flex-col">
      <header className="max-w-6xl w-full mx-auto px-4 sm:px-6 flex items-center justify-between py-5">
        <Link href="/">
          <Logo variant="light" />
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/15 text-xs font-semibold text-white border border-white/15 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Public Website
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-2xl p-6 sm:p-8">
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 rounded-2xl bg-navy text-brand-orange flex items-center justify-center">
              <Shield className="w-6 h-6" />
            </div>
            <span className="px-3 py-1 rounded-full bg-brand-orange-light text-brand-orange text-xs font-bold">
              Administrator Access
            </span>
          </div>

          <h1 className="mt-5 text-2xl font-extrabold text-navy">Admin Sign In</h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Enter your administrator credentials to open the Admin Portal.
          </p>

          {error && (
            <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-bold text-navy mb-1.5">Admin ID</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Enter admin ID"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-brand-orange/30 focus:border-brand-orange"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-navy mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter password"
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-brand-orange/30 focus:border-brand-orange"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-navy hover:bg-navy-700 text-white text-sm font-bold transition"
            >
              Sign In
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </main>

    </div>
  );
}
