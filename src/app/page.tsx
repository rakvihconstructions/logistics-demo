'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  ShieldCheck,
  Headphones,
  MapPin,
  Package,
  Plane,
  Building2,
  Boxes,
  ArrowRight,
  Laptop,
  Truck,
  CheckCircle2,
  Handshake,
  Timer,
  Star,
  Clock,
  Lock,
  BarChart3,
  Phone,
  Mail,
  Sparkles,
} from 'lucide-react';
import { PublicNavbar } from '@/components/PublicNavbar';
import { PublicFooter } from '@/components/PublicFooter';
import { useLogistics } from '@/context/LogisticsContext';
import { getStageIndex, SHIPMENT_STAGES } from '@/lib/utils';

const SERVICES = [
  {
    slug: 'domestic-courier',
    title: 'Domestic Courier',
    desc: 'Fast delivery across the country.',
    icon: Package,
    accent: 'bg-orange-50 text-brand-orange',
  },
  {
    slug: 'express-delivery',
    title: 'Express Delivery',
    desc: 'When time matters most.',
    icon: Plane,
    accent: 'bg-blue-50 text-blue-600',
  },
  {
    slug: 'business-shipping',
    title: 'Business Shipping',
    desc: 'Scale your business with ease.',
    icon: Building2,
    accent: 'bg-indigo-50 text-navy',
  },
  {
    slug: 'bulk-delivery',
    title: 'Bulk Delivery',
    desc: 'Ship more, save more.',
    icon: Boxes,
    accent: 'bg-amber-50 text-amber-600',
  },
];

