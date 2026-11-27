'use client';

import React, { Suspense, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Printer, Lock, AlertTriangle } from 'lucide-react';
import { useLogistics } from '@/context/LogisticsContext';
import { InvoiceDocument } from '@/components/documents/InvoiceDocument';
import { DownloadPdfButton } from '@/components/documents/DownloadPdfButton';

function InvoiceContent() {
  const searchParams = useSearchParams();
  const id = (searchParams.get('id') || '').trim();
  const autoPrint = searchParams.get('print') === '1';
  const { hydrated, currentUser, shipments, settings, pricingRules } = useLogistics();
  const printedRef = useRef(false);

  const shipment = shipments.find((s) => s.trackingNumber.toLowerCase() === id.toLowerCase());

  // Invoices are visible to the customer who booked and to operations/finance staff
  const allowed =
    !!shipment &&
    !!currentUser &&
    (currentUser.id === shipment.customerId || currentUser.role === 'admin' || currentUser.role === 'dispatcher');

  useEffect(() => {
    document.body.classList.add('label-print-mode');
    return () => document.body.classList.remove('label-print-mode');
  }, []);

  useEffect(() => {
    if (!autoPrint || !allowed || printedRef.current) return;
    printedRef.current = true;
    const t = setTimeout(() => window.print(), 500);
    return () => clearTimeout(t);
  }, [autoPrint, allowed]);

  if (!hydrated) return <div className="p-10 text-center text-sm text-slate-500">Loading invoice...</div>;

  const backHref = currentUser?.role === 'admin' ? '/admin' : currentUser?.role === 'dispatcher' ? '/dispatcher' : '/customer';

  if (!currentUser) {
    return (
      <Notice icon={Lock} title="Sign in to view this invoice">
        <Link
          href={`/login?redirect=${encodeURIComponent(`/invoice?id=${id}`)}`}
          className="inline-flex px-5 py-2.5 rounded-xl bg-brand-orange text-white text-sm font-bold"
        >
          Sign In
        </Link>
      </Notice>
    );
  }

  if (!shipment || !allowed) {
    return (
      <Notice icon={AlertTriangle} title="Invoice not available">
        <p className="text-sm text-slate-600">
          {shipment ? 'This invoice does not belong to your account.' : `No shipment found for "${id || '—'}".`}
        </p>
        <Link href={backHref} className="inline-flex mt-4 px-5 py-2.5 rounded-xl bg-navy text-white text-sm font-bold">
          Back to Portal
        </Link>
      </Notice>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4">
      <style>{'@page { size: A4; margin: 0; }'}</style>
      <div className="print-hidden max-w-[210mm] mx-auto mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link href={backHref} className="inline-flex items-center gap-1.5 text-sm font-bold text-navy hover:text-brand-orange">
          <ArrowLeft className="w-4 h-4" /> Back to Portal
        </Link>
        <div className="flex items-center gap-2">
          <DownloadPdfButton
            kind="invoice"
            shipment={shipment}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-slate-200 text-navy text-sm font-bold hover:border-brand-orange disabled:opacity-60 transition"
          >
            Download PDF (A4)
          </DownloadPdfButton>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-bold shadow-sm transition"
          >
            <Printer className="w-4 h-4" /> Print Invoice
          </button>
        </div>
      </div>
      <div className="flex justify-center overflow-x-auto">
        <div className="label-print-root shadow-2xl shrink-0">
          <InvoiceDocument shipment={shipment} settings={settings} pricingRules={pricingRules} />
        </div>
      </div>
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

export default function InvoicePage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-slate-500">Loading invoice...</div>}>
      <InvoiceContent />
    </Suspense>
  );
}
