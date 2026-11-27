'use client';

import React from 'react';
import { CompanySettings, PricingRule, Shipment } from '@/types/logistics';
import { calculateShippingPrice } from '@/lib/pricing';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils';

interface InvoiceDocumentProps {
  shipment: Shipment;
  settings: CompanySettings;
  pricingRules: PricingRule[];
}

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigits(n: number) {
  return n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? ' ' + ONES[n % 10] : ''}`;
}

/** Indian numbering (lakh / crore) amount in words */
export function amountInWords(n: number): string {
  n = Math.round(n);
  if (n === 0) return 'Zero';
  const parts: string[] = [];
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const hundred = Math.floor((n % 1000) / 100);
  const rest = n % 100;
  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (hundred) parts.push(`${ONES[hundred]} Hundred`);
  if (rest) parts.push(`${parts.length ? 'and ' : ''}${twoDigits(rest)}`);
  return parts.join(' ');
}

/**
 * A4 tax invoice (210 × 297 mm). Shows a full charge breakdown when it can be
 * reproduced from the pricing rules, otherwise freight + tax derived from the total.
 * GST is split CGST+SGST for intra-state and IGST for inter-state shipments.
 */
export function InvoiceDocument({ shipment, settings, pricingRules }: InvoiceDocumentProps) {
  const cur = settings.currencySymbol;
  const isInterstate = shipment.sender.state.trim().toLowerCase() !== shipment.receiver.state.trim().toLowerCase();
  const isCod = shipment.paymentMethod === 'Cash on Delivery (COD)';
  const taxPct = settings.taxPercent;

  const est = calculateShippingPrice({
    serviceType: shipment.serviceType,
    weightKg: shipment.weightKg,
    lengthCm: shipment.dimensionsCm.length,
    widthCm: shipment.dimensionsCm.width,
    heightCm: shipment.dimensionsCm.height,
    isInterstate,
    isCod,
    rules: pricingRules,
    taxPercent: taxPct,
  });
  const exact = est.total === shipment.amount;

  const lines: { label: string; detail?: string; amount: number }[] = exact
    ? [
        { label: `${shipment.serviceType} — base freight`, detail: `${shipment.sender.city} → ${shipment.receiver.city}`, amount: est.baseRate },
        { label: 'Weight charge', detail: `${est.chargeableWeightKg} kg chargeable (actual ${shipment.weightKg} kg)`, amount: est.weightCharge },
        ...(est.zoneSurcharge ? [{ label: 'Inter-state zone surcharge', amount: est.zoneSurcharge }] : []),
        ...(est.codFee ? [{ label: 'COD handling fee', amount: est.codFee }] : []),
      ]
    : [
        {
          label: `${shipment.serviceType} — freight charges`,
          detail: `${shipment.sender.city} → ${shipment.receiver.city} • ${shipment.weightKg} kg`,
          amount: Math.round(shipment.amount / (1 + taxPct / 100)),
        },
      ];
  const subtotal = lines.reduce((a, l) => a + l.amount, 0);
  const tax = shipment.amount - subtotal;
  const half = Math.round(tax / 2);

  const paid = ['Paid', 'COD Collected'].includes(shipment.paymentStatus);
  const invoiceNo = `INV-${shipment.trackingNumber}`;

  return (
    <div
      className="invoice-sheet w-[210mm] h-[297mm] bg-white text-slate-900 font-sans flex flex-col px-[14mm] py-[14mm] overflow-hidden"
      data-invoice={shipment.trackingNumber}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-6 pb-5 border-b-2 border-slate-900">
        <div>
          <p className="text-[26px] font-extrabold leading-none text-[#101F36]">
            Demo <span className="text-[#F28C28]">Logistics</span>
          </p>
          <p className="text-[10px] text-slate-500 mt-1">{settings.tagline}</p>
          <p className="text-[10px] text-slate-600 mt-2 max-w-[80mm] leading-snug">{settings.headquarters}</p>
          <p className="text-[10px] text-slate-600">
            {settings.supportPhone} • {settings.supportEmail}
          </p>
          <p className="text-[10px] text-slate-600 mt-0.5">GSTIN: 33AAACS0000D1Z5 (demo)</p>
        </div>
        <div className="text-right">
          <p className="text-[20px] font-extrabold tracking-wide text-[#101F36]">TAX INVOICE</p>
          <table className="mt-2 ml-auto text-[10.5px]">
            <tbody>
              <tr>
                <td className="pr-3 text-slate-500">Invoice No.</td>
                <td className="font-bold font-mono">{invoiceNo}</td>
              </tr>
              <tr>
                <td className="pr-3 text-slate-500">Invoice Date</td>
                <td className="font-semibold">{formatDate(shipment.createdAt)}</td>
              </tr>
              <tr>
                <td className="pr-3 text-slate-500">Tracking No.</td>
                <td className="font-bold font-mono">{shipment.trackingNumber}</td>
              </tr>
              <tr>
                <td className="pr-3 text-slate-500">Place of Supply</td>
                <td className="font-semibold">{shipment.sender.state}</td>
              </tr>
            </tbody>
          </table>
          <span
            className={`inline-block mt-2 px-3 py-1 rounded text-[10px] font-extrabold uppercase tracking-wider ${
              paid ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
            }`}
          >
            {shipment.paymentStatus}
          </span>
        </div>
      </div>

      {/* Parties */}
      <div className="grid grid-cols-2 gap-6 py-5 border-b border-slate-200 text-[11px] leading-snug">
        <div>
          <p className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">Billed To (Sender)</p>
          <p className="font-bold text-[13px]">{shipment.sender.name}</p>
          {shipment.sender.company && <p className="font-semibold">{shipment.sender.company}</p>}
          <p>{shipment.sender.street}</p>
          <p>
            {shipment.sender.city}, {shipment.sender.state} {shipment.sender.postalCode}
          </p>
          <p>{shipment.sender.phone}</p>
          {shipment.sender.email && <p>{shipment.sender.email}</p>}
        </div>
        <div>
          <p className="text-[9.5px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">Consignee (Receiver)</p>
          <p className="font-bold text-[13px]">{shipment.receiver.name}</p>
          {shipment.receiver.company && <p className="font-semibold">{shipment.receiver.company}</p>}
          <p>{shipment.receiver.street}</p>
          <p>
            {shipment.receiver.city}, {shipment.receiver.state} {shipment.receiver.postalCode}
          </p>
          <p>{shipment.receiver.phone}</p>
        </div>
      </div>

      {/* Shipment facts */}
      <div className="grid grid-cols-5 gap-0 my-5 border border-slate-300 rounded text-[10px] text-center">
        {[
          ['Service', shipment.serviceType],
          ['Contents', shipment.parcelDescription],
          ['Weight / Pieces', `${shipment.weightKg} kg / ${shipment.quantity}`],
          ['Dimensions', `${shipment.dimensionsCm.length}×${shipment.dimensionsCm.width}×${shipment.dimensionsCm.height} cm`],
          ['Payment Mode', shipment.paymentMethod],
        ].map(([k, v], i) => (
          <div key={k} className={`px-2 py-2 ${i < 4 ? 'border-r border-slate-300' : ''}`}>
            <p className="font-bold uppercase text-slate-500 text-[8.5px]">{k}</p>
            <p className="font-semibold mt-0.5 leading-tight">{v}</p>
          </div>
        ))}
      </div>

      {/* Line items */}
      <table className="w-full text-[11px] border-collapse">
        <thead>
          <tr className="bg-[#101F36] text-white">
            <th className="text-left font-bold px-3 py-2 w-8">#</th>
            <th className="text-left font-bold px-3 py-2">Description</th>
            <th className="text-left font-bold px-3 py-2 w-24">SAC</th>
            <th className="text-right font-bold px-3 py-2 w-28">Amount</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l, i) => (
            <tr key={l.label} className="border-b border-slate-200">
              <td className="px-3 py-2 align-top">{i + 1}</td>
              <td className="px-3 py-2">
                <p className="font-semibold">{l.label}</p>
                {l.detail && <p className="text-[9.5px] text-slate-500">{l.detail}</p>}
              </td>
              <td className="px-3 py-2 align-top text-slate-600">996812</td>
              <td className="px-3 py-2 text-right align-top font-semibold">{formatCurrency(l.amount, cur)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div className="flex justify-between gap-8 mt-4">
        <div className="text-[10px] text-slate-600 max-w-[95mm]">
          <p className="font-bold text-slate-800">Amount in words</p>
          <p className="mt-0.5">Indian Rupees {amountInWords(shipment.amount)} Only</p>
          {shipment.codAmount > 0 && (
            <p className="mt-2">
              <span className="font-bold text-slate-800">COD to collect from receiver:</span>{' '}
              {formatCurrency(shipment.codAmount, cur)} (goods value, not part of this invoice)
            </p>
          )}
        </div>
        <table className="text-[11px] min-w-[72mm]">
          <tbody>
            <tr>
              <td className="py-1 text-slate-600">Taxable value</td>
              <td className="py-1 text-right font-semibold">{formatCurrency(subtotal, cur)}</td>
            </tr>
            {isInterstate ? (
              <tr>
                <td className="py-1 text-slate-600">IGST @ {taxPct}%</td>
                <td className="py-1 text-right font-semibold">{formatCurrency(tax, cur)}</td>
              </tr>
            ) : (
              <>
                <tr>
                  <td className="py-1 text-slate-600">CGST @ {taxPct / 2}%</td>
                  <td className="py-1 text-right font-semibold">{formatCurrency(half, cur)}</td>
                </tr>
                <tr>
                  <td className="py-1 text-slate-600">SGST @ {taxPct / 2}%</td>
                  <td className="py-1 text-right font-semibold">{formatCurrency(tax - half, cur)}</td>
                </tr>
              </>
            )}
            <tr className="border-t-2 border-slate-900">
              <td className="pt-2 font-extrabold text-[13px]">Total</td>
              <td className="pt-2 text-right font-extrabold text-[13px]">{formatCurrency(shipment.amount, cur)}</td>
            </tr>
            <tr>
              <td className="py-1 text-slate-600">{paid ? 'Amount received' : 'Balance due'}</td>
              <td className="py-1 text-right font-bold">{formatCurrency(shipment.amount, cur)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Delivery confirmation (if delivered) */}
      {shipment.proofOfDelivery && (
        <div className="mt-5 p-3 rounded border border-emerald-300 bg-emerald-50 text-[10px] text-emerald-900">
          <span className="font-bold">Delivered:</span> {formatDateTime(shipment.proofOfDelivery.deliveredAt)} to{' '}
          {shipment.proofOfDelivery.receiverName} — OTP verified, signature on file.
        </div>
      )}

      {/* Footer */}
      <div className="mt-auto pt-5 border-t border-slate-200 flex items-end justify-between text-[9.5px] text-slate-500">
        <div className="max-w-[120mm] leading-snug">
          <p className="font-bold text-slate-700">Terms</p>
          <p>Freight charges are non-refundable once the parcel is picked up. Claims must be raised within 7 days of delivery.</p>
          <p className="mt-1">This is a computer-generated demo invoice and does not require a signature.</p>
        </div>
        <div className="text-right">
          <p className="font-extrabold text-[#101F36] text-[12px]">{settings.companyName}</p>
          <p>Authorised Signatory</p>
        </div>
      </div>
    </div>
  );
}
