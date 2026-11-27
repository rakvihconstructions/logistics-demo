'use client';

import React, { useEffect, useRef } from 'react';
import JsBarcode from 'jsbarcode';
import { CompanySettings, Shipment } from '@/types/logistics';
import { formatCurrency, formatDate } from '@/lib/utils';

/** Real, scannable Code128 barcode (the standard used on courier labels). */
export function Barcode({ value, height = 64 }: { value: string; height?: number }) {
  const ref = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    try {
      JsBarcode(ref.current, value, {
        format: 'CODE128',
        displayValue: false,
        height,
        width: 2,
        // Code128 needs a blank "quiet zone" of >= 10 bar widths on each side to scan reliably
        margin: 0,
        marginLeft: 22,
        marginRight: 22,
        background: '#ffffff',
        lineColor: '#000000',
      });
      // Scale the vector barcode to the label width (uniform horizontal scaling keeps bar ratios valid)
      const w = ref.current.getAttribute('width')?.replace('px', '');
      const h = ref.current.getAttribute('height')?.replace('px', '');
      if (w && h && !ref.current.getAttribute('viewBox')) {
        ref.current.setAttribute('viewBox', `0 0 ${w} ${h}`);
      }
      ref.current.setAttribute('preserveAspectRatio', 'none');
      ref.current.style.width = '100%';
      ref.current.style.height = `${height}px`;
    } catch {
      // invalid value – leave empty rather than crash the label
    }
  }, [value, height]);

  return <svg ref={ref} role="img" aria-label={`Barcode ${value}`} data-barcode={value} />;
}

interface ShippingLabelProps {
  shipment: Shipment;
  settings: CompanySettings;
}

/**
 * 4 x 6 inch shipping label (standard courier / thermal printer size).
 * Pure black & white so it prints cleanly on any printer.
 * The delivery OTP is intentionally NOT printed — the label is on the outside of the box.
 */
export function ShippingLabel({ shipment, settings }: ShippingLabelProps) {
  const isCod = shipment.codAmount > 0;
  const { sender: from, receiver: to } = shipment;
  const dims = shipment.dimensionsCm;

  return (
    <div
      className="label-sheet w-[4in] h-[6in] bg-white text-black border-2 border-black flex flex-col overflow-hidden font-sans"
      data-label={shipment.trackingNumber}
    >
      {/* Header: carrier, service, payment */}
      <div className="flex items-stretch border-b-2 border-black">
        <div className="flex-1 px-3 py-2">
          <p className="text-[20px] font-extrabold leading-none tracking-tight">{settings.companyName}</p>
          <p className="text-[9px] font-semibold uppercase tracking-wider mt-1">{settings.supportPhone}</p>
        </div>
        <div className="px-3 py-2 border-l-2 border-black flex flex-col justify-center text-center">
          <p className="text-[9px] font-bold uppercase">Service</p>
          <p className="text-[12px] font-extrabold uppercase leading-tight">{shipment.serviceType}</p>
        </div>
        <div className="px-3 py-2 bg-black text-white flex flex-col justify-center text-center min-w-[1.1in]">
          <p className="text-[9px] font-bold uppercase">{isCod ? 'Collect COD' : 'Payment'}</p>
          <p className="text-[15px] font-extrabold leading-tight">
            {isCod ? formatCurrency(shipment.codAmount, settings.currencySymbol) : 'PREPAID'}
          </p>
        </div>
      </div>

      {/* Barcode */}
      <div className="px-2 pt-3 pb-2 border-b-2 border-black text-center">
        <Barcode value={shipment.trackingNumber} height={62} />
        <p className="font-mono font-extrabold text-[17px] tracking-[0.18em] mt-1">{shipment.trackingNumber}</p>
      </div>

      {/* Ship To – the most important block, largest text */}
      <div className="px-3 py-2 border-b-2 border-black flex-1 min-h-0">
        <div className="flex items-start justify-between gap-2">
          <p className="text-[10px] font-extrabold uppercase">Ship To</p>
          <p className="text-[10px] font-bold">{to.phone}</p>
        </div>
        <p className="text-[17px] font-extrabold leading-tight mt-0.5">{to.name}</p>
        {to.company && <p className="text-[11px] font-semibold">{to.company}</p>}
        <p className="text-[12px] leading-snug mt-0.5">{to.street}</p>
        <p className="text-[12px] font-bold leading-snug">
          {to.city}, {to.state}
        </p>
        <div className="mt-1.5 flex items-end justify-between">
          <p className="text-[10px] font-bold uppercase">PIN</p>
          <p className="text-[26px] font-extrabold leading-none tracking-wider">{to.postalCode}</p>
        </div>
      </div>

      {/* From */}
      <div className="px-3 py-1.5 border-b-2 border-black text-[10px] leading-snug">
        <p className="font-extrabold uppercase">From</p>
        <p className="font-bold">
          {from.name} • {from.phone}
        </p>
        <p>
          {from.street}, {from.city}, {from.state} {from.postalCode}
        </p>
      </div>

      {/* Parcel facts */}
      <div className="grid grid-cols-4 border-b-2 border-black text-center text-[9px]">
        <div className="py-1.5 border-r border-black">
          <p className="font-bold uppercase">Weight</p>
          <p className="text-[12px] font-extrabold">{shipment.weightKg} kg</p>
        </div>
        <div className="py-1.5 border-r border-black">
          <p className="font-bold uppercase">Pieces</p>
          <p className="text-[12px] font-extrabold">{shipment.quantity}</p>
        </div>
        <div className="py-1.5 border-r border-black">
          <p className="font-bold uppercase">Dims (cm)</p>
          <p className="text-[11px] font-extrabold">
            {dims.length}×{dims.width}×{dims.height}
          </p>
        </div>
        <div className="py-1.5">
          <p className="font-bold uppercase">Pickup</p>
          <p className="text-[11px] font-extrabold">{formatDate(shipment.pickupDate)}</p>
        </div>
      </div>

      {/* Footer */}
      <div className="px-3 py-1.5 text-[8.5px] leading-snug flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate">
            <span className="font-bold">Contents:</span> {shipment.parcelDescription}
          </p>
          <p>
            <span className="font-bold">Booked:</span> {formatDate(shipment.createdAt)} •{' '}
            <span className="font-bold">Route:</span> {from.city} → {to.city}
          </p>
        </div>
        <p className="font-bold text-right shrink-0">
          OTP required
          <br />
          at delivery
        </p>
      </div>
    </div>
  );
}
