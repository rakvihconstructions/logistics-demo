'use client';

import React, { Suspense, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Printer, Lock, AlertTriangle, Package, Scissors, Clock } from 'lucide-react';
import { useLogistics } from '@/context/LogisticsContext';
import { ShippingLabel } from '@/components/ShippingLabel';
import { DownloadPdfButton } from '@/components/documents/DownloadPdfButton';
import { formatDate } from '@/lib/utils';

function LabelContent() {
  const searchParams = useSearchParams();
  const id = (searchParams.get('id') || '').trim();
  const autoPrint = searchParams.get('print') === '1';
  const { hydrated, currentUser, shipments, settings } = useLogistics();
  const printedRef = useRef(false);

  const shipment = shipments.find((s) => s.trackingNumber.toLowerCase() === id.toLowerCase());

  // Labels contain names, phones and addresses: only the shipment owner, operations
  // staff, or the assigned delivery partner may open them.
  const allowed =
    !!shipment &&
    !!currentUser &&
    (currentUser.id === shipment.customerId ||
      currentUser.role === 'admin' ||
      currentUser.role === 'dispatcher' ||
      (currentUser.role === 'driver' &&
        !!currentUser.driverId &&
        [shipment.assignedPickupDriverId, shipment.assignedDeliveryDriverId].includes(currentUser.driverId)));

  // Print mode only affects this page's print output
  useEffect(() => {
    document.body.classList.add('label-print-mode');
    return () => document.body.classList.remove('label-print-mode');
  }, []);

  // Optional auto-open of the print dialog (used by "Print Label" buttons)
  useEffect(() => {
    if (!autoPrint || !allowed || printedRef.current) return;
    printedRef.current = true;
    const t = setTimeout(() => window.print(), 600); // let the barcode render first
    return () => clearTimeout(t);
  }, [autoPrint, allowed]);

  if (!hydrated) {
    return <div className="p-10 text-center text-sm text-slate-500">Loading label...</div>;
  }

  const backHref =
    currentUser?.role === 'admin' ? '/admin' : currentUser?.role === 'dispatcher' ? '/dispatcher' : currentUser?.role === 'driver' ? '/driver' : '/customer';

  if (!currentUser) {
    return (
      <Notice icon={Lock} title="Sign in to view this label">
        <Link
          href={`/login?redirect=${encodeURIComponent(`/label?id=${id}`)}`}
          className="inline-flex px-5 py-2.5 rounded-xl bg-brand-orange text-white text-sm font-bold"
        >
          Sign In
        </Link>
      </Notice>
    );
  }

  if (!shipment || !allowed) {
    return (
      <Notice icon={AlertTriangle} title="Label not available">
        <p className="text-sm text-slate-600">
          {shipment ? 'This shipment does not belong to your account.' : `No shipment found for "${id || '—'}".`}
        </p>
        <Link href={backHref} className="inline-flex mt-4 px-5 py-2.5 rounded-xl bg-navy text-white text-sm font-bold">
          Back to Portal
        </Link>
      </Notice>
    );
  }

  const awaitingPickup = ['Booking Confirmed', 'Pickup Scheduled'].includes(shipment.status);

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4">
      {/* Only mounted on this route, so it doesn't change how other pages print */}
      <style>{'@page { size: 4in 6in; margin: 0; }'}</style>
      {/* Toolbar & instructions – hidden when printing */}
      <div className="print-hidden max-w-3xl mx-auto mb-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm font-bold text-navy hover:text-brand-orange">
            <ArrowLeft className="w-4 h-4" /> Back to Portal
          </Link>
          <div className="flex items-center gap-2">
            <DownloadPdfButton
              kind="label"
              shipment={shipment}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-slate-200 text-navy text-sm font-bold hover:border-brand-orange disabled:opacity-60 transition"
            >
              Download PDF (4×6)
            </DownloadPdfButton>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-bold shadow-sm transition"
            >
              <Printer className="w-4 h-4" /> Print Label
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5">
          <h1 className="text-lg font-extrabold text-navy">Shipping Label — {shipment.trackingNumber}</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Standard 4 × 6 inch courier label. <strong>Download PDF</strong> saves it at exactly 4 × 6 in (300 dpi) — print it at
            100% / &quot;Actual size&quot;.
          </p>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <Step icon={Package} title="1. Pack securely">
              Use a sturdy box, cushion the item and seal all edges with tape.
            </Step>
            <Step icon={Scissors} title="2. Paste the label">
              Stick it flat on the largest side. Don&apos;t tape over the barcode or fold it over an edge.
            </Step>
            <Step icon={Clock} title="3. Keep it ready">
              {awaitingPickup
                ? `Our partner will scan it at pickup on ${formatDate(shipment.pickupDate)} (${shipment.pickupWindow}).`
                : `Current status: ${shipment.status}.`}
            </Step>
          </div>
          <p className="mt-3 text-[11px] text-slate-500">
            No printer? Write the tracking number <strong className="font-mono text-navy">{shipment.trackingNumber}</strong> clearly on
            the box — our partner can scan it from this page on your phone.
          </p>
        </div>
      </div>

      <div className="flex justify-center">
        <div className="label-print-root shadow-2xl">
          <ShippingLabel shipment={shipment} settings={settings} />
        </div>
      </div>
    </div>
  );
}

function Step({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="p-3 rounded-xl bg-brand-surface">
      <p className="font-bold text-navy flex items-center gap-1.5">
        <Icon className="w-4 h-4 text-brand-orange" /> {title}
      </p>
      <p className="text-slate-600 mt-1">{children}</p>
    </div>
  );
}

function Notice({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-brand-bg px-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-8 text-center max-w-md w-full space-y-3">
        <Icon className="w-10 h-10 text-brand-orange mx-auto" />
        <h1 className="text-lg font-extrabold text-navy">{title}</h1>
        {children}
      </div>
    </div>
  );
}

export default function LabelPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-slate-500">Loading label...</div>}>
      <LabelContent />
    </Suspense>
  );
}