const STEPS = [
  { num: '1. Book', desc: 'Create a shipment online', icon: Laptop, color: 'text-navy bg-slate-100' },
  { num: '2. Pickup', desc: 'We collect your parcel', icon: Package, color: 'text-brand-orange bg-orange-50' },
  { num: '3. Transit', desc: 'Track in real-time', icon: Truck, color: 'text-blue-600 bg-blue-50' },
  { num: '4. Delivery', desc: 'Your parcel arrives safely', icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50' },
];

const TESTIMONIALS = [
  {
    name: 'Aarav Sharma',
    role: 'Operations Head, Apex Electronics, Bangalore',
    quote:
      'Demo Logistics transformed our Bangalore-to-Chennai replenishment cycle. Every dispatch is scanned, transparent, and delivered with OTP proof.',
    rating: 5,
  },
  {
    name: 'Divya Natarajan',
    role: 'Founder, Artisan Loom Textiles',
    quote:
      'Bulk freight used to mean endless phone calls. Now our team books multi-carton pickups online and downloads GST invoices in seconds.',
    rating: 5,
  },
  {
    name: 'Siddharth Kapoor',
    role: 'Independent Consultant, New Delhi',
    quote:
      'Sent time-critical legal documents overnight. The live milestone timeline and receiver verification gave me complete peace of mind.',
    rating: 5,
  },
];

export default function HomePage() {
  const router = useRouter();
  const { shipments, settings, currentUser, hydrated } = useLogistics();
  const [trackingQuery, setTrackingQuery] = useState('');

  const liveFeatured = shipments[0];
  const liveFeaturedProgress = liveFeatured
    ? Math.max(12, ((getStageIndex(liveFeatured.status) + 1) / SHIPMENT_STAGES.length) * 100)
    : 0;

  // Tracking requires a signed-in user. Logged-out visitors are sent to login
  // and returned to the tracking result afterwards.
  const goToTracking = (id: string) => {
    const target = id ? `/track?id=${encodeURIComponent(id)}` : '/track';
    if (!currentUser) {
      router.push(`/login?redirect=${encodeURIComponent(target)}`);
      return;
    }
    router.push(target);
  };

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    goToTracking(trackingQuery.trim());
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <PublicNavbar />

      {/* HERO SECTION */}
      <section className="relative bg-navy-900 text-white overflow-hidden">
        <div className="absolute inset-0 dotted-map-bg opacity-60 pointer-events-none" />
        <div className="absolute -top-32 -left-24 w-[460px] h-[460px] rounded-full bg-brand-orange/15 blur-[120px] pointer-events-none" />
        <div className="absolute -bottom-32 right-0 w-[520px] h-[520px] rounded-full bg-blue-500/10 blur-[130px] pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9 lg:py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            {/* Left Copy & Live Tracking Column */}
            <div className="lg:col-span-6 space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur-sm">
                <span className="w-2 h-2 rounded-full bg-brand-orange animate-pulse" />
                <span className="text-xs font-bold tracking-wide text-slate-100">
                  Bangalore Hub • Trusted Logistics Partner • 100+ Cities
                </span>
              </div>

              <h1 className="text-3xl sm:text-5xl xl:text-[52px] font-extrabold leading-[1.06] tracking-tight">
                Delivering From <span className="text-brand-orange">Bangalore</span>,
                <br />
                Across India with Speed.
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                Fast. Secure. Reliable. Book doorstep pickups from Bangalore and 100+ cities, calculate instant shipping tariffs, and monitor every live checkpoint through OTP-verified delivery.
              </p>

              {/* Elevated White Tracking Command Bar */}
              <div className="space-y-2 max-w-xl">
                <form
                  onSubmit={handleTrack}
                  className="bg-white rounded-2xl p-1.5 shadow-2xl shadow-black/25 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 border border-white/20"
                >
                  <div className="flex items-center gap-2.5 px-3.5 py-2 flex-1">
                    <Package className="w-5 h-5 text-brand-orange shrink-0" />
                    <input
                      type="text"
                      value={trackingQuery}
                      onChange={(e) => setTrackingQuery(e.target.value)}
                      placeholder="Enter Tracking Number (e.g. SLX-2026-482910)..."
                      className="w-full text-sm font-medium text-navy placeholder:text-slate-400 focus:outline-none bg-transparent"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-bold shadow-sm transition shrink-0"
                  >
                    <Search className="w-4 h-4" />
                    Track Shipment
                  </button>
                </form>

                {/* Quick Demo Tracking IDs */}
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 pl-1">
                  <span>Quick track:</span>
                  {shipments.slice(0, 3).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => goToTracking(s.trackingNumber)}
                      className="px-2.5 py-0.5 rounded-full bg-white/10 hover:bg-brand-orange/25 border border-white/10 font-mono text-[11px] text-slate-200 hover:text-white transition"
                    >
                      {s.trackingNumber}
                    </button>
                  ))}
                </div>

                {hydrated && !currentUser && (
                  <p className="flex items-center gap-1.5 text-xs text-slate-400 pl-1">
                    <Lock className="w-3.5 h-3.5 text-brand-orange" />
                    <span>
                      <Link href="/login?redirect=%2Ftrack" className="font-bold text-brand-orange hover:underline">
                        Sign in
                      </Link>{' '}
                      to track your shipments securely.
                    </span>
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/book"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-bold shadow-lg shadow-brand-orange/25 transition"
                >
                  Book a Shipment
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/pricing"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-semibold transition"
                >
                  Estimate Shipping Rate
                </Link>
              </div>

              {/* 3 Trust Badges */}
              <div className="pt-3.5 border-t border-white/10 grid grid-cols-3 gap-3 max-w-xl">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-brand-orange shrink-0" />
                  <span className="text-xs font-semibold text-slate-200 leading-tight">
                    100% Secure
                    <span className="block text-[11px] font-normal text-slate-400">OTP &amp; POD Proof</span>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Headphones className="w-5 h-5 text-brand-orange shrink-0" />
                  <span className="text-xs font-semibold text-slate-200 leading-tight">
                    24/7 Support
                    <span className="block text-[11px] font-normal text-slate-400">Live Operations</span>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-brand-orange shrink-0" />
                  <span className="text-xs font-semibold text-slate-200 leading-tight">
                    Bangalore &amp; India
                    <span className="block text-[11px] font-normal text-slate-400">Direct Doorstep Fleet</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Right Framed Showcase Visual Column */}
            <div className="lg:col-span-6">
              <div className="relative">
                <div className="absolute -inset-1 rounded-[26px] bg-gradient-to-tr from-brand-orange/60 via-brand-orange/10 to-blue-400/20 blur-sm opacity-80" />

                <div className="relative rounded-[24px] overflow-hidden border border-white/15 bg-navy-800 shadow-2xl">
                  <img
                    src="/images/hero-truck.png"
                    alt="Demo Logistics Express Freight Fleet"
                    className="w-full h-[270px] sm:h-[340px] lg:h-[370px] object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-950/20 to-transparent" />

                  {/* Top-left floating SLA pill */}
                  <div className="absolute top-3.5 left-3.5 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-navy-900/85 backdrop-blur-md border border-white/15 shadow-lg">
                    <Sparkles className="w-4 h-4 text-brand-orange" />
                    <div className="text-left leading-tight">
                      <p className="text-xs font-extrabold text-white">Bangalore Express Hub</p>
                      <p className="text-[10px] text-slate-300">99.5% On-Time SLA</p>
                    </div>
                  </div>

                  {/* Top-right floating volume badge */}
                  <div className="hidden sm:flex absolute top-3.5 right-3.5 items-center gap-2 px-3 py-1.5 rounded-xl bg-white/95 text-navy shadow-lg">
                    <Truck className="w-4 h-4 text-brand-orange" />
                    <div className="leading-tight">
                      <p className="text-xs font-extrabold">5M+ Parcels</p>
                      <p className="text-[10px] text-slate-500">Safely Delivered</p>
                    </div>
                  </div>

                  {/* Bottom Live Shipment Preview Card */}
                  {liveFeatured && (
                    <div className="absolute bottom-3.5 inset-x-3.5 p-3.5 rounded-2xl bg-white/95 backdrop-blur-md text-navy shadow-xl border border-white">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-brand-orange-light text-brand-orange flex items-center justify-center shrink-0">
                            <Package className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                              Live Consignment Preview
                            </p>
                            <p className="text-sm font-extrabold font-mono text-navy">
                              {liveFeatured.trackingNumber}
                            </p>
                          </div>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-orange-50 text-brand-orange border border-orange-200 text-[11px] font-bold">
                          {liveFeatured.status}
                        </span>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between text-xs font-semibold text-navy">
                        <span>{liveFeatured.sender.city === 'Bengaluru' ? 'Bangalore' : liveFeatured.sender.city}</span>
                        <span className="text-[11px] text-slate-400 font-normal">
                          {liveFeatured.serviceType}
                        </span>
                        <span>{liveFeatured.receiver.city === 'Bengaluru' ? 'Bangalore' : liveFeatured.receiver.city}</span>
                      </div>
                      <div className="mt-1.5 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-brand-orange rounded-full transition-all duration-500"
                          style={{ width: `${liveFeaturedProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* OUR SERVICES SECTION */}
      <section className="py-8 sm:py-10 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <span className="inline-block px-4 py-1 rounded-full bg-brand-orange text-white text-xs font-bold">
              Our Services
            </span>
            <h2 className="mt-2.5 text-2xl sm:text-3xl font-extrabold text-navy tracking-tight">
              Comprehensive <span className="text-brand-orange">Logistics</span> Solutions
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              From small parcels to large cargo, we&apos;ve got you covered.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {SERVICES.map((svc) => (
              <Link
                key={svc.slug}
                href={`/services/${svc.slug}`}
                className="group bg-white rounded-2xl border border-slate-200/90 p-4 shadow-card hover:shadow-card-hover hover:border-brand-orange/40 transition flex items-start gap-3.5"
              >
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${svc.accent}`}>
                  <svc.icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-navy text-base group-hover:text-brand-orange transition">
                    {svc.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">{svc.desc}</p>
                  <span className="inline-flex items-center gap-1 mt-2 text-xs font-bold text-brand-orange">
                    Learn More
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS + COVERAGE MAP SECTION */}
      <section className="py-8 sm:py-10 bg-brand-surface border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* How It Works */}
            <div className="lg:col-span-8">
              <div className="flex flex-col md:flex-row md:items-center gap-6">
                <div className="md:w-48 shrink-0">
                  <span className="inline-block px-3.5 py-1 rounded-full bg-brand-orange text-white text-xs font-bold">
                    How It Works
                  </span>
                  <h2 className="mt-2.5 text-2xl sm:text-3xl font-extrabold text-navy leading-tight">
                    Simple Steps.
                    <br />
                    Seamless <span className="text-brand-orange">Delivery.</span>
                  </h2>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 flex-1">
                  {STEPS.map((step, i) => (
                    <div key={step.num} className="relative text-center flex flex-col items-center">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm border border-white ${step.color}`}>
                        <step.icon className="w-5 h-5" />
                      </div>
                      {i < STEPS.length - 1 && (
                        <ArrowRight className="hidden sm:block w-4 h-4 text-slate-400 absolute -right-2.5 top-4" />
                      )}
                      <h3 className="mt-2.5 text-sm font-bold text-navy">{step.num}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">{step.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Coverage Card */}
            <div className="lg:col-span-4">
              <div className="relative rounded-2xl bg-navy-900 text-white p-5 overflow-hidden shadow-card-hover dotted-map-bg border border-navy-700">
                <div className="absolute right-4 top-4 flex gap-3 opacity-85 pointer-events-none">
                  <span className="w-3 h-3 rounded-full bg-brand-orange ring-4 ring-brand-orange/30 animate-pulse" />
                  <span className="w-2.5 h-2.5 rounded-full bg-brand-orange ring-4 ring-brand-orange/25 mt-6" />
                  <span className="w-3 h-3 rounded-full bg-brand-orange ring-4 ring-brand-orange/30 mt-2" />
                </div>
                <h3 className="text-lg font-extrabold leading-snug relative">
                  Delivering From Bangalore Across
                  <br />
                  <span className="text-brand-orange text-2xl">100+ Cities</span>
                </h3>
                <p className="text-xs text-slate-300 mt-1.5 max-w-[240px] relative">
                  A nationwide network of dedicated pickup vehicles and verified direct-delivery partners.
                </p>
                <Link
                  href="/about"
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold transition relative"
                >
                  Explore Coverage
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STATS & CTA BANNER */}
      <section className="bg-navy-900 text-white py-6 dotted-map-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-8 w-full lg:w-auto sm:divide-x sm:divide-white/15">
              <div className="flex items-center gap-3 justify-center sm:justify-start">
                <Handshake className="w-8 h-8 text-brand-orange shrink-0" />
                <div>
                  <div className="text-2xl font-extrabold leading-none">10K+</div>
                  <div className="text-xs text-slate-300 mt-0.5">Happy Customers</div>
                </div>
              </div>
              <div className="flex items-center gap-3 justify-center sm:justify-start sm:pl-6">
                <Package className="w-8 h-8 text-brand-orange shrink-0" />
                <div>
                  <div className="text-2xl font-extrabold leading-none">5M+</div>
                  <div className="text-xs text-slate-300 mt-0.5">Shipments Delivered</div>
                </div>
              </div>
              <div className="flex items-center gap-3 justify-center sm:justify-start sm:pl-6">
                <Timer className="w-8 h-8 text-brand-orange shrink-0" />
                <div>
                  <div className="text-2xl font-extrabold leading-none">99.5%</div>
                  <div className="text-xs text-slate-300 mt-0.5">On-Time Delivery</div>
                </div>
              </div>
            </div>

            <Link
              href="/book"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-bold shadow-lg transition shrink-0"
            >
              Book Your Shipment Today
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* WHY CHOOSE US */}
      <section className="py-8 sm:py-10 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5">
              <span className="inline-block px-3.5 py-1 rounded-full bg-brand-orange-light text-brand-orange text-xs font-bold">
                Why Choose Demo Logistics
              </span>
              <h2 className="mt-2.5 text-2xl sm:text-3xl font-extrabold text-navy leading-tight">
                Built for Speed, Transparency &amp; Enterprise Control.
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Whether you&apos;re shipping a single urgent document or 500 business cartons a week, Demo Logistics unifies barcode scanning, verified delivery partners, and instant digital proof of delivery.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href="/pricing"
                  className="px-5 py-2.5 rounded-xl bg-navy hover:bg-navy-700 text-white text-sm font-semibold transition"
                >
                  Calculate Rates
                </Link>
                <Link
                  href="/contact"
                  className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-navy text-sm font-semibold transition"
                >
                  Talk to Logistics Team
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {[
                { icon: Lock, title: 'OTP & Signature Proof', desc: 'Every last-mile handover is protected by receiver OTP verification and digital POD.' },
                { icon: Clock, title: 'Scheduled Doorstep Pickups', desc: 'Choose exact pickup windows with automated dispatcher-to-driver routing.' },
                { icon: Truck, title: 'Direct Door-to-Door Fleet', desc: 'Dedicated cargo vans, light trucks, and freight vehicles across Bangalore, Chennai, Mumbai, Delhi NCR, and Hyderabad.' },
                { icon: BarChart3, title: 'Transparent Pricing & COD', desc: 'Instant weight/volumetric rate calculation with full Cash-on-Delivery reconciliation.' },
              ].map((item) => (
                <div key={item.title} className="p-4 rounded-2xl bg-brand-surface border border-slate-200/80">
                  <div className="w-9 h-9 rounded-xl bg-white shadow-sm flex items-center justify-center text-brand-orange">
                    <item.icon className="w-4 h-4" />
                  </div>
                  <h3 className="mt-2.5 font-bold text-navy text-sm">{item.title}</h3>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="py-8 sm:py-10 bg-brand-surface border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto">
            <span className="inline-block px-3.5 py-1 rounded-full bg-brand-orange-light text-brand-orange text-xs font-bold">
              Customer Stories
            </span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold text-navy">Trusted by Businesses &amp; Individuals</h2>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card flex flex-col">
                <div className="flex gap-1 text-brand-orange">
                  {Array.from({ length: t.rating }).map((_, idx) => (
                    <Star key={idx} className="w-4 h-4 fill-brand-orange" />
                  ))}
                </div>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed flex-1">&ldquo;{t.quote}&rdquo;</p>
                <div className="mt-4 pt-3 border-t border-slate-100">
                  <p className="font-bold text-navy text-sm">{t.name}</p>
                  <p className="text-xs text-slate-500">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT & SUPPORT STRIP */}
      <section className="py-8 sm:py-9 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-navy text-white p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold">Need Custom Business or Bulk Rates?</h2>
              <p className="text-sm text-slate-300 mt-1 max-w-xl">
                Our logistics specialists are available 24/7 to help you set up scheduled pickups, corporate credit billing, and dedicated fleet routes.
              </p>
              <div className="mt-3 flex flex-wrap gap-5 text-xs text-slate-200">
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-4 h-4 text-brand-orange" /> {settings.supportPhone}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-4 h-4 text-brand-orange" /> {settings.supportEmail}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                href="/contact"
                className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-bold transition"
              >
                Contact Support
              </Link>
              <Link
                href="/register"
                className="px-5 py-2.5 rounded-xl border border-white/25 hover:bg-white/10 text-white text-sm font-semibold transition"
              >
                Create Business Account
              </Link>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
