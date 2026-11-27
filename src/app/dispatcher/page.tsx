'use client';

import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Inbox,
  Clock,
  Send,
  Truck,
  Map,
  AlertTriangle,
  UserCheck,
  CheckSquare,
  Square,
  Eye,
  RefreshCw,
  PhoneCall,
} from 'lucide-react';
import { PortalShell, PortalNavItem } from '@/components/PortalShell';
import { PortalLoginGate } from '@/components/PortalLoginGate';
import { StatusBadge } from '@/components/StatusBadge';
import { LiveTrackingPanel } from '@/components/tracking/LiveTrackingPanel';
import { ShipmentDetailModal } from '@/components/ShipmentDetailModal';
import { AdminDirectPickupsTab } from '@/components/admin/AdminDirectPickupsTab';
import { useLogistics } from '@/context/LogisticsContext';
import { Shipment } from '@/types/logistics';
import { formatDate } from '@/lib/utils';

export default function DispatcherPanelPage() {
  const {
    hydrated,
    currentUser,
    loginAsRole,
    shipments,
    drivers,
    directPickupRequests,
    assignDriverToShipment,
    bulkAssignDriver,
    updateShipmentStatus,
  } = useLogistics();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDriverId, setBulkDriverId] = useState(drivers[0]?.id || 'drv-1');
  const [rowDriverMap, setRowDriverMap] = useState<Record<string, string>>({});
  const [detailShipment, setDetailShipment] = useState<Shipment | null>(null);

  // Protected by PortalLoginGate below

  const newRequests = shipments.filter((s) => s.status === 'Booking Confirmed');
  const pendingPickups = shipments.filter((s) => s.status === 'Pickup Scheduled');
  const readyForDispatch = shipments.filter((s) =>
    s.status === 'Picked Up'
  );
  const activeDeliveries = shipments.filter((s) =>
    s.status === 'Out for Delivery'
  );
  const exceptions = shipments.filter((s) =>
    ['Delivery Failed', 'On Hold', 'Return to Sender'].includes(s.status)
  );

  const openDirectPickups = directPickupRequests.filter((r) => !['Completed', 'Converted to Shipment'].includes(r.status)).length;

  const navItems: PortalNavItem[] = [
    { id: 'dashboard', label: 'Operations Overview', icon: LayoutDashboard },
    { id: 'new', label: 'New Requests', icon: Inbox, badge: newRequests.length },
    { id: 'pickups', label: 'Pending Pickups', icon: Clock, badge: pendingPickups.length },
    { id: 'direct-pickups', label: 'Direct / Bulk Pickups', icon: PhoneCall, badge: openDirectPickups },
    { id: 'dispatch', label: 'Ready for Dispatch', icon: Send, badge: readyForDispatch.length },
    { id: 'active', label: 'Active Deliveries', icon: Truck, badge: activeDeliveries.length },
    { id: 'map', label: 'Live Fleet Tracking', icon: Map },
    { id: 'exceptions', label: 'Exceptions & Retries', icon: AlertTriangle, badge: exceptions.length },
  ];

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBulkAssign = (type: 'pickup' | 'delivery') => {
    if (selectedIds.length === 0 || !bulkDriverId) return;
    bulkAssignDriver(selectedIds, bulkDriverId, type);
    setSelectedIds([]);
  };

  const renderQueueTable = (items: Shipment[], assignType: 'pickup' | 'delivery', allowBulk = true) => (
    <div className="space-y-4">
      {allowBulk && items.length > 0 && (
        <div className="bg-navy text-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs sm:text-sm font-semibold">
            {selectedIds.length > 0
              ? `${selectedIds.length} shipment(s) selected for bulk ${assignType} assignment`
              : `Select multiple shipments below to bulk-assign a ${assignType} partner`}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={bulkDriverId}
              onChange={(e) => setBulkDriverId(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white text-navy text-xs font-semibold"
            >
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.city} • {d.availability})
                </option>
              ))}
            </select>
            <button
              disabled={selectedIds.length === 0}
              onClick={() => handleBulkAssign(assignType)}
              className="px-4 py-2 rounded-xl bg-brand-orange hover:bg-brand-orange-hover disabled:opacity-40 text-white text-xs font-bold transition"
            >
              Bulk Assign ({selectedIds.length})
            </button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                {allowBulk && <th className="px-4 py-3 w-10"></th>}
                <th className="text-left px-4 py-3 font-semibold">Tracking #</th>
                <th className="text-left px-4 py-3 font-semibold">Route &amp; Pickup Window</th>
                <th className="text-left px-4 py-3 font-semibold">Status</th>
                <th className="text-left px-4 py-3 font-semibold">Assign / Reassign Driver</th>
                <th className="text-right px-4 py-3 font-semibold">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    No shipments in this queue right now.
                  </td>
                </tr>
              ) : (
                items.map((s) => {
                  const chosen =
                    rowDriverMap[s.id] ||
                    (assignType === 'pickup' ? s.assignedPickupDriverId : s.assignedDeliveryDriverId) ||
                    drivers[0]?.id ||
                    '';
                  const checked = selectedIds.includes(s.id);
                  return (
                    <tr key={s.id} className="hover:bg-slate-50">
                      {allowBulk && (
                        <td className="px-4 py-3">
                          <button onClick={() => toggleSelect(s.id)} className="text-navy">
                            {checked ? (
                              <CheckSquare className="w-4 h-4 text-brand-orange" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400" />
                            )}
                          </button>
                        </td>
                      )}
                      <td className="px-4 py-3">
                        <span className="font-mono font-bold text-navy block">{s.trackingNumber}</span>
                        <span className="text-[11px] text-slate-400">{s.serviceType} • {s.weightKg} kg</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-navy block">
                          {s.sender.city} → {s.receiver.city}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {formatDate(s.pickupDate)} • {s.pickupWindow}
                        </span>
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={s.status} /></td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <select
                            value={chosen}
                            onChange={(e) => setRowDriverMap({ ...rowDriverMap, [s.id]: e.target.value })}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-navy bg-white"
                          >
                            {drivers.map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.name} ({d.city})
                              </option>
                            ))}
                          </select>
                          <button
                            onClick={() => assignDriverToShipment(s.id, chosen, assignType)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-orange hover:bg-brand-orange-hover text-white font-bold transition whitespace-nowrap"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            {assignType === 'pickup' ? 'Assign Pickup' : 'Dispatch Last-Mile'}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => setDetailShipment(s)}
                          className="p-1.5 rounded-lg bg-navy-50 text-navy hover:bg-navy hover:text-white"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return (
    <PortalLoginGate role="dispatcher">
    <PortalShell
      portalTitle="Dispatcher Panel"
      portalSubtitle="Pickup Coordination, Routing & Driver Dispatch"
      role="dispatcher"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'New Requests', value: newRequests.length, tab: 'new', color: 'text-brand-orange bg-brand-orange-light' },
              { label: 'Pending Pickups', value: pendingPickups.length, tab: 'pickups', color: 'text-amber-600 bg-amber-50' },
              { label: 'Ready to Dispatch', value: readyForDispatch.length, tab: 'dispatch', color: 'text-blue-600 bg-blue-50' },
              { label: 'Active Deliveries', value: activeDeliveries.length, tab: 'active', color: 'text-emerald-600 bg-emerald-50' },
              { label: 'Exceptions', value: exceptions.length, tab: 'exceptions', color: 'text-rose-600 bg-rose-50' },
            ].map((card) => (
              <button
                key={card.label}
                onClick={() => setActiveTab(card.tab)}
                className="text-left bg-white rounded-2xl p-4 border border-slate-200 shadow-card hover:border-brand-orange transition"
              >
                <span className={`inline-block px-2.5 py-1 rounded-lg text-xs font-bold ${card.color}`}>
                  {card.label}
                </span>
                <p className="mt-3 text-2xl font-extrabold text-navy">{card.value}</p>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 space-y-3">
              <h3 className="font-bold text-navy text-base">Priority Queue — Assign Pickup Drivers</h3>
              {renderQueueTable(newRequests, 'pickup', true)}
            </div>

            <div className="lg:col-span-4 bg-white rounded-2xl p-5 border border-slate-200 shadow-card h-fit">
              <h3 className="font-bold text-navy text-sm mb-3">Delivery Partners Availability</h3>
              <div className="space-y-2.5">
                {drivers.map((d) => (
                  <div key={d.id} className="p-3 rounded-xl bg-brand-surface flex items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-bold text-navy">{d.name}</p>
                      <p className="text-slate-500">{d.city} • {d.vehicleType}</p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        d.availability === 'Available'
                          ? 'bg-emerald-100 text-emerald-700'
                          : d.availability === 'On Delivery'
                          ? 'bg-orange-100 text-orange-700'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {d.availability}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'new' && renderQueueTable(newRequests, 'pickup', true)}
      {activeTab === 'pickups' && renderQueueTable(pendingPickups, 'pickup', true)}
      {activeTab === 'direct-pickups' && <AdminDirectPickupsTab />}
      {activeTab === 'dispatch' && renderQueueTable(readyForDispatch, 'delivery', true)}
      {activeTab === 'active' && renderQueueTable(activeDeliveries, 'delivery', false)}

      {activeTab === 'map' && <LiveTrackingPanel />}

      {activeTab === 'exceptions' && (
        <div className="space-y-4">
          {exceptions.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 text-sm text-slate-500">
              All clear! No delivery exceptions or holds right now.
            </div>
          ) : (
            exceptions.map((s) => (
              <div key={s.id} className="bg-white rounded-2xl p-5 border border-rose-200 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-navy">{s.trackingNumber}</span>
                    <StatusBadge status={s.status} />
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    {s.sender.city} → {s.receiver.city} ({s.receiver.name})
                  </p>
                  <p className="text-xs text-rose-700 font-semibold mt-1">
                    Reason: {s.exceptionReason || 'Operational Hold'} — {s.exceptionNotes}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() =>
                      assignDriverToShipment(
                        s.id,
                        s.assignedDeliveryDriverId || s.assignedPickupDriverId || drivers[0]?.id || 'drv-1',
                        'delivery'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-orange text-white text-xs font-bold hover:bg-brand-orange-hover"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Reassign for Re-Attempt
                  </button>
                  <button
                    onClick={() =>
                      updateShipmentStatus(s.id, 'Return to Sender', 'Dispatcher initiated Return to Sender after exception.')
                    }
                    className="px-4 py-2 rounded-xl border border-slate-200 text-navy text-xs font-semibold hover:bg-slate-50"
                  >
                    Return to Sender
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      <ShipmentDetailModal shipment={detailShipment} onClose={() => setDetailShipment(null)} />
    </PortalShell>
    </PortalLoginGate>
  );
}
