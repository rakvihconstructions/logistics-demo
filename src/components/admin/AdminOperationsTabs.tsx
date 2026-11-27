'use client';

import React, { useState } from 'react';
import { Eye, Trash2, Search, UserCheck, Plus, ArrowUpDown, Truck } from 'lucide-react';
import { useLogistics } from '@/context/LogisticsContext';
import { Shipment, ShipmentStatus } from '@/types/logistics';
import { StatusBadge, PaymentBadge } from '@/components/StatusBadge';
import { ConfirmModal } from '@/components/ConfirmModal';
import { Modal } from '@/components/Modal';
import { BookingWizard } from '@/components/BookingWizard';
import { formatCurrency, formatDate } from '@/lib/utils';

const ALL_STATUSES: ShipmentStatus[] = [
  'Booking Confirmed',
  'Pickup Scheduled',
  'Picked Up',
  'Out for Delivery',
  'Delivered',
  'Delivery Failed',
  'Return to Sender',
  'On Hold',
  'Cancelled',
];

export function AdminShipmentsTab({
  onSelectShipment,
  filterMode = 'all',
}: {
  onSelectShipment: (s: Shipment) => void;
  filterMode?: 'all' | 'pickups' | 'deliveries';
}) {
  const {
    shipments,
    drivers,
    settings,
    updateShipmentStatus,
    assignDriverToShipment,
    deleteShipment,
  } = useLogistics();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [assignModal, setAssignModal] = useState<{ shipment: Shipment; type: 'pickup' | 'delivery' } | null>(null);
  const [selectedDriverId, setSelectedDriverId] = useState(drivers[0]?.id || '');

  const baseList = shipments.filter((s) => {
    if (filterMode === 'pickups') {
      return ['Booking Confirmed', 'Pickup Scheduled', 'Picked Up'].includes(s.status);
    }
    if (filterMode === 'deliveries') {
      return ['Out for Delivery', 'Delivered', 'Delivery Failed', 'Return to Sender'].includes(s.status);
    }
    return true;
  });

  const filtered = baseList
    .filter((s) => {
      const matchSearch =
        s.trackingNumber.toLowerCase().includes(search.toLowerCase()) ||
        s.sender.name.toLowerCase().includes(search.toLowerCase()) ||
        s.receiver.name.toLowerCase().includes(search.toLowerCase()) ||
        s.receiver.city.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === 'ALL' || s.status === statusFilter;
      return matchSearch && matchStatus;
    })
    .sort((a, b) =>
      sortAsc
        ? new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-card flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search tracking #, sender, receiver..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs text-navy focus:outline-none focus:border-brand-orange"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs text-navy bg-white focus:outline-none focus:border-brand-orange"
          >
            <option value="ALL">All Statuses</option>
            {ALL_STATUSES.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
          <button
            onClick={() => setSortAsc((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-navy hover:bg-slate-50"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            {sortAsc ? 'Oldest' : 'Newest'}
          </button>
        </div>

        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold transition"
        >
          <Plus className="w-4 h-4" />
          New Shipment
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Tracking #</th>
                <th className="text-left px-4 py-3 font-semibold">Route &amp; Parties</th>
                <th className="text-left px-4 py-3 font-semibold">Service / Weight</th>
                <th className="text-left px-4 py-3 font-semibold">Status</th>
                <th className="text-left px-4 py-3 font-semibold">Payment</th>
                <th className="text-left px-4 py-3 font-semibold">Assigned Driver</th>
                <th className="text-right px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    No shipments match the current filter.
                  </td>
                </tr>
              ) : (
                paginated.map((s) => {
                  const driver = drivers.find(
                    (d) => d.id === (s.assignedDeliveryDriverId || s.assignedPickupDriverId)
                  );
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <span className="font-mono font-bold text-navy block">{s.trackingNumber}</span>
                        <span className="text-[11px] text-slate-400">{formatDate(s.createdAt)}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-semibold text-navy block">
                          {s.sender.city} → {s.receiver.city}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {s.sender.name} → {s.receiver.name}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        <span className="block font-medium text-navy">{s.serviceType}</span>
                        <span className="text-[11px]">{s.weightKg} kg • {formatCurrency(s.amount, settings.currencySymbol)}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="space-y-1">
                          <StatusBadge status={s.status} />
                          <select
                            value={s.status}
                            onChange={(e) =>
                              updateShipmentStatus(
                                s.id,
                                e.target.value as ShipmentStatus,
                                `Admin manually updated status to ${e.target.value}.`
                              )
                            }
                            className="block mt-1 px-2 py-1 rounded-lg border border-slate-200 text-[11px] text-slate-600 bg-white"
                          >
                            {ALL_STATUSES.map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <PaymentBadge status={s.paymentStatus} />
                        {s.codAmount > 0 && (
                          <span className="block text-[10px] text-amber-700 font-semibold mt-0.5">
                            COD {formatCurrency(s.codAmount, settings.currencySymbol)}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {driver ? (
                          <div>
                            <span className="font-semibold text-navy block">{driver.name}</span>
                            <span className="text-[11px] text-slate-400">{driver.vehicleNumber}</span>
                          </div>
                        ) : (
                          <span className="text-amber-600 font-semibold">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-1.5">
                        <button
                          onClick={() =>
                            setAssignModal({
                              shipment: s,
                              type: filterMode === 'deliveries' || s.status === 'Delivery Failed' ? 'delivery' : 'pickup',
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-brand-orange-light text-brand-orange hover:bg-brand-orange hover:text-white font-semibold transition"
                          title="Assign Driver"
                        >
                          <UserCheck className="w-3.5 h-3.5" /> Assign
                        </button>
                        <button
                          onClick={() => onSelectShipment(s)}
                          className="p-1.5 rounded-lg bg-navy-50 text-navy hover:bg-navy hover:text-white transition"
                          title="View Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteId(s.id)}
                          className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white transition"
                          title="Delete Shipment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing {paginated.length} of {filtered.length} shipments
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
            >
              Prev
            </button>
            <span className="font-semibold text-navy">
              Page {page} / {totalPages}
            </span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Assign Driver Modal */}
      <Modal
        open={!!assignModal}
        onClose={() => setAssignModal(null)}
        title={`Assign Driver — ${assignModal?.shipment.trackingNumber || ''}`}
        subtitle="Select an available delivery partner and task type"
        size="sm"
      >
        {assignModal && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              {(['pickup', 'delivery'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setAssignModal({ ...assignModal, type: t })}
                  className={`py-2 rounded-xl text-xs font-bold border-2 capitalize transition ${
                    assignModal.type === t
                      ? 'border-brand-orange bg-brand-orange-light text-brand-orange'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  {t} Task
                </button>
              ))}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Delivery Partner</label>
              <select
                value={selectedDriverId}
                onChange={(e) => setSelectedDriverId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-navy"
              >
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.city} • {d.vehicleType} • {d.availability})
                  </option>
                ))}
              </select>
            </div>
            <button
              onClick={() => {
                if (selectedDriverId) {
                  assignDriverToShipment(assignModal.shipment.id, selectedDriverId, assignModal.type);
                }
                setAssignModal(null);
              }}
              className="w-full py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-bold flex items-center justify-center gap-2 transition"
            >
              <Truck className="w-4 h-4" /> Confirm Assignment
            </button>
          </div>
        )}
      </Modal>

      {/* Create Shipment Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Shipment (Admin)" size="xl">
        <BookingWizard onBooked={() => setCreateOpen(false)} />
      </Modal>

      <ConfirmModal
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => deleteId && deleteShipment(deleteId)}
        title="Delete Shipment?"
        message="This will permanently delete the shipment and its associated payment record from the demo storage."
        confirmLabel="Delete"
        destructive
      />
    </div>
  );
}
