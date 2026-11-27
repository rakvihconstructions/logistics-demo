'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowRight,
  ChevronDown,
  Menu,
  X,
  User,
  Zap,
  Building2,
  Boxes,
  Package,
  LogOut,
} from 'lucide-react';
import { Logo } from './Logo';
import { useLogistics } from '@/context/LogisticsContext';
import { UserRole } from '@/types/logistics';

const SERVICE_LINKS = [
  { href: '/services/domestic-courier', label: 'Domestic Courier', desc: 'Nationwide parcel delivery', icon: Package },
  { href: '/services/express-delivery', label: 'Express Delivery', desc: 'Priority 1–2 day shipping', icon: Zap },
  { href: '/services/business-shipping', label: 'Business Shipping', desc: 'B2B accounts & scheduled pickups', icon: Building2 },
  { href: '/services/bulk-delivery', label: 'Bulk Delivery', desc: 'Multi-box & freight consignments', icon: Boxes },
];

export function PublicNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { currentUser, logout } = useLogistics();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);

  const getRoleDashboard = (role: UserRole) => {
    const map: Record<UserRole, string> = {
      admin: '/admin',
      dispatcher: '/dispatcher',
      driver: '/driver',
      customer: '/customer',
    };
    return map[role];
  };

  const navLinkClass = (active: boolean) =>
    `relative py-2 text-sm font-medium transition-colors ${
      active
        ? 'text-brand-orange after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-brand-orange after:rounded-full'
        : 'text-slate-200 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-navy-900/95 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-[72px] flex items-center justify-between gap-4">
          <Link href="/" className="shrink-0" onClick={() => setMobileOpen(false)}>
            <Logo variant="light" />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-6">
            <Link href="/" className={navLinkClass(pathname === '/')}>
              Home
            </Link>

            {/* Services Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setServicesOpen(true)}
              onMouseLeave={() => setServicesOpen(false)}
            >
              <button
                onClick={() => setServicesOpen((v) => !v)}
                className={`inline-flex items-center gap-1 ${navLinkClass(pathname.startsWith('/services'))}`}
              >
                Services
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {servicesOpen && (
                <div className="absolute left-0 top-full pt-2 w-72">
                  <div className="bg-white rounded-2xl shadow-card-hover border border-slate-200 p-2">
                    {SERVICE_LINKS.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setServicesOpen(false)}
                        className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-brand-surface transition"
                      >
                        <div className="p-2 rounded-lg bg-brand-orange-light text-brand-orange shrink-0">
                          <item.icon className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-navy">{item.label}</div>
                          <div className="text-xs text-slate-500">{item.desc}</div>
                        </div>
                      </Link>
                    ))}
                    <div className="border-t border-slate-100 mt-1 pt-1">
                      <Link
                        href="/services"
                        onClick={() => setServicesOpen(false)}
                        className="flex items-center justify-between px-3 py-2 text-xs font-semibold text-brand-orange hover:bg-brand-orange-light/50 rounded-lg transition"
                      >
                        View All Logistics Services
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Link href="/about" className={navLinkClass(pathname === '/about')}>
              About
            </Link>
            <Link href="/track" className={navLinkClass(pathname === '/track')}>
              Track Shipment
            </Link>
            <Link href="/pricing" className={navLinkClass(pathname === '/pricing')}>
              Pricing
            </Link>
            <Link href="/contact" className={navLinkClass(pathname === '/contact')}>
              Contact
            </Link>

          </nav>

          {/* Desktop Action Buttons */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            {currentUser ? (
              <div className="flex items-center gap-2">
                <Link
                  href={getRoleDashboard(currentUser.role)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/25 bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition"
                >
                  <User className="w-4 h-4 text-brand-orange" />
                  <span className="max-w-[110px] truncate">{currentUser.name.split(' ')[0]}</span>
                </Link>
                <button
                  onClick={logout}
                  className="p-2 rounded-full text-slate-300 hover:text-white hover:bg-white/10 transition"
                  title="Log out"
                  aria-label="Log out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/30 bg-white/5 hover:bg-white/15 text-white text-sm font-medium transition"
              >
                <User className="w-4 h-4" />
                Login
              </Link>
            )}
            <Link
              href="/book"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-semibold shadow-sm transition"
            >
              Book Shipment
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg text-white hover:bg-white/10 transition"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-navy-900 border-t border-white/10 px-4 pt-3 pb-6 space-y-4 max-h-[82vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2.5 rounded-xl text-sm font-medium text-white bg-white/5 hover:bg-white/10"
            >
              Home
            </Link>
            <Link
              href="/about"
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2.5 rounded-xl text-sm font-medium text-white bg-white/5 hover:bg-white/10"
            >
              About Us
            </Link>
            <Link
              href="/services"
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2.5 rounded-xl text-sm font-medium text-white bg-white/5 hover:bg-white/10"
            >
              Services
            </Link>
            <Link
              href="/pricing"
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2.5 rounded-xl text-sm font-medium text-white bg-white/5 hover:bg-white/10"
            >
              Pricing
            </Link>
            <Link
              href="/track"
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2.5 rounded-xl text-sm font-medium text-white bg-white/5 hover:bg-white/10"
            >
              Track Shipment
            </Link>
            <Link
              href="/contact"
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2.5 rounded-xl text-sm font-medium text-white bg-white/5 hover:bg-white/10"
            >
              Contact
            </Link>
          </div>

          <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row gap-2.5">
            {currentUser ? (
              <Link
                href={getRoleDashboard(currentUser.role)}
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center px-4 py-2.5 rounded-xl border border-white/25 text-white text-sm font-semibold"
              >
                Open My Portal ({currentUser.name.split(' ')[0]})
              </Link>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center px-4 py-2.5 rounded-xl border border-white/25 text-white text-sm font-semibold"
              >
                Login / Register
              </Link>
            )}
            <Link
              href="/book"
              onClick={() => setMobileOpen(false)}
              className="flex-1 text-center px-4 py-2.5 rounded-xl bg-brand-orange text-white text-sm font-semibold"
            >
              Book Shipment →
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
