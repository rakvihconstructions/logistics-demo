'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { UserPlus, Building2, User, ArrowRight } from 'lucide-react';
import { PublicNavbar } from '@/components/PublicNavbar';
import { PublicFooter } from '@/components/PublicFooter';
import { useLogistics } from '@/context/LogisticsContext';

export default function RegisterPage() {
  const router = useRouter();
  const { registerCustomer } = useLogistics();
  const [accountType, setAccountType] = useState<'Individual' | 'Business'>('Individual');
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 4) {
      setError('Please enter a password of at least 4 characters.');
      return;
    }
    const res = registerCustomer({
      name,
      email,
      password,
      phone,
      accountType,
      companyName: accountType === 'Business' ? companyName : undefined,
    });
    if (!res.ok) {
      setError(res.error || 'Could not create account.');
      return;
    }
    router.push('/customer');
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-navy focus:outline-none focus:ring-2 focus:ring-brand-orange/30 focus:border-brand-orange';

  return (
    <div className="min-h-screen flex flex-col bg-brand-bg">
      <PublicNavbar />

      <main className="flex-1 flex items-center justify-center px-4 py-7 sm:py-8">
        <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-card p-5 sm:p-6">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-orange-light text-brand-orange text-xs font-bold">
            <UserPlus className="w-3.5 h-3.5" />
            Customer Registration
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-navy">Create Your Demo Logistics Account</h1>
          <p className="text-xs text-slate-500 mt-1">
            Register in seconds to book shipments, save addresses, and manage invoices in the Customer Portal.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setAccountType('Individual')}
              className={`p-3 rounded-xl border-2 flex items-center justify-center gap-2 text-xs font-bold transition ${
                accountType === 'Individual'
                  ? 'border-brand-orange bg-brand-orange-light/40 text-navy'
                  : 'border-slate-200 text-slate-500'
              }`}
            >
              <User className="w-4 h-4" /> Individual
            </button>
            <button
              type="button"
              onClick={() => setAccountType('Business')}
              className={`p-3 rounded-xl border-2 flex items-center justify-center gap-2 text-xs font-bold transition ${
                accountType === 'Business'
                  ? 'border-brand-orange bg-brand-orange-light/40 text-navy'
                  : 'border-slate-200 text-slate-500'
              }`}
            >
              <Building2 className="w-4 h-4" /> Business Account
            </button>
          </div>

          {error && (
            <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name *</label>
              <input required className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Meera Krishnan" />
            </div>
            {accountType === 'Business' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Company Name *</label>
                <input required className={inputClass} value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="e.g. Southern Tech Exports" />
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Email *</label>
                <input type="email" required className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Phone *</label>
                <input required className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98400 00000" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Demo Password *</label>
              <input type="password" required className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 4 characters" />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-bold transition"
            >
              Create Account &amp; Enter Portal <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-600">
            Already have a demo account?{' '}
            <Link href="/login" className="font-bold text-brand-orange hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
