'use client';

import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Package,
  PackageCheck,
  Truck,
  UserCog,
  Users,
  Briefcase,
  Car,
  Tag,
  CreditCard,
  Banknote,
  BarChart3,
  Bell,
  LifeBuoy,
  Shield,
  Settings,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  PhoneCall,
  MapPinned,
} from 'lucide-react';
import { PortalShell, PortalNavItem } from '@/components/PortalShell';
import { PortalLoginGate } from '@/components/PortalLoginGate';
import { StatusBadge } from '@/components/StatusBadge';
import { ShipmentDetailModal } from '@/components/ShipmentDetailModal';
import { LiveTrackingPanel } from '@/components/tracking/LiveTrackingPanel';
import { AdminCharts } from '@/components/admin/AdminCharts';
import { AdminShipmentsTab } from '@/components/admin/AdminOperationsTabs';
import { AdminDirectPickupsTab } from '@/components/admin/AdminDirectPickupsTab';
import {
  AdminCustomersTab,
  AdminDriversTab,
  AdminEmployeesTab,
  AdminFleetTab,
} from '@/components/admin/AdminResourcesTabs';
import {
  AdminPaymentsTab,
  AdminPricingTab,
  AdminRolesTab,
  AdminSettingsTab,
  AdminTicketsTab,
} from '@/components/admin/AdminFinanceSettingsTabs';
import { useLogistics } from '@/context/LogisticsContext';
import { Shipment } from '@/types/logistics';
import { formatCurrency, formatDateTime } from '@/lib/utils';

