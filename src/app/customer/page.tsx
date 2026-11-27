'use client';

import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  PlusCircle,
  Package,
  Search,
  History,
  FileText,
  User,
  LifeBuoy,
  Eye,
  Printer,
  Truck,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  Trash2,
  PhoneCall,
  ArrowRight,
} from 'lucide-react';
import { PortalShell, PortalNavItem } from '@/components/PortalShell';
import { PortalLoginGate } from '@/components/PortalLoginGate';
import { BookingWizard } from '@/components/BookingWizard';
import { DirectPickupPanel } from '@/components/customer/DirectPickupPanel';
import { StatusBadge, PaymentBadge } from '@/components/StatusBadge';
import { ShipmentDetailModal } from '@/components/ShipmentDetailModal';
import { DownloadPdfButton } from '@/components/documents/DownloadPdfButton';
import { useLogistics } from '@/context/LogisticsContext';
import { Shipment } from '@/types/logistics';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils';

export default function CustomerPortalPage() {
  const {
    hydrated,
    currentUser,
    loginAsRole,
    shipments,
    payments,
    tickets,
    directPickupRequests,
    settings,
    updateProfile,
    addSavedAddress,
    deleteSavedAddress,
    createSupportTicket,
  } = useLogistics();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);
  const [trackInput, setTrackInput] = useState('');
  const [historySearch, setHistorySearch] = useState('');

  // Profile form state
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileCompany, setProfileCompany] = useState('');
  const [newAddr, setNewAddr] = useState({
    label: '',
    name: '',
    phone: '',
    street: '',
    city: 'Bangalore',
    state: 'Karnataka',
    postalCode: '560038',
  });

  // Support form state
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketTracking, setTicketTracking] = useState('');
  const [ticketCategory, setTicketCategory] = useState<'Delivery Delay' | 'Damaged Parcel' | 'Billing / Invoice' | 'Address Change' | 'General Inquiry'>('Delivery Delay');
  const [ticketMessage, setTicketMessage] = useState('');

  // Protected by PortalLoginGate below

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      if (tabParam === 'direct-pickup') {
        setActiveTab('direct-pickup');
      }
    }
  }, []);

  useEffect(() => {
    if (currentUser) {
      setProfileName(currentUser.name);
      setProfilePhone(currentUser.phone);
      setProfileCompany(currentUser.companyName || '');
    }
  }, [currentUser]);

  const customerId = currentUser?.role === 'customer' ? currentUser.id : 'usr-cust-1';
  const myShipments = shipments.filter((s) => s.customerId === customerId);
  const activeShipments = myShipments.filter((s) => !['Delivered', 'Cancelled'].includes(s.status));
  const deliveredShipments = myShipments.filter((s) => s.status === 'Delivered');
  const myPayments = payments.filter((p) => p.customerId === customerId);
  const myTickets = tickets.filter((t) => t.customerId === customerId);
  const myDirectPickups = directPickupRequests.filter((r) => r.customerId === customerId);
  const openDirectPickups = myDirectPickups.filter((r) => !['Completed', 'Converted to Shipment'].includes(r.status));
  const totalSpent = myPayments.reduce((sum, p) => sum + p.amount, 0);

  const navItems: PortalNavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'book', label: 'Create Shipment', icon: PlusCircle },
    { id: 'direct-pickup', label: 'Direct / Bulk Pickup', icon: PhoneCall, badge: openDirectPickups.length },
    { id: 'active', label: 'Active Shipments', icon: Package, badge: activeShipments.length },
    { id: 'track', label: 'Track Parcel', icon: Search },
    { id: 'history', label: 'Shipment History', icon: History },
    { id: 'invoices', label: 'Invoices & Receipts', icon: FileText },
    { id: 'profile', label: 'Profile & Addresses', icon: User },
    { id: 'support', label: 'Support Requests', icon: LifeBuoy, badge: myTickets.filter((t) => t.status !== 'Resolved').length },
  ];

  const trackedShipment = shipments.find(
    (s) => s.trackingNumber.toLowerCase() === trackInput.trim().toLowerCase()
  );

  const filteredHistory = myShipments.filter(
    (s) =>
      s.trackingNumber.toLowerCase().includes(historySearch.toLowerCase()) ||
      s.receiver.name.toLowerCase().includes(historySearch.toLowerCase()) ||
      s.receiver.city.toLowerCase().includes(historySearch.toLowerCase())
  );

  const inputClass =
    'w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm text-navy focus:outline-none focus:ring-2 focus:ring-brand-orange/30 focus:border-brand-orange';

  return (
    <PortalLoginGate role="customer">
    <PortalShell
      portalTitle="Customer Portal"
      portalSubtitle={currentUser?.companyName || 'Individual Shipping Account'}
      role="customer"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {/* DASHBOARD */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="bg-navy text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-brand-orange">Welcome back</p>
              <h2 className="text-2xl font-extrabold mt-0.5">{currentUser?.name || 'Customer'}</h2>
              <p className="text-xs text-slate-300 mt-1">
                Book new parcels, track live milestones, and download receipts from one place.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                onClick={() => setActiveTab('direct-pickup')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-sm font-bold transition"
              >
                <PhoneCall className="w-4 h-4 text-brand-orange" />
                Direct / Bulk Pickup
              </button>
              <button
                onClick={() => setActiveTab('book')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-bold transition"
              >
                <PlusCircle className="w-4 h-4" />
                Create New Shipment
              </button>
            </div>
          </div>

          {/* Owner Direct Pickup Callout */}
          <div className="bg-brand-orange-light/50 border border-brand-orange/30 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-orange text-white flex items-center justify-center shrink-0">
                <PhoneCall className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-navy text-sm">
                  Heavy Load, Bulk Order, or Not Sure How to Book Yourself?
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Contact the owner&apos;s desk directly for on-site weighing, loading crew, and truck pickup — no complex booking form needed.
                </p>
              </div>
            </div>
            <button
              onClick={() => setActiveTab('direct-pickup')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy hover:bg-navy-700 text-white text-xs font-bold transition shrink-0"
            >
              Contact Owner for Pickup <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Shipments', value: myShipments.length, icon: Package, color: 'text-navy bg-navy-50' },
              { label: 'In Progress', value: activeShipments.length, icon: Truck, color: 'text-brand-orange bg-brand-orange-light' },
              { label: 'Delivered', value: deliveredShipments.length, icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50' },
              { label: 'Total Billed', value: formatCurrency(totalSpent, settings.currencySymbol), icon: CreditCard, color: 'text-blue-600 bg-blue-50' },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${kpi.color}`}>
                  <kpi.icon className="w-5 h-5" />
                </div>
                <p className="mt-3 text-2xl font-extrabold text-navy">{kpi.value}</p>
                <p className="text-xs text-slate-500 mt-0.5">{kpi.label}</p>
              </div>
            ))}
          </div>

          {/* Recent Shipments */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-navy text-sm sm:text-base">Recent Shipments</h3>
              <button onClick={() => setActiveTab('history')} className="text-xs font-semibold text-brand-orange hover:underline">
                View All →
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500">
                  <tr>
                    <th className="text-left px-5 py-3 font-semibold">Tracking #</th>
                    <th className="text-left px-5 py-3 font-semibold">Route</th>
                    <th className="text-left px-5 py-3 font-semibold">Service</th>
                    <th className="text-left px-5 py-3 font-semibold">Status</th>
                    <th className="text-left px-5 py-3 font-semibold">OTP</th>
                    <th className="text-right px-5 py-3 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {myShipments.slice(0, 5).map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono font-bold text-navy text-xs">{s.trackingNumber}</td>
                      <td className="px-5 py-3.5 text-xs text-slate-700">
                        {s.sender.city} → {s.receiver.city}
                        <span className="block text-[11px] text-slate-400">To: {s.receiver.name}</span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">{s.serviceType}</td>
                      <td className="px-5 py-3.5"><StatusBadge status={s.status} /></td>
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-brand-orange">{s.deliveryOtp}</td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <a
                            href={`/label?id=${s.trackingNumber}&print=1`}
                            target="_blank"
                            rel="opener"
                            title="Print shipping label"
                            aria-label={`Print label for ${s.trackingNumber}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-brand-orange-light hover:bg-brand-orange text-brand-orange hover:text-white text-xs font-semibold transition"
                          >
                            <Printer className="w-3.5 h-3.5" /> Label
                          </a>
                          <DownloadPdfButton
                            kind="label"
                            shipment={s}
                            title={`Download label PDF for ${s.trackingNumber}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-brand-orange-light hover:bg-brand-orange text-brand-orange hover:text-white text-xs font-semibold disabled:opacity-60 transition"
                          >
                            PDF
                          </DownloadPdfButton>
                          <button
                            onClick={() => setSelectedShipment(s)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy-50 hover:bg-navy text-navy hover:text-white text-xs font-semibold transition"
                          >
                            <Eye className="w-3.5 h-3.5" /> Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CREATE SHIPMENT */}
      {activeTab === 'book' && (
        <BookingWizard onBooked={() => {}} onRequestDirectPickup={() => setActiveTab('direct-pickup')} />
      )}

      {/* DIRECT / BULK OWNER PICKUP */}
      {activeTab === 'direct-pickup' && (
        <DirectPickupPanel customerId={customerId} onSelectShipment={setSelectedShipment} />
      )}

      {/* ACTIVE SHIPMENTS */}
      {activeTab === 'active' && (
        <div className="space-y-4">
          {activeShipments.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-slate-200">
              <Package className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="mt-2 font-bold text-navy">No active shipments right now</p>
              <button
                onClick={() => setActiveTab('book')}
                className="mt-4 px-5 py-2 rounded-xl bg-brand-orange text-white text-xs font-bold"
              >
                Book a Shipment
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeShipments.map((s) => (
                <div key={s.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono font-bold text-navy text-sm">{s.trackingNumber}</p>
                      <p className="text-xs text-slate-500">{s.parcelDescription} • {s.weightKg} kg</p>
                    </div>
                    <StatusBadge status={s.status} />
                  </div>
                  <div className="p-3 rounded-xl bg-brand-surface text-xs flex items-center justify-between">
                    <span className="font-semibold text-navy">{s.sender.city} → {s.receiver.city}</span>
                    <span className="text-slate-500">Est: {formatDate(s.estimatedDelivery)}</span>
                  </div>
                  {['Booking Confirmed', 'Pickup Scheduled'].includes(s.status) && (
                    <div className="p-3 rounded-xl bg-brand-orange-light/70 border border-orange-200 text-xs flex flex-wrap items-center justify-between gap-2">
                      <span className="text-navy">
                        <strong>Before pickup:</strong> pack the parcel &amp; paste the label.
                      </span>
                      <a
                        href={`/label?id=${s.trackingNumber}&print=1`}
                        target="_blank"
                        rel="opener"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-orange hover:bg-brand-orange-hover text-white font-bold transition"
                      >
                        <Printer className="w-3.5 h-3.5" /> Print Label
                      </a>
                      <DownloadPdfButton
                        kind="label"
                        shipment={s}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-orange-200 text-brand-orange font-bold hover:border-brand-orange disabled:opacity-60 transition"
                      >
                        PDF
                      </DownloadPdfButton>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">
                      Delivery OTP: <strong className="font-mono text-brand-orange">{s.deliveryOtp}</strong>
                    </span>
                    <button
                      onClick={() => setSelectedShipment(s)}
                      className="px-3.5 py-1.5 rounded-lg bg-navy text-white font-semibold hover:bg-navy-700 transition"
                    >
                      Track &amp; Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TRACK PARCEL */}
      {activeTab === 'track' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card">
            <label className="block text-xs font-bold text-navy mb-2">Enter Tracking Number</label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                className={inputClass}
                value={trackInput}
                onChange={(e) => setTrackInput(e.target.value)}
                placeholder="e.g. SLX-2026-482910"
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {myShipments.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setTrackInput(s.trackingNumber)}
                  className="px-2.5 py-1 rounded-lg bg-brand-surface hover:bg-brand-orange-light text-xs font-mono text-navy transition"
                >
                  {s.trackingNumber}
                </button>
              ))}
            </div>
          </div>

          {trackedShipment && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-card space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-mono font-bold text-navy">{trackedShipment.trackingNumber}</h3>
                  <p className="text-xs text-slate-500">
                    {trackedShipment.sender.city} → {trackedShipment.receiver.city} • {trackedShipment.serviceType}
                  </p>
                </div>
                <StatusBadge status={trackedShipment.status} />
              </div>
              <div className="space-y-4 border-l-2 border-slate-200 pl-4 ml-2">
                {[...trackedShipment.history].reverse().map((ev, i) => (
                  <div key={ev.id} className="relative">
                    <span className={`absolute -left-[23px] top-1 w-3 h-3 rounded-full border-2 border-white ${i === 0 ? 'bg-brand-orange' : 'bg-navy-400'}`} />
                    <div className="flex justify-between gap-2 text-xs">
                      <span className="font-bold text-navy">{ev.status}</span>
                      <span className="text-slate-400">{formatDateTime(ev.timestamp)}</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">{ev.note}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SHIPMENT HISTORY */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-bold text-navy">All Shipments ({filteredHistory.length})</h3>
            <input
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Search tracking #, receiver, city..."
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-navy w-full sm:w-64 focus:outline-none focus:border-brand-orange"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Tracking #</th>
                  <th className="text-left px-4 py-3 font-semibold">Receiver</th>
                  <th className="text-left px-4 py-3 font-semibold">Date</th>
                  <th className="text-left px-4 py-3 font-semibold">Status</th>
                  <th className="text-right px-4 py-3 font-semibold">Amount</th>
                  <th className="text-right px-4 py-3 font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistory.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono font-bold text-navy">{s.trackingNumber}</td>
                    <td className="px-4 py-3 text-slate-700">{s.receiver.name} ({s.receiver.city})</td>
                    <td className="px-4 py-3 text-slate-500">{formatDate(s.createdAt)}</td>
                    <td className="px-4 py-3"><StatusBadge status={s.status} /></td>
                    <td className="px-4 py-3 text-right font-semibold text-navy">{formatCurrency(s.amount, settings.currencySymbol)}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => setSelectedShipment(s)} className="text-brand-orange font-semibold hover:underline">
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* INVOICES */}
      {activeTab === 'invoices' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="font-bold text-navy">Invoices &amp; Payment Receipts</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="text-left px-5 py-3 font-semibold">Invoice #</th>
                  <th className="text-left px-5 py-3 font-semibold">Tracking #</th>
                  <th className="text-left px-5 py-3 font-semibold">Method</th>
                  <th className="text-left px-5 py-3 font-semibold">Status</th>
                  <th className="text-right px-5 py-3 font-semibold">Amount</th>
                  <th className="text-right px-5 py-3 font-semibold">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {myPayments.map((p) => {
                  const shp = shipments.find((s) => s.id === p.shipmentId);
                  return (
                    <tr key={p.id}>
                      <td className="px-5 py-3 font-mono font-semibold text-navy">{p.invoiceNumber}</td>
                      <td className="px-5 py-3 font-mono text-slate-600">{p.trackingNumber}</td>
                      <td className="px-5 py-3 text-slate-600">{p.method}</td>
                      <td className="px-5 py-3"><PaymentBadge status={p.status} /></td>
                      <td className="px-5 py-3 text-right font-bold text-navy">{formatCurrency(p.amount, settings.currencySymbol)}</td>
                      <td className="px-5 py-3 text-right">
                        {shp && (
                          <div className="inline-flex items-center gap-1.5">
                            <DownloadPdfButton
                              kind="invoice"
                              shipment={shp}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-brand-orange text-white text-xs font-bold hover:bg-brand-orange-hover disabled:opacity-60 transition"
                            >
                              Download PDF
                            </DownloadPdfButton>
                            <a
                              href={`/invoice?id=${shp.trackingNumber}&print=1`}
                              target="_blank"
                              rel="opener"
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-navy-50 hover:bg-navy text-navy hover:text-white text-xs font-semibold transition"
                            >
                              <Printer className="w-3.5 h-3.5" /> Print
                            </a>
                            <button
                              onClick={() => setSelectedShipment(shp)}
                              className="px-3 py-1 rounded-lg text-navy hover:text-brand-orange text-xs font-semibold transition"
                            >
                              View
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PROFILE & SAVED ADDRESSES */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateProfile({ name: profileName, phone: profilePhone, companyName: profileCompany });
            }}
            className="bg-white rounded-2xl p-6 border border-slate-200 shadow-card space-y-4 h-fit"
          >
            <h3 className="font-bold text-navy text-base">Account Profile</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
              <input className={inputClass} value={profileName} onChange={(e) => setProfileName(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
              <input className={inputClass} value={profilePhone} onChange={(e) => setProfilePhone(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Company Name (Optional)</label>
              <input className={inputClass} value={profileCompany} onChange={(e) => setProfileCompany(e.target.value)} />
            </div>
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold transition">
              Save Profile Changes
            </button>
          </form>

          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-card space-y-3">
              <h3 className="font-bold text-navy text-base flex items-center gap-2">
                <MapPin className="w-4 h-4 text-brand-orange" /> Saved Addresses
              </h3>
              {(currentUser?.savedAddresses || []).length === 0 ? (
                <p className="text-xs text-slate-500">No saved addresses yet.</p>
              ) : (
                (currentUser?.savedAddresses || []).map((a) => (
                  <div key={a.id} className="p-3.5 rounded-xl bg-brand-surface flex items-start justify-between gap-3">
                    <div className="text-xs">
                      <p className="font-bold text-navy">{a.label}</p>
                      <p className="text-slate-600">{a.name} • {a.phone}</p>
                      <p className="text-slate-500">{a.street}, {a.city}, {a.state} {a.postalCode}</p>
                    </div>
                    <button onClick={() => deleteSavedAddress(a.id)} className="text-rose-500 hover:bg-rose-50 p-1.5 rounded-lg">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newAddr.label || !newAddr.street) return;
                  addSavedAddress(newAddr);
                  setNewAddr({ label: '', name: '', phone: '', street: '', city: 'Bangalore', state: 'Karnataka', postalCode: '560038' });
                }}
                className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                <input required className={inputClass} placeholder="Label (e.g. Bangalore Office)" value={newAddr.label} onChange={(e) => setNewAddr({ ...newAddr, label: e.target.value })} />
                <input required className={inputClass} placeholder="Contact Name" value={newAddr.name} onChange={(e) => setNewAddr({ ...newAddr, name: e.target.value })} />
                <input required className={`${inputClass} sm:col-span-2`} placeholder="Street Address (e.g. Indiranagar, Bangalore)" value={newAddr.street} onChange={(e) => setNewAddr({ ...newAddr, street: e.target.value })} />
                <input required className={inputClass} placeholder="City (e.g. Bangalore)" value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} />
                <input required className={inputClass} placeholder="Phone" value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} />
                <button type="submit" className="sm:col-span-2 px-4 py-2 rounded-xl bg-navy text-white text-xs font-bold hover:bg-navy-700 transition">
                  + Add Saved Address
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* SUPPORT */}
      {activeTab === 'support' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!ticketSubject.trim() || !ticketMessage.trim()) return;
              createSupportTicket({
                customerId,
                customerName: currentUser?.name || 'Customer',
                trackingNumber: ticketTracking.trim() || undefined,
                subject: ticketSubject.trim(),
                category: ticketCategory,
                message: ticketMessage.trim(),
                priority: 'Medium',
              });
              setTicketSubject('');
              setTicketTracking('');
              setTicketMessage('');
            }}
            className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 shadow-card space-y-3.5 h-fit"
          >
            <h3 className="font-bold text-navy text-base">Submit Support Request</h3>
            <input required className={inputClass} placeholder="Subject" value={ticketSubject} onChange={(e) => setTicketSubject(e.target.value)} />
            <input className={inputClass} placeholder="Tracking # (Optional)" value={ticketTracking} onChange={(e) => setTicketTracking(e.target.value)} />
            <select className={inputClass} value={ticketCategory} onChange={(e) => setTicketCategory(e.target.value as typeof ticketCategory)}>
              <option>Delivery Delay</option>
              <option>Damaged Parcel</option>
              <option>Billing / Invoice</option>
              <option>Address Change</option>
              <option>General Inquiry</option>
            </select>
            <textarea required rows={3} className={inputClass} placeholder="Describe your issue..." value={ticketMessage} onChange={(e) => setTicketMessage(e.target.value)} />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold transition">
              Create Support Ticket
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            <h3 className="font-bold text-navy text-base">Your Support Tickets ({myTickets.length})</h3>
            {myTickets.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center text-xs text-slate-500 border border-slate-200">
                No support tickets submitted yet.
              </div>
            ) : (
              myTickets.map((t) => (
                <div key={t.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-navy">{t.subject}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${t.status === 'Resolved' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                      {t.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1.5">{t.message}</p>
                  {t.adminReply && (
                    <div className="mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                      <strong>Support Reply:</strong> {t.adminReply}
                    </div>
                  )}
                  <p className="text-[11px] text-slate-400 mt-2 flex items-center gap-2">
                    <Clock className="w-3 h-3" /> {formatDateTime(t.createdAt)} {t.trackingNumber ? `• ${t.trackingNumber}` : ''}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <ShipmentDetailModal shipment={selectedShipment} onClose={() => setSelectedShipment(null)} />
    </PortalShell>
    </PortalLoginGate>
  );
}
