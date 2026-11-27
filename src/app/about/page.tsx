'use client';

import React from 'react';
import Link from 'next/link';
import { MapPin, ShieldCheck, Truck, Users, ArrowRight } from 'lucide-react';
import { PublicNavbar } from '@/components/PublicNavbar';
import { PublicFooter } from '@/components/PublicFooter';
export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-brand-bg">
      <PublicNavbar />

      <section className="bg-navy-900 text-white py-8 sm:py-10 dotted-map-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="inline-block px-3.5 py-1 rounded-full bg-brand-orange text-white text-xs font-bold">
            About Demo Logistics
          </span>
          <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight max-w-3xl">
            Operating a Modern, Technology-Driven <span className="text-brand-orange">Logistics Network</span>
          </h1>
          <p className="mt-2.5 text-slate-300 max-w-2xl text-sm sm:text-base leading-relaxed">
            Demo Logistics is an integrated courier, express, and freight carrier headquartered in Bangalore, built to give individuals and enterprises complete visibility from doorstep collection to verified proof of delivery.
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[
            {
              icon: Truck,
              title: 'Own Fleet & Verified Partners',
              desc: 'Dedicated cargo vans, light trucks, heavy linehaul freight, and vetted last-mile two-wheelers operating under unified SLA standards.',
            },
            {
              icon: ShieldCheck,
              title: 'End-to-End Accountability',
              desc: 'Every handover from doorstep pickup through transit checkpoints to final delivery is barcode-scanned and timestamped.',
            },
            {
              icon: Users,
              title: 'Built for Businesses & Consumers',
              desc: 'Whether sending one legal envelope or scheduling daily B2B warehouse pickups, customers get live tracking and transparent billing.',
            },
          ].map((card) => (
            <div key={card.title} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-card">
              <div className="w-12 h-12 rounded-xl bg-brand-orange-light text-brand-orange flex items-center justify-center">
                <card.icon className="w-6 h-6" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-navy">{card.title}</h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>

        {/* Active Service Cities */}
        <section>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-brand-orange">Nationwide Footprint</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-navy mt-1">Active Service Cities &amp; Coverage</h2>
            </div>
            <Link
              href="/book"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-orange text-white text-sm font-semibold hover:bg-brand-orange-hover transition"
            >
              Book a Pickup <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {['Bangalore', 'Chennai', 'Mumbai', 'New Delhi', 'Hyderabad', 'Coimbatore'].map((city) => (
              <div key={city} className="bg-white rounded-xl p-4 border border-slate-200 text-center">
                <MapPin className="w-4 h-4 mx-auto text-brand-orange" />
                <p className="mt-2 text-sm font-bold text-navy">{city}</p>
                <p className="mt-1 text-[11px] text-emerald-600 font-semibold">Pickup & Delivery</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