export default function AdminDashboardPage() {
  const {
    hydrated,
    currentUser,
    loginAsRole,
    shipments,
    drivers,
    payments,
    tickets,
    directPickupRequests,
    notifications,
    auditLogs,
    settings,
    markAllNotificationsRead,
  } = useLogistics();

  const [activeTab, setActiveTab] = useState('overview');
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);

  // Protected by PortalLoginGate below

  const totalShipments = shipments.length;
  const pendingShipments = shipments.filter((s) => ['Booking Confirmed', 'Pickup Scheduled'].includes(s.status)).length;
  const inTransitShipments = shipments.filter((s) =>
    ['Picked Up', 'Out for Delivery'].includes(s.status)
  ).length;
  const deliveredShipments = shipments.filter((s) => s.status === 'Delivered').length;
  const failedShipments = shipments.filter((s) => ['Delivery Failed', 'On Hold'].includes(s.status)).length;
  const totalRevenue = payments.reduce((sum, p) => sum + p.amount, 0);
  const codPending = shipments
    .filter((s) => s.paymentStatus === 'COD Pending')
    .reduce((sum, s) => sum + s.codAmount, 0);
  const activeDrivers = drivers.filter((d) => d.availability !== 'Off Shift').length;

  const pendingDirectPickups = directPickupRequests.filter((r) => r.status === 'Pending Owner Review').length;

  const navItems: PortalNavItem[] = [
    { id: 'overview', label: 'Overview Dashboard', icon: LayoutDashboard, group: 'Operations' },
    { id: 'shipments', label: 'Shipment Management', icon: Package, badge: totalShipments, group: 'Operations' },
    { id: 'pickups', label: 'Pickup Management', icon: Clock, badge: pendingShipments, group: 'Operations' },
    { id: 'direct-pickups', label: 'Direct / Bulk Pickups', icon: PhoneCall, badge: pendingDirectPickups, group: 'Operations' },
    { id: 'deliveries', label: 'Delivery Management', icon: PackageCheck, group: 'Operations' },
    { id: 'live', label: 'Live Tracking', icon: MapPinned, group: 'Operations' },
    { id: 'dispatchers', label: 'Dispatchers', icon: UserCog, group: 'People & Fleet' },
    { id: 'drivers', label: 'Delivery Partners', icon: Truck, group: 'People & Fleet' },
    { id: 'customers', label: 'Customers', icon: Users, group: 'People & Fleet' },
    { id: 'employees', label: 'Employees', icon: Briefcase, group: 'People & Fleet' },
    { id: 'fleet', label: 'Fleet & Vehicles', icon: Car, group: 'People & Fleet' },
    { id: 'pricing', label: 'Pricing & Services', icon: Tag, group: 'Finance & Reports' },
    { id: 'payments', label: 'Payments', icon: CreditCard, group: 'Finance & Reports' },
    { id: 'cod', label: 'COD Management', icon: Banknote, group: 'Finance & Reports' },
    { id: 'reports', label: 'Reports & Analytics', icon: BarChart3, group: 'Finance & Reports' },
    { id: 'notifications', label: 'Notifications', icon: Bell, group: 'System' },
    { id: 'tickets', label: 'Support Tickets', icon: LifeBuoy, badge: tickets.filter((t) => t.status !== 'Resolved').length, group: 'System' },
    { id: 'roles', label: 'Roles & Permissions', icon: Shield, group: 'System' },
    { id: 'settings', label: 'Company Settings', icon: Settings, group: 'System' },
  ];

  const kpis = [
    { label: 'Total Shipments', value: totalShipments, icon: Package, color: 'text-navy bg-navy-50' },
    { label: 'Pending Pickups', value: pendingShipments, icon: Clock, color: 'text-amber-600 bg-amber-50' },
    { label: 'In Progress', value: inTransitShipments, icon: Truck, color: 'text-blue-600 bg-blue-50' },
    { label: 'Delivered', value: deliveredShipments, icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50' },
    { label: 'Failed / Hold', value: failedShipments, icon: AlertTriangle, color: 'text-rose-600 bg-rose-50' },
    { label: 'Total Revenue', value: formatCurrency(totalRevenue, settings.currencySymbol), icon: CreditCard, color: 'text-brand-orange bg-brand-orange-light' },
    { label: 'COD Pending', value: formatCurrency(codPending, settings.currencySymbol), icon: Banknote, color: 'text-amber-700 bg-amber-50' },
    { label: 'Active Partners', value: `${activeDrivers}/${drivers.length}`, icon: Users, color: 'text-indigo-600 bg-indigo-50' },
  ];

  return (
    <PortalLoginGate role="admin">
    <PortalShell
      portalTitle="Admin Control Centre"
      portalSubtitle="Demo Logistics Company Operations"
      role="admin"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* 8 KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {kpis.map((k) => (
              <div key={k.label} className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-card">
                <div className="flex items-center justify-between">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${k.color}`}>
                    <k.icon className="w-5 h-5" />
                  </div>
                </div>
                <p className="mt-3 text-xl sm:text-2xl font-extrabold text-navy">{k.value}</p>
                <p className="text-xs text-slate-500 mt-0.5">{k.label}</p>
              </div>
            ))}
          </div>

          <AdminCharts shipments={shipments} drivers={drivers} mode="overview" />

          {/* Recent Shipments + Activity Feed */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <div className="xl:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-bold text-navy text-sm sm:text-base">Recent Shipments</h3>
                <button onClick={() => setActiveTab('shipments')} className="text-xs font-semibold text-brand-orange hover:underline">
                  Manage All →
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="text-left px-4 py-3 font-semibold">Tracking #</th>
                      <th className="text-left px-4 py-3 font-semibold">Route</th>
                      <th className="text-left px-4 py-3 font-semibold">Status</th>
                      <th className="text-right px-4 py-3 font-semibold">Charge</th>
                      <th className="text-right px-4 py-3 font-semibold">View</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {shipments.slice(0, 6).map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono font-bold text-navy">{s.trackingNumber}</td>
                        <td className="px-4 py-3 text-slate-700">{s.sender.city} → {s.receiver.city}</td>
                        <td className="px-4 py-3"><StatusBadge status={s.status} /></td>
                        <td className="px-4 py-3 text-right font-semibold text-navy">{formatCurrency(s.amount, settings.currencySymbol)}</td>
                        <td className="px-4 py-3 text-right">
                          <button onClick={() => setSelectedShipment(s)} className="p-1.5 rounded-lg bg-navy-50 text-navy hover:bg-navy hover:text-white">
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="xl:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-card p-5">
              <h3 className="font-bold text-navy text-sm sm:text-base mb-4">Live Operations Feed</h3>
              <div className="space-y-3 max-h-[340px] overflow-y-auto scrollbar-thin">
                {auditLogs.slice(0, 8).map((log) => (
                  <div key={log.id} className="p-3 rounded-xl bg-brand-surface text-xs">
                    <p className="font-bold text-navy">{log.action}</p>
                    <p className="text-slate-600 mt-0.5">{log.details}</p>
                    <p className="text-[10px] text-slate-400 mt-1">{log.actor} • {formatDateTime(log.timestamp)}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'shipments' && <AdminShipmentsTab onSelectShipment={setSelectedShipment} filterMode="all" />}
      {activeTab === 'pickups' && <AdminShipmentsTab onSelectShipment={setSelectedShipment} filterMode="pickups" />}
      {activeTab === 'direct-pickups' && <AdminDirectPickupsTab />}
      {activeTab === 'live' && <LiveTrackingPanel />}
      {activeTab === 'deliveries' && <AdminShipmentsTab onSelectShipment={setSelectedShipment} filterMode="deliveries" />}
      {activeTab === 'dispatchers' && <AdminEmployeesTab onlyDispatchers />}
      {activeTab === 'drivers' && <AdminDriversTab />}
      {activeTab === 'customers' && <AdminCustomersTab />}
      {activeTab === 'employees' && <AdminEmployeesTab />}
      {activeTab === 'fleet' && <AdminFleetTab />}
      {activeTab === 'pricing' && <AdminPricingTab />}
      {activeTab === 'payments' && <AdminPaymentsTab />}
      {activeTab === 'cod' && <AdminPaymentsTab onlyCod />}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-card">
              <p className="text-xs text-slate-500">Delivery Success Rate</p>
              <p className="text-2xl font-extrabold text-emerald-600 mt-1">
                {totalShipments ? Math.round((deliveredShipments / Math.max(1, deliveredShipments + failedShipments)) * 100) : 98}%
              </p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-card">
              <p className="text-xs text-slate-500">Average Shipment Value</p>
              <p className="text-2xl font-extrabold text-navy mt-1">
                {formatCurrency(Math.round(totalRevenue / Math.max(1, totalShipments)), settings.currencySymbol)}
              </p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-card">
              <p className="text-xs text-slate-500">Total COD Outstanding</p>
              <p className="text-2xl font-extrabold text-brand-orange mt-1">
                {formatCurrency(codPending, settings.currencySymbol)}
              </p>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-card">
              <p className="text-xs text-slate-500">Active Fleet Utilization</p>
              <p className="text-2xl font-extrabold text-navy mt-1">
                {Math.round((activeDrivers / Math.max(1, drivers.length)) * 100)}%
              </p>
            </div>
          </div>
          <AdminCharts shipments={shipments} drivers={drivers} mode="reports" />
        </div>
      )}
      {activeTab === 'notifications' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-navy">System Notifications ({notifications.length})</h3>
            <button onClick={markAllNotificationsRead} className="text-xs font-semibold text-brand-orange hover:underline">
              Mark All Read
            </button>
          </div>
          {notifications.map((n) => (
            <div key={n.id} className={`p-3.5 rounded-xl border text-xs ${n.read ? 'bg-white border-slate-100' : 'bg-brand-orange-light/30 border-brand-orange/30'}`}>
              <div className="flex justify-between gap-2">
                <span className="font-bold text-navy">{n.title}</span>
                <span className="text-slate-400">{formatDateTime(n.createdAt)}</span>
              </div>
              <p className="text-slate-600 mt-0.5">{n.message}</p>
            </div>
          ))}
        </div>
      )}
      {activeTab === 'tickets' && <AdminTicketsTab />}
      {activeTab === 'roles' && <AdminRolesTab />}
      {activeTab === 'settings' && <AdminSettingsTab />}

      <ShipmentDetailModal shipment={selectedShipment} onClose={() => setSelectedShipment(null)} />
    </PortalShell>
    </PortalLoginGate>
  );
}
