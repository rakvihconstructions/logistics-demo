'use client';

import React, { useState } from 'react';
import {
  MapPin,
  Package,
  Truck,
  CheckCircle2,
  Printer,
  FileText,
  Clock,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { Shipment } from '@/types/logistics';
import { Modal } from './Modal';
import { ShippingLabel } from './ShippingLabel';
import { DownloadPdfButton } from './documents/DownloadPdfButton';
import { ProofPhotos } from './ProofPhotos';
import { PaymentBadge, StatusBadge } from './StatusBadge';
import { formatCurrency, formatDate, formatDateTime, getStageIndex, SHIPMENT_STAGES } from '@/lib/utils';
import { useLogistics } from '@/context/LogisticsContext';

interface ShipmentDetailModalProps {
  shipment: Shipment | null;
  onClose: () => void;
}

export function ShipmentDetailModal({ shipment, onClose }: ShipmentDetailModalProps) {
  const { drivers, settings, currentUser } = useLogistics();
  const [view, setView] = useState<'details' | 'label' | 'invoice'>('details');

  if (!shipment) return null;

  const pickupDriver = drivers.find((d) => d.id === shipment.assignedPickupDriverId);
  const deliveryDriver = drivers.find((d) => d.id === shipment.assignedDeliveryDriverId);
  const stageIdx = getStageIndex(shipment.status);

  return (
    <Modal
      open={!!shipment}
      onClose={onClose}
      title={`Shipment ${shipment.trackingNumber}`}
      subtitle={`${shipment.serviceType} • Created ${formatDateTime(shipment.createdAt)}`}
      size="lg"
    >
      {/* View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <StatusBadge status={shipment.status} />
          <PaymentBadge status={shipment.paymentStatus} />
        </div>
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setView('details')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              view === 'details' ? 'bg-white text-navy shadow-sm' : 'text-slate-600 hover:text-navy'
            }`}
          >
            Overview &amp; Timeline
          </button>
          <button
            onClick={() => setView('label')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              view === 'label' ? 'bg-white text-navy shadow-sm' : 'text-slate-600 hover:text-navy'
            }`}
          >
            <Printer className="w-3.5 h-3.5" />
            Shipping Label
          </button>
          <button
            onClick={() => setView('invoice')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              view === 'invoice' ? 'bg-white text-navy shadow-sm' : 'text-slate-600 hover:text-navy'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Invoice
          </button>
        </div>
      </div>

      {view === 'details' && (
        <div className="space-y-5">
          {/* Progress Bar */}
          <div className="bg-brand-surface rounded-xl p-4 border border-slate-200/70">
            <div className="flex items-center justify-between text-xs font-semibold text-navy mb-2">
              <span>{shipment.sender.city}</span>
              <span className="text-brand-orange">Est. Delivery: {formatDate(shipment.estimatedDelivery)}</span>
              <span>{shipment.receiver.city}</span>
            </div>
            <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-brand-orange rounded-full transition-all duration-500"
                style={{ width: `${Math.max(10, ((stageIdx + 1) / SHIPMENT_STAGES.length) * 100)}%` }}
              />
            </div>
          </div>

          {shipment.exceptionReason && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="text-xs text-rose-800">
                <p className="font-bold">Exception Flagged: {shipment.exceptionReason}</p>
                {shipment.exceptionNotes && <p className="mt-0.5">{shipment.exceptionNotes}</p>}
              </div>
            </div>
          )}

          {/* Sender & Receiver */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                <MapPin className="w-3.5 h-3.5 text-brand-orange" />
                Sender (Pickup)
              </div>
              <p className="font-bold text-navy text-sm">{shipment.sender.name}</p>
              {shipment.sender.company && <p className="text-xs text-slate-500">{shipment.sender.company}</p>}
              <p className="text-xs text-slate-600 mt-1">
                {shipment.sender.street}, {shipment.sender.city}, {shipment.sender.state} - {shipment.sender.postalCode}
              </p>
              <p className="text-xs text-slate-500 mt-1">{shipment.sender.phone}</p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                Receiver (Delivery)
              </div>
              <p className="font-bold text-navy text-sm">{shipment.receiver.name}</p>
              {shipment.receiver.company && <p className="text-xs text-slate-500">{shipment.receiver.company}</p>}
              <p className="text-xs text-slate-600 mt-1">
                {shipment.receiver.street}, {shipment.receiver.city}, {shipment.receiver.state} - {shipment.receiver.postalCode}
              </p>
              <p className="text-xs text-slate-500 mt-1">{shipment.receiver.phone}</p>
            </div>
          </div>

          {/* Parcel & Assignment */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Package className="w-3.5 h-3.5 text-brand-orange" /> Parcel Specs
              </div>
              <p className="text-sm font-bold text-navy mt-1">{shipment.parcelDescription}</p>
              <p className="text-xs text-slate-600 mt-0.5">
                {shipment.weightKg} kg • Qty {shipment.quantity} • {shipment.dimensionsCm.length}×{shipment.dimensionsCm.width}×{shipment.dimensionsCm.height} cm
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Truck className="w-3.5 h-3.5 text-brand-orange" /> Assigned Partners
              </div>
              <p className="text-xs text-slate-600 mt-1">
                <span className="font-semibold text-navy">Pickup:</span> {pickupDriver ? `${pickupDriver.name} (${pickupDriver.vehicleNumber})` : 'Unassigned'}
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                <span className="font-semibold text-navy">Delivery:</span> {deliveryDriver ? `${deliveryDriver.name} (${deliveryDriver.vehicleNumber})` : 'Unassigned'}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <ShieldCheck className="w-3.5 h-3.5 text-brand-orange" /> Charges &amp; Demo OTP
              </div>
              <p className="text-sm font-bold text-navy mt-1">
                {formatCurrency(shipment.amount, settings.currencySymbol)}{' '}
                <span className="text-xs font-normal text-slate-500">({shipment.paymentMethod})</span>
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                Receiver OTP (Demo): <span className="font-mono font-bold text-brand-orange">{shipment.deliveryOtp}</span>
              </p>
            </div>
          </div>

          {/* Proof of Delivery */}
          {shipment.proofOfDelivery && (
            <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
              <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                <CheckCircle2 className="w-4 h-4" />
                Proof of Delivery Recorded
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-2.5 text-xs text-emerald-900">
                <div>
                  <span className="text-emerald-700 block">Received By</span>
                  <span className="font-semibold">{shipment.proofOfDelivery.receiverName}</span>
                </div>
                <div>
                  <span className="text-emerald-700 block">OTP Verification</span>
                  <span className="font-semibold">{shipment.proofOfDelivery.otpVerified ? 'Verified' : 'N/A'}</span>
                </div>
                <div>
                  <span className="text-emerald-700 block">Signature</span>
                  <span className="font-serif italic font-semibold">{shipment.proofOfDelivery.signatureText}</span>
                </div>
                <div>
                  <span className="text-emerald-700 block">Delivered At</span>
                  <span className="font-semibold">{formatDateTime(shipment.proofOfDelivery.deliveredAt)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Pickup & delivery photos + signature */}
          {(shipment.pickupProof || shipment.proofOfDelivery) && (
            <ProofPhotos shipment={shipment} showSelfies={currentUser?.role !== 'customer'} />
          )}

          {/* Tracking History */}
          <div>
            <h4 className="text-sm font-bold text-navy mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4 text-brand-orange" />
              Tracking History ({shipment.history.length} events)
            </h4>
            <div className="space-y-3 border-l-2 border-slate-200 pl-4 ml-2">
              {[...shipment.history].reverse().map((ev, idx) => (
                <div key={ev.id} className="relative">
                  <span
                    className={`absolute -left-[23px] top-1 w-3 h-3 rounded-full border-2 border-white ${
                      idx === 0 ? 'bg-brand-orange ring-4 ring-brand-orange/20' : 'bg-navy-400'
                    }`}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-navy">{ev.status}</span>
                    <span className="text-xs text-slate-400">{formatDateTime(ev.timestamp)}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">{ev.note}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {ev.location} • {ev.actor}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {view === 'label' && (
        <div className="space-y-4">
          <div className="flex justify-center overflow-x-auto">
            {/* on-screen preview scaled down; printing uses the dedicated 4x6 label page */}
            <div className="origin-top scale-[0.85] -mb-[0.9in] shrink-0">
              <ShippingLabel shipment={shipment} settings={settings} />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <a
              href={`/label?id=${shipment.trackingNumber}&print=1`}
              target="_blank"
              rel="opener"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-orange text-white text-xs font-bold hover:bg-brand-orange-hover transition"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Label (4×6)
            </a>
            <DownloadPdfButton kind="label" shipment={shipment}>
              Download PDF (4×6)
            </DownloadPdfButton>
          </div>
        </div>
      )}

      {view === 'invoice' && (
        <div className="border border-slate-200 rounded-2xl p-6 bg-white space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h4 className="text-xl font-extrabold text-navy">
                Demo <span className="text-brand-orange">Logistics</span> Invoice
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">{settings.headquarters}</p>
            </div>
            <div className="text-right text-xs">
              <p className="font-bold text-navy">INV-{shipment.trackingNumber}</p>
              <p className="text-slate-500">Date: {formatDate(shipment.createdAt)}</p>
              <p className="text-emerald-600 font-semibold mt-1">{shipment.paymentStatus}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <p className="text-slate-400 font-bold uppercase text-[10px]">Billed To</p>
              <p className="font-bold text-navy text-sm mt-0.5">{shipment.sender.name}</p>
              <p className="text-slate-600">{shipment.sender.street}, {shipment.sender.city}</p>
              <p className="text-slate-500">{shipment.sender.phone}</p>
            </div>
            <div className="sm:text-right">
              <p className="text-slate-400 font-bold uppercase text-[10px]">Consignment</p>
              <p className="font-bold text-navy mt-0.5">{shipment.trackingNumber}</p>
              <p className="text-slate-600">{shipment.serviceType} • {shipment.weightKg} kg</p>
              <p className="text-slate-500">Payment: {shipment.paymentMethod}</p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="text-left px-4 py-2.5 font-semibold">Description</th>
                  <th className="text-right px-4 py-2.5 font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="px-4 py-3 text-navy font-medium">
                    {shipment.serviceType} — {shipment.parcelDescription} ({shipment.sender.city} to {shipment.receiver.city})
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-navy">
                    {formatCurrency(Math.round(shipment.amount / (1 + settings.taxPercent / 100)), settings.currencySymbol)}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2.5 text-slate-600">Taxes &amp; Surcharges ({settings.taxPercent}%)</td>
                  <td className="px-4 py-2.5 text-right text-slate-600">
                    {formatCurrency(
                      shipment.amount - Math.round(shipment.amount / (1 + settings.taxPercent / 100)),
                      settings.currencySymbol
                    )}
                  </td>
                </tr>
                <tr className="bg-navy-50/60 font-bold text-navy">
                  <td className="px-4 py-3">Total Charged (Demo Receipt)</td>
                  <td className="px-4 py-3 text-right text-base">
                    {formatCurrency(shipment.amount, settings.currencySymbol)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Full A4 tax invoice with GST breakdown.</span>
            <div className="flex flex-wrap items-center gap-2">
              <DownloadPdfButton kind="invoice" shipment={shipment}>
                Download PDF (A4)
              </DownloadPdfButton>
              <a
                href={`/invoice?id=${shipment.trackingNumber}&print=1`}
                target="_blank"
                rel="opener"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-orange text-white text-xs font-bold hover:bg-brand-orange-hover transition"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Invoice
              </a>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
