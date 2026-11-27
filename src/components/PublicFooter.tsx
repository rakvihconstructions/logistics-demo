'use client';

import React from 'react';
import Link from 'next/link';
import { Mail, Phone, MapPin, ShieldCheck, ArrowUpRight } from 'lucide-react';
import { Logo } from './Logo';
import { useLogistics } from '@/context/LogisticsContext';

export function PublicFooter() {
  const { settings } = useLogistics();

  return (
    <footer className="bg-navy-900 text-slate-300 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-9">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          <div>
            <Logo variant="light" />
            <p className="mt-3 text-sm text-slate-400 leading-relaxed">
              End-to-end domestic courier, express air &amp; surface shipping, business fulfillment, and bulk freight from Bangalore across 100+ Indian cities.
            </p>
            <div className="mt-3.5 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-slate-300">
              <ShieldCheck className="w-4 h-4 text-brand-orange" />
              Frontend Interactive Demo System
            </div>
          </div>

          <div>
            <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-3">Services</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/services/domestic-courier" className="hover:text-brand-orange transition">Domestic Courier</Link></li>
              <li><Link href="/services/express-delivery" className="hover:text-brand-orange transition">Express Delivery</Link></li>
              <li><Link href="/services/business-shipping" className="hover:text-brand-orange transition">Business Shipping</Link></li>
              <li><Link href="/services/bulk-delivery" className="hover:text-brand-orange transition">Bulk Delivery</Link></li>
              <li><Link href="/pricing" className="hover:text-brand-orange transition">Rates &amp; Calculator</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-3">Operations Portals</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/customer" className="inline-flex items-center gap-1 hover:text-brand-orange transition">
                  Customer Portal <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </li>
              <li>
                <Link href="/dispatcher" className="inline-flex items-center gap-1 hover:text-brand-orange transition">
                  Dispatcher Operations <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </li>
              <li>
                <Link href="/driver" className="inline-flex items-center gap-1 hover:text-brand-orange transition">
                  Delivery Partner App <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-3">Contact &amp; HQ</h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
                <span>{settings.headquarters}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-brand-orange shrink-0" />
                <span>{settings.supportPhone}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-brand-orange shrink-0" />
                <span>{settings.supportEmail}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-7 pt-5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} {settings.companyName}. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/about" className="hover:text-white transition">About</Link>
            <Link href="/track" className="hover:text-white transition">Track</Link>
            <Link href="/book" className="hover:text-white transition">Book</Link>
            <Link href="/contact" className="hover:text-white transition">Support</Link>
          </div>
          <p className="text-xs text-slate-400">
            Designed &amp; Developed by :-{' '}
            <a
              href="https://www.rakvih.in"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-yellow-400 transition-all duration-300 hover:text-yellow-300 hover:[text-shadow:0_0_12px_rgba(250,204,21,0.95),0_0_24px_rgba(250,204,21,0.65)]"
            >
              Rakvih
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
