'use client';

import React from 'react';
import Link from 'next/link';
import { Package, Plane, Building2, Boxes, ArrowRight, CheckCircle2 } from 'lucide-react';
import { PublicNavbar } from '@/components/PublicNavbar';
import { PublicFooter } from '@/components/PublicFooter';
import { useLogistics } from '@/context/LogisticsContext';
import { formatCurrency } from '@/lib/utils';

const SERVICE_META = [
  {
    slug: 'domestic-courier',
    serviceType: 'Domestic Courier',
    icon: Package,
    highlights: ['Doorstep pickup & delivery', 'Real-time milestone updates', 'COD & Prepaid options', 'Up to 30 kg per parcel'],
  },
  {
    slug: 'express-delivery',
    serviceType: 'Express Delivery',
    icon: Plane,
    highlights: ['Priority 1–2 business day transit', 'Dedicated express linehaul', 'Mandatory receiver OTP verification', 'Up to 25 kg per parcel'],
  },
  {
    slug: 'business-shipping',
    serviceType: 'Business Shipping',
    icon: Building2,
    highlights: ['Scheduled daily warehouse pickups', 'Monthly GST-compliant invoicing', 'Multi-address book & credit terms', 'Up to 100 kg consignments'],
  },
  {
    slug: 'bulk-delivery',
    serviceType: 'Bulk Delivery',
    icon: Boxes,
    highlights: ['Multi-carton & palletized freight', 'Lowest per-kg freight tariff', 'Direct point-to-point trucks', 'Up to 1,000 kg capacity'],
  },
];

export default function ServicesPage() {
  const { pricingRules, settings } = useLogistics();

  return (
    <div className="min-h-screen flex flex-col bg-brand-bg">
      <PublicNavbar />

      <section className="bg-navy-900 text-white py-8 sm:py-9 dotted-map-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="inline-block px-3.5 py-1 rounded-full bg-brand-orange text-white text-xs font-bold">
            Our Logistics Services
          </span>
          <h1 className="mt-2.5 text-3xl sm:text-4xl font-extrabold">
            Tailored Delivery for <span className="text-brand-orange">Every Shipment</span>
          </h1>
          <p className="mt-2 text-slate-300 max-w-2xl text-sm sm:text-base">
            Explore our four specialized delivery tiers from Bangalore and 100+ cities, backed by direct doorstep pickup, live dispatcher operations, and verified delivery partners.
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {SERVICE_META.map((item) => {
            const rule = pricingRules.find((r) => r.serviceType === item.serviceType);
            return (
              <div
                key={item.slug}
                className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 sm:p-7 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-brand-orange-light text-brand-orange flex items-center justify-center">
                      <item.icon className="w-6 h-6" />
                    </div>
                    {rule && (
                      <div className="text-right">
                        <span className="text-xs text-slate-500 block">Starting from</span>
                        <span className="text-xl font-extrabold text-navy">
                          {formatCurrency(rule.baseRate, settings.currencySymbol)}
                        </span>
                      </div>
                    )}
                  </div>
                  <h2 className="mt-4 text-xl font-extrabold text-navy">{item.serviceType}</h2>
                  <p className="mt-1.5 text-sm text-slate-600">{rule?.description}</p>
                  <p className="mt-2 text-xs font-semibold text-brand-orange">
                    Estimated Transit: {rule?.estimatedDays || '2–4 Business Days'} • Per-kg:{' '}
                    {rule ? formatCurrency(rule.perKgRate, settings.currencySymbol) : '₹45'}
                  </p>

                  <ul className="mt-4 space-y-2">
                    {item.highlights.map((h) => (
                      <li key={h} className="flex items-center gap-2 text-xs sm:text-sm text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        {h}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap gap-3">
                  <Link
                    href={`/services/${item.slug}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy text-white text-xs font-semibold hover:bg-navy-700 transition"
                  >
                    Service Details <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    href={`/book?service=${encodeURIComponent(item.serviceType)}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-orange text-white text-xs font-semibold hover:bg-brand-orange-hover transition"
                  >
                    Book Now
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
