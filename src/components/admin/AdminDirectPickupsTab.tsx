'use client';

import React, { useState } from 'react';
import {
  PhoneCall,
  Truck,
  CheckCircle2,
  MapPin,
  Users,
  Scale,
  Box,
  ArrowRightCircle,
  Clock,
} from 'lucide-react';
import { useLogistics } from '@/context/LogisticsContext';
import { DirectPickupStatus } from '@/types/logistics';
import { formatCurrency, formatDateTime } from '@/lib/utils';

const STATUS_BADGE: Record<DirectPickupStatus, string> = {
  'Pending Owner Review': 'bg-amber-50 text-amber-700 border-amber-200',
  'Owner Contacted': 'bg-blue-50 text-blue-700 border-blue-200',
  'Pickup Team Dispatched': 'bg-orange-50 text-brand-orange border-orange-200',
  'Converted to Shipment': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export function AdminDirectPickupsTab() {
  const {
    directPickupRequests,
    drivers,
    settings,
    updateDirectPickupRequest,
    convertDirectPickupToShipment,
  } = useLogistics();

  const [statusFilter, setStatusFilter] = useState<'All' | DirectPickupStatus>('All');
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});
  const [quoteMap, setQuoteMap] = useState<Record<string, string>>({});
  const [driverMap, setDriverMap] = useState<Record<string, string>>({});

  const filtered = directPickupRequests.filter((r) =>
    statusFilter === 'All' ? true : r.status === statusFilter
  );

  const pendingCount = directPickupRequests.filter((r) => r.status === 'Pending Owner Review').length;

  return (
    <div className="space-y-5">
      {/* Header & Filters */}
      <div className="bg-navy text-white rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-brand-orange">
            Owner Direct Pickup Desk
          </span>
          <h2 className="text-lg sm:text-xl font-extrabold mt-0.5">
            Heavy, Bulk &amp; Assisted Direct Pickup Requests
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Contact customers directly, share custom freight quotes, dispatch heavy pickup vehicles, or convert
            requests into live tracked shipments.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-white/10 border border-white/15 text-center">
            <p className="text-xl font-extrabold text-brand-orange">{pendingCount}</p>
            <p className="text-[10px] text-slate-300 uppercase">Pending Review</p>
          </div>
          <div className="px-4 py-2 rounded-xl bg-white/10 border border-white/15 text-center">
            <p className="text-xl font-extrabold text-white">{directPickupRequests.length}</p>
            <p className="text-[10px] text-slate-300 uppercase">Total Requests</p>
          </div>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            'All',
            'Pending Owner Review',
            'Owner Contacted',
            'Pickup Team Dispatched',
            'Converted to Shipment',
          ] as const
        ).map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
              statusFilter === st
                ? 'bg-navy text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:border-brand-orange'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Request Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 text-sm text-slate-500">
          No direct pickup requests in this view.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((req) => {
            const noteValue = notesMap[req.id] ?? req.ownerNotes ?? '';
            const quoteValue = quoteMap[req.id] ?? (req.quotedAmount ? String(req.quotedAmount) : '');
            const selectedDriver = driverMap[req.id] ?? req.assignedDriverId ?? drivers[0]?.id ?? '';
            const assignedDriverObj = drivers.find((d) => d.id === req.assignedDriverId);

            return (
              <div
                key={req.id}
                className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-navy text-sm">{req.requestCode}</span>
                      <span className="px-2.5 py-0.5 rounded-md bg-navy-50 text-navy text-[11px] font-bold">
                        {req.reason}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-semibold">
                        Prefers: {req.contactPreference}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-navy mt-1.5">
                      {req.customerName}
                      {req.companyName ? ` • ${req.companyName}` : ''} —{' '}
                      <span className="font-mono text-brand-orange">{req.customerPhone}</span>
                    </p>
                    <p className="text-xs text-slate-600 mt-1 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                      {req.pickupAddress}, {req.pickupCity}
                      {req.destinationCity ? ` → ${req.destinationCity}` : ' (Destination TBD)'}
                    </p>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold border whitespace-nowrap ${STATUS_BADGE[req.status]}`}
                  >
                    {req.status}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-brand-surface text-xs text-slate-700 space-y-2">
                  <p className="font-medium text-navy">{req.loadDescription}</p>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-semibold text-navy">
                      Weight: {req.estimatedWeightRange}
                    </span>
                    {req.approxItemCount && (
                      <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-semibold text-navy">
                        Count: {req.approxItemCount}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-semibold text-navy">
                      Vehicle: {req.preferredVehicle}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <Clock className="w-3 h-3" /> {req.preferredPickupDate} ({req.preferredTimeWindow})
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {req.needsLoadingCrew && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-brand-orange-light text-brand-orange font-bold text-[10px]">
                        <Users className="w-3 h-3" /> Needs Loading Helpers
                      </span>
                    )}
                    {req.needsOnSiteWeighing && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-bold text-[10px]">
                        <Scale className="w-3 h-3" /> On-Site Weighing
                      </span>
                    )}
                    {req.needsHeavyPackaging && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 font-bold text-[10px]">
                        <Box className="w-3 h-3" /> Heavy Packaging / Crating
                      </span>
                    )}
                  </div>
                </div>

                {/* Owner / Dispatcher Action Controls */}
                {req.status !== 'Converted to Shipment' ? (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-2 border-t border-slate-100">
                    <div className="lg:col-span-5">
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Owner Callback / Quote Notes
                      </label>
                      <input
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-navy focus:outline-none focus:border-brand-orange"
                        placeholder="e.g. Called customer, confirmed truck + 2 helpers..."
                        value={noteValue}
                        onChange={(e) => setNotesMap({ ...notesMap, [req.id]: e.target.value })}
                      />
                    </div>
                    <div className="lg:col-span-2">
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Custom Quote ({settings.currencySymbol})
                      </label>
                      <input
                        type="number"
                        min={0}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-navy focus:outline-none focus:border-brand-orange"
                        placeholder="e.g. 5500"
                        value={quoteValue}
                        onChange={(e) => setQuoteMap({ ...quoteMap, [req.id]: e.target.value })}
                      />
                    </div>
                    <div className="lg:col-span-5 flex flex-wrap items-end gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateDirectPickupRequest(req.id, {
                            status: 'Owner Contacted',
                            ownerNotes: noteValue.trim() || 'Owner contacted customer and confirmed pickup details.',
                            quotedAmount: quoteValue ? Number(quoteValue) : req.quotedAmount,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        Mark Owner Contacted
                      </button>

                      <div className="flex items-center gap-1.5">
                        <select
                          value={selectedDriver}
                          onChange={(e) => setDriverMap({ ...driverMap, [req.id]: e.target.value })}
                          className="px-2.5 py-2 rounded-xl border border-slate-200 text-xs text-navy bg-white"
                        >
                          {drivers.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name} ({d.vehicleType})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            updateDirectPickupRequest(req.id, {
                              status: 'Pickup Team Dispatched',
                              assignedDriverId: selectedDriver,
                              ownerNotes:
                                noteValue.trim() ||
                                'Direct pickup team & vehicle dispatched to customer location.',
                              quotedAmount: quoteValue ? Number(quoteValue) : req.quotedAmount,
                            })
                          }
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold transition whitespace-nowrap"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          Dispatch Team
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => convertDirectPickupToShipment(req.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-navy hover:bg-navy-700 text-white text-xs font-bold transition"
                      >
                        <ArrowRightCircle className="w-3.5 h-3.5 text-brand-orange" />
                        Convert to Live Shipment
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
                    <span className="inline-flex items-center gap-1.5 font-bold">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Converted to Live Shipment:{' '}
                      <span className="font-mono">{req.convertedTrackingNumber}</span>
                    </span>
                    <div className="flex items-center gap-3">
                      {req.quotedAmount && (
                        <span className="font-bold">
                          Quoted: {formatCurrency(req.quotedAmount, settings.currencySymbol)}
                        </span>
                      )}
                      {assignedDriverObj && (
                        <span>
                          Driver: <strong>{assignedDriverObj.name}</strong> ({assignedDriverObj.vehicleNumber})
                        </span>
                      )}
                    </div>
                  </div>
                )}

                <p className="text-[10px] text-slate-400">Submitted {formatDateTime(req.createdAt)}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
