'use client';

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, ImageOff, Loader2, PenTool, X } from 'lucide-react';
import { Shipment } from '@/types/logistics';
import { useMedia } from '@/lib/mediaStore';
import { formatDateTime } from '@/lib/utils';

interface ProofPhotosProps {
  shipment: Shipment;
  /** Driver selfies are for operations staff only */
  showSelfies: boolean;
  compact?: boolean;
}

/** Pickup & delivery proof: photos taken by the driver + the receiver's signature. */
export function ProofPhotos({ shipment, showSelfies, compact }: ProofPhotosProps) {
  const pick = shipment.pickupProof;
  const pod = shipment.proofOfDelivery;
  if (!pick && !pod) return null;

  const pickupItems = [
    ...(showSelfies && pick?.selfiePhotoId ? [{ id: pick.selfiePhotoId, label: 'Driver selfie with parcel' }] : []),
    ...(pick?.parcelPhotoId ? [{ id: pick.parcelPhotoId, label: 'Parcel at pickup' }] : []),
  ];
  const deliveryItems = [
    ...(showSelfies && pod?.selfiePhotoId ? [{ id: pod.selfiePhotoId, label: 'Driver selfie at doorstep' }] : []),
    ...(pod?.parcelPhotoId ? [{ id: pod.parcelPhotoId, label: 'Parcel handed over' }] : []),
    ...(pod?.signatureImageId ? [{ id: pod.signatureImageId, label: 'Receiver signature', signature: true }] : []),
  ];

  return (
    <div className="space-y-3" data-testid="proof-photos">
      {pickupItems.length > 0 && (
        <Group title="Pickup proof" when={pick?.capturedAt} items={pickupItems} compact={compact} />
      )}
      {deliveryItems.length > 0 && (
        <Group title="Delivery proof" when={pod?.deliveredAt} items={deliveryItems} compact={compact} />
      )}
    </div>
  );
}

function Group({
  title,
  when,
  items,
  compact,
}: {
  title: string;
  when?: string;
  items: { id: string; label: string; signature?: boolean }[];
  compact?: boolean;
}) {
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
        <Camera className="w-3.5 h-3.5 text-brand-orange" /> {title}
        {when && <span className="normal-case font-semibold tracking-normal text-slate-400">• {formatDateTime(when)}</span>}
      </p>
      <div className={`grid gap-2 ${compact ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-3'}`}>
        {items.map((it) => (
          <Thumb key={it.id} id={it.id} label={it.label} signature={it.signature} />
        ))}
      </div>
    </div>
  );
}

function Thumb({ id, label, signature }: { id: string; label: string; signature?: boolean }) {
  const { media, loading } = useMedia(id);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => media && setOpen(true)}
        className="group text-left rounded-xl border border-slate-200 bg-white overflow-hidden hover:border-brand-orange transition"
        data-proof-thumb={label}
        data-loaded={media ? 'yes' : 'no'}
      >
        <div className={`aspect-[4/3] flex items-center justify-center ${signature ? 'bg-white' : 'bg-slate-100'}`}>
          {loading ? (
            <Loader2 className="w-5 h-5 text-slate-300 animate-spin" />
          ) : media ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={media.dataUrl}
              alt={label}
              className={`w-full h-full ${signature ? 'object-contain p-2' : 'object-cover'}`}
            />
          ) : (
            <span className="flex flex-col items-center gap-1 text-[10px] text-slate-400 px-2 text-center">
              <ImageOff className="w-5 h-5" /> Stored on the driver&apos;s device
            </span>
          )}
        </div>
        <p className="px-2 py-1.5 text-[10px] font-semibold text-navy flex items-center gap-1">
          {signature ? <PenTool className="w-3 h-3 text-brand-orange" /> : <Camera className="w-3 h-3 text-brand-orange" />}
          {label}
        </p>
      </button>
      {open &&
        media &&
        createPortal(
          <div
            className="fixed inset-0 z-[110] bg-black/85 flex items-center justify-center p-4"
            onClick={() => setOpen(false)}
            role="dialog"
            aria-label={label}
          >
            <button className="absolute top-4 right-4 p-2 rounded-full bg-white/15 text-white" aria-label="Close">
              <X className="w-5 h-5" />
            </button>
            <figure className="max-w-3xl w-full" onClick={(e) => e.stopPropagation()}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={media.dataUrl}
                alt={label}
                className={`w-full max-h-[80vh] object-contain rounded-xl ${signature ? 'bg-white p-4' : ''}`}
              />
              <figcaption className="mt-2 text-center text-xs text-slate-200">
                {label} • captured {formatDateTime(media.capturedAt)}
              </figcaption>
            </figure>
          </div>,
          document.body
        )}
    </>
  );
}
