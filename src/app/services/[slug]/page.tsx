'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, CheckCircle2, Package, Plane, Building2, Boxes, ShieldCheck } from 'lucide-react';
import { PublicNavbar } from '@/components/PublicNavbar';
import { PublicFooter } from '@/components/PublicFooter';
import { useLogistics } from '@/context/LogisticsContext';
import { ServiceType } from '@/types/logistics';
import { formatCurrency } from '@/lib/utils';

const SLUG_MAP: Record<
  string,
  {
    serviceType: ServiceType;
    headline: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    features: string[];
    idealFor: string[];
  }
> = {
  'domestic-courier': {
    serviceType: 'Domestic Courier',
    headline: 'Reliable Nationwide Parcel Delivery',
    subtitle: 'Cost-effective doorstep pickup and delivery across 100+ Indian cities with complete milestone visibility.',
    icon: Package,
    features: [
      'Door-to-door pickup and last-mile delivery',
      'End-to-end barcode scanning at pickup and delivery',
      'Cash on Delivery (COD) and prepaid online payment options',
      'Receiver OTP verification and digital proof of delivery',
    ],
    idealFor: ['Personal parcels & gifts', 'Documents & contracts', 'E-commerce single orders', 'Parcels up to 30 kg'],
  },
  'express-delivery': {
    serviceType: 'Express Delivery',
    headline: 'Priority Shipping When Time Matters Most',
    subtitle: 'Expedited 1–2 business day air and express highway connections for urgent commercial and personal shipments.',
    icon: Plane,
    features: [
      'Priority dispatch queue for immediate pickup assignment',
      'Priority direct dispatch with express transit',
      'Real-time status notifications at every checkpoint',
      'Mandatory receiver OTP and digital signature capture',
    ],
    idealFor: ['Time-critical legal or medical supplies', 'High-value electronics', 'Urgent spare parts', 'Parcels up to 25 kg'],
  },
  'business-shipping': {
    serviceType: 'Business Shipping',
    headline: 'Scale Your B2B & E-Commerce Operations',
    subtitle: 'Dedicated business portal, scheduled recurring pickups, GST invoices, and volume-friendly weight slabs.',
    icon: Building2,
    features: [
      'Saved multi-warehouse address book & team access',
      'Scheduled daily pickups with dedicated route drivers',
      'Automated GST-compliant invoicing and COD ledger',
      'Priority customer support ticket handling',
    ],
    idealFor: ['D2C & e-commerce brands', 'Retail store replenishment', 'Distributors & wholesalers', 'Consignments up to 100 kg'],
  },
  'bulk-delivery': {
    serviceType: 'Bulk Delivery',
    headline: 'Ship More, Save More with Bulk Freight',
    subtitle: 'Optimized per-kilogram pricing for multi-box consignments, wholesale cartons, and inter-city commercial cargo.',
    icon: Boxes,
    features: [
      'Lowest per-kg freight rate for heavy consignments',
      'Heavy freight trucks and regional sorting center transfers',
      'Multi-piece shipment tracking under one consignment ID',
      'Dedicated branch-to-branch manifest documentation',
    ],
    idealFor: ['Textile & manufacturing cartons', 'Warehouse-to-warehouse transfers', 'Industrial equipment', 'Loads up to 1,000 kg'],
  },
};

export default function ServiceDetailPage() {
  const params = useParams();
  const slug = String(params?.slug || 'domestic-courier');
  const detail = SLUG_MAP[slug] || SLUG_MAP['domestic-courier'];
  const { pricingRules, settings } = useLogistics();
  const rule = pricingRules.find((r) => r.serviceType === detail.serviceType);
  const Icon = detail.icon;

  return (
    <div className="min-h-screen flex flex-col bg-brand-bg">
      <PublicNavbar />

      <section className="bg-navy-900 text-white py-8 sm:py-9 dotted-map-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link href="/services" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-brand-orange transition">
            <ArrowLeft className="w-3.5 h-3.5" /> All Services
          </Link>
          <div className="mt-3 flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-brand-orange text-white flex items-center justify-center">
              <Icon className="w-5 h-5" />
            </div>
            <span className="px-3 py-1 rounded-full bg-white/10 text-brand-orange text-xs font-bold">
              {detail.serviceType}
            </span>
          </div>
          <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold max-w-3xl">{detail.headline}</h1>
          <p className="mt-2 text-slate-300 max-w-2xl text-sm sm:text-base">{detail.subtitle}</p>
        </div>
      </section>

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-card">
            <h2 className="text-xl font-bold text-navy">Included in {detail.serviceType}</h2>
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {detail.features.map((f) => (
                <div key={f} className="flex items-start gap-2.5 p-3.5 rounded-xl bg-brand-surface">
                  <CheckCircle2 className="w-5 h-5 text-brand-orange shrink-0 mt-0.5" />
                  <span className="text-sm text-navy font-medium">{f}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-card">
            <h2 className="text-xl font-bold text-navy">Ideal Use Cases</h2>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {detail.idealFor.map((use) => (
                <span key={use} className="px-3.5 py-2 rounded-xl bg-navy-50 text-navy text-xs sm:text-sm font-semibold">
                  {use}
                </span>
              ))}
            </div>
          </div>
        </div>

        <aside className="bg-navy text-white rounded-2xl p-6 shadow-card h-fit">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-orange">Transparent Tariff</p>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-4xl font-extrabold">
              {formatCurrency(rule?.baseRate || 150, settings.currencySymbol)}
            </span>
            <span className="text-xs text-slate-300">base rate</span>
          </div>
          <div className="mt-5 space-y-2.5 text-sm border-t border-white/10 pt-4 text-slate-200">
            <div className="flex justify-between">
              <span className="text-slate-400">Per kg charge</span>
              <span className="font-semibold">{formatCurrency(rule?.perKgRate || 45, settings.currencySymbol)}/kg</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Transit Window</span>
              <span className="font-semibold">{rule?.estimatedDays}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Max Weight</span>
              <span className="font-semibold">{rule?.maxWeightKg} kg</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">COD Fee</span>
              <span className="font-semibold">{formatCurrency(rule?.codFee || 40, settings.currencySymbol)}</span>
            </div>
          </div>
          <Link
            href={`/book?service=${encodeURIComponent(detail.serviceType)}`}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-bold transition"
          >
            Book {detail.serviceType}
            <ArrowRight className="w-4 h-4" />
          </Link>
          <p className="mt-3 text-[11px] text-slate-400 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-brand-orange shrink-0" />
            Need heavier loads? Kindly call customer service or owner dealership.
          </p>
        </aside>
      </main>

      <PublicFooter />
    </div>
  );
}
