'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Loader2 } from 'lucide-react';
import { Shipment } from '@/types/logistics';
import { useLogistics } from '@/context/LogisticsContext';
import { ShippingLabel } from '@/components/ShippingLabel';
import { InvoiceDocument } from '@/components/documents/InvoiceDocument';
import { downloadElementAsPdf } from '@/lib/pdf';

export type DocumentKind = 'label' | 'invoice';

interface DownloadPdfButtonProps {
  kind: DocumentKind;
  shipment: Shipment;
  children?: React.ReactNode;
  className?: string;
  title?: string;
}

export const documentFilename = (kind: DocumentKind, trackingNumber: string) =>
  kind === 'label' ? `Label-${trackingNumber}.pdf` : `Invoice-INV-${trackingNumber}.pdf`;

/**
 * Renders the document off-screen at its real size, converts it to a PDF of the
 * exact page size (4×6 in label / A4 invoice) and downloads it.
 */
export function DownloadPdfButton({ kind, shipment, children, className, title }: DownloadPdfButtonProps) {
  const { settings, pricingRules, addToast } = useLogistics();
  const [busy, setBusy] = useState(false);
  const docRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!busy) return;
    let cancelled = false;
    (async () => {
      // let the off-screen document (and its barcode) render
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await new Promise((r) => setTimeout(r, 120));
      const el = docRef.current?.firstElementChild as HTMLElement | null;
      try {
        if (!el) throw new Error('Document not rendered');
        await downloadElementAsPdf(el, kind === 'label' ? 'label-4x6' : 'a4', documentFilename(kind, shipment.trackingNumber));
        if (!cancelled) addToast('PDF downloaded', documentFilename(kind, shipment.trackingNumber), 'success');
      } catch {
        if (!cancelled) addToast('Download failed', 'Could not create the PDF. Please try again.', 'error');
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [busy, kind, shipment.trackingNumber, addToast]);

  return (
    <>
      <button
        type="button"
        onClick={() => setBusy(true)}
        disabled={busy}
        title={title || `Download ${kind} as PDF`}
        data-download={kind}
        className={
          className ||
          'inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white text-navy text-xs font-semibold hover:border-brand-orange disabled:opacity-60 transition'
        }
      >
        {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
        {busy ? 'Preparing…' : children || 'Download PDF'}
      </button>
      {busy &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={docRef}
            aria-hidden="true"
            style={{ position: 'fixed', left: -10000, top: 0, pointerEvents: 'none', zIndex: -1 }}
          >
            {kind === 'label' ? (
              <ShippingLabel shipment={shipment} settings={settings} />
            ) : (
              <InvoiceDocument shipment={shipment} settings={settings} pricingRules={pricingRules} />
            )}
          </div>,
          document.body
        )}
    </>
  );
}
