'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Search,
  Package,
  MapPin,
  Clock,
  CheckCircle2,
  Truck,
  AlertTriangle,
  ShieldCheck,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { PublicNavbar } from '@/components/PublicNavbar';
import { PublicFooter } from '@/components/PublicFooter';
import { StatusBadge, PaymentBadge } from '@/components/StatusBadge';
import { ProofPhotos } from '@/components/ProofPhotos';
import { useLogistics } from '@/context/LogisticsContext';
import { formatCurrency, formatDate, formatDateTime, getStageIndex, SHIPMENT_STAGES } from '@/lib/utils';

function TrackContent() {
  const searchParams = useSearchParams();
  const { shipments, drivers, settings, currentUser, hydrated } = useLogistics();
  const initialId = searchParams.get('id') || '';
  const [query, setQuery] = useState(initialId);
  const [searchedId, setSearchedId] = useState(initialId);

  useEffect(() => {
    const id = searchParams.get('id');
    if (id) {
      setQuery(id);
      setSearchedId(id);
    }
  }, [searchParams]);

  const found = shipments.find(
    (s) => s.trackingNumber.toLowerCase() === searchedId.trim().toLowerCase()
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchedId(query.trim());
  };

  const assignedDriver = found
    ? drivers.find((d) => d.id === (found.assignedDeliveryDriverId || found.assignedPickupDriverId))
    : null;

  // The delivery OTP is a secret for the receiver: only the shipment owner and
  // operations staff may see it (drivers must collect it from the receiver).
  const canSeeOtp =
    !!found &&
    !!currentUser &&
    (currentUser.id === found.customerId ||
      currentUser.role === 'admin' ||
      currentUser.role === 'dispatcher');

  if (!hydrated) {
    return <div className="flex-1 p-10 text-center text-sm text-slate-500">Loading tracker...</div>;
  }

  if (!currentUser) {
    const target = searchedId ? `/track?id=${encodeURIComponent(searchedId)}` : '/track';
    return (
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-8">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 sm:p-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-brand-orange-light text-brand-orange flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="mt-4 text-xl font-extrabold text-navy">Sign in to track your shipment</h2>
          <p className="text-sm text-slate-600 mt-1.5 max-w-md mx-auto">
            Live tracking is available to signed-in Demo Logistics users only.
            {searchedId && (
              <>
                {' '}You&apos;ll be taken straight to <span className="font-mono font-bold text-navy">{searchedId}</span> after signing in.
              </>
            )}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={`/login?redirect=${encodeURIComponent(target)}`}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-bold transition"
            >
              Sign In to Track <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-200 text-navy text-sm font-semibold hover:border-brand-orange transition"
            >
              Create Account
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-8 space-y-6">
      {/* Search Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 sm:p-7">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Package className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter Tracking Number (e.g. SLX-2026-482910)"
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-brand-orange/30 focus:border-brand-orange"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-bold transition shrink-0"
          >
            <Search className="w-4 h-4" />
            Track Parcel
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="font-medium">Active demo shipments:</span>
          {shipments.slice(0, 6).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setQuery(s.trackingNumber);
                setSearchedId(s.trackingNumber);
              }}
              className={`px-2.5 py-1 rounded-lg font-mono text-[11px] border transition ${
                searchedId.toLowerCase() === s.trackingNumber.toLowerCase()
                  ? 'bg-navy text-white border-navy'
                  : 'bg-brand-surface text-navy border-slate-200 hover:border-brand-orange'
              }`}
            >
              {s.trackingNumber}
            </button>
          ))}
        </div>
      </div>

      {/* Result */}
      {searchedId && !found && (
        <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center">
          <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
          <h2 className="mt-3 text-lg font-bold text-navy">Shipment Not Found</h2>
          <p className="text-sm text-slate-600 mt-1">
            No record matched <span className="font-mono font-bold">{searchedId}</span>. Check the tracking ID or select one of the active demo shipments above.
          </p>
        </div>
      )}

      {found && (
        <div className="space-y-6">
          {/* Summary Header */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Tracking Number</p>
                <h2 className="text-2xl font-mono font-extrabold text-navy mt-0.5">{found.trackingNumber}</h2>
                <p className="text-xs text-slate-500 mt-1">
                  {found.serviceType} • {found.parcelDescription} ({found.weightKg} kg)
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={found.status} />
                <PaymentBadge status={found.paymentStatus} />
              </div>
            </div>

            {/* Visual Stage Progress */}
            <div className="py-6">
              <div className="flex items-center justify-between text-xs font-semibold text-navy mb-2">
                <span>{found.sender.city}, {found.sender.state}</span>
                <span className="text-brand-orange">Est. Delivery: {formatDate(found.estimatedDelivery)}</span>
                <span>{found.receiver.city}, {found.receiver.state}</span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    found.status === 'Delivery Failed' || found.status === 'Cancelled'
                      ? 'bg-rose-500'
                      : 'bg-brand-orange'
                  }`}
                  style={{
                    width: `${Math.max(12, ((getStageIndex(found.status) + 1) / SHIPMENT_STAGES.length) * 100)}%`,
                  }}
                />
              </div>
              <div className="grid grid-cols-5 gap-1 mt-3">
                {SHIPMENT_STAGES.map((st, idx) => {
                  const done = idx <= getStageIndex(found.status);
                  return (
                    <div key={st} className="text-center">
                      <div
                        className={`w-2.5 h-2.5 rounded-full mx-auto ${
                          done ? 'bg-brand-orange' : 'bg-slate-200'
                        }`}
                      />
                      <span className="hidden sm:block text-[10px] text-slate-500 mt-1 leading-tight">
                        {st}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Key Facts Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 text-xs">
              <div className="p-3.5 rounded-xl bg-brand-surface">
                <p className="text-slate-400 font-bold uppercase text-[10px] flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-brand-orange" /> Route
                </p>
                <p className="font-bold text-navy mt-1">{found.sender.city} → {found.receiver.city}</p>
                <p className="text-slate-500 mt-0.5">To: {found.receiver.name}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-brand-surface">
                <p className="text-slate-400 font-bold uppercase text-[10px] flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-brand-orange" /> Assigned Partner
                </p>
                <p className="font-bold text-navy mt-1">
                  {assignedDriver ? assignedDriver.name : 'Pending Dispatch'}
                </p>
                <p className="text-slate-500 mt-0.5">
                  {assignedDriver ? `${assignedDriver.vehicleType} • ${assignedDriver.vehicleNumber}` : 'Awaiting assignment'}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-brand-surface">
                <p className="text-slate-400 font-bold uppercase text-[10px] flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-brand-orange" /> Payment &amp; Demo OTP
                </p>
                <p className="font-bold text-navy mt-1">
                  {formatCurrency(found.amount, settings.currencySymbol)} ({found.paymentMethod})
                </p>
                <p className="text-slate-500 mt-0.5">
                  Receiver OTP:{' '}
                  {canSeeOtp ? (
                    <span className="font-mono font-bold text-brand-orange">{found.deliveryOtp}</span>
                  ) : (
                    <span className="font-mono font-bold text-slate-400">••••••</span>
                  )}
                </p>
              </div>
            </div>

            {found.proofOfDelivery && (
              <div className="mt-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div className="text-xs text-emerald-900">
                    <p className="font-bold">Delivered &amp; Verified</p>
                    <p>
                      Received by <strong>{found.proofOfDelivery.receiverName}</strong> • OTP verified •{' '}
                      {formatDateTime(found.proofOfDelivery.deliveredAt)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {(found.pickupProof || found.proofOfDelivery) && (
              <div className="mt-4">
                <ProofPhotos
                  shipment={found}
                  showSelfies={currentUser?.role === 'admin' || currentUser?.role === 'dispatcher'}
                  compact
                />
              </div>
            )}
          </div>

          {/* Full Milestone Timeline */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-6">
            <h3 className="text-base font-bold text-navy mb-5 flex items-center gap-2">
              <Clock className="w-4 h-4 text-brand-orange" />
              Shipment Activity Timeline
            </h3>
            <div className="space-y-5 border-l-2 border-slate-200 pl-5 ml-2">
              {[...found.history].reverse().map((ev, idx) => (
                <div key={ev.id} className="relative">
                  <span
                    className={`absolute -left-[27px] top-1 w-3.5 h-3.5 rounded-full border-2 border-white ${
                      idx === 0 ? 'bg-brand-orange ring-4 ring-brand-orange/20' : 'bg-navy-400'
                    }`}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-navy">{ev.status}</span>
                    <span className="text-xs text-slate-400">{formatDateTime(ev.timestamp)}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1">{ev.note}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {ev.location} • Updated by {ev.actor}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {!searchedId && (
        <div className="bg-navy text-white rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold">Want to test the end-to-end live tracking?</h3>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Click any sample tracking ID above, or book a new shipment and watch its status update live as you advance it through Dispatcher and Driver portals.
            </p>
          </div>
          <Link
            href="/book"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-bold transition shrink-0"
          >
            Book Shipment <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}
    </main>
  );
}

export default function TrackPage() {
  return (
    <div className="min-h-screen flex flex-col bg-brand-bg">
      <PublicNavbar />
      <section className="bg-navy-900 text-white py-7 sm:py-9 dotted-map-bg">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="inline-block px-3.5 py-1 rounded-full bg-brand-orange text-white text-xs font-bold">
            Real-Time Demo Tracking
          </span>
          <h1 className="mt-2.5 text-3xl sm:text-4xl font-extrabold">Track Your Shipment</h1>
          <p className="mt-2 text-slate-300 text-sm sm:text-base">
            Enter your Demo Logistics tracking number to view live checkpoints, driver updates, and proof of delivery.
          </p>
        </div>
      </section>
      <Suspense fallback={<div className="p-10 text-center text-sm text-slate-500">Loading tracker...</div>}>
        <TrackContent />
      </Suspense>
      <PublicFooter />
    </div>
  );
}
