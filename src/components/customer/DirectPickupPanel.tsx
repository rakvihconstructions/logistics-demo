'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  PhoneCall,
  Truck,
  PackagePlus,
  HelpCircle,
  Weight,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  MessageSquare,
  Users,
  Scale,
  Box,
  ArrowRight,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { useLogistics } from '@/context/LogisticsContext';
import { DirectPickupReason, DirectPickupStatus, Shipment } from '@/types/logistics';
import { formatCurrency, formatDateTime } from '@/lib/utils';

interface DirectPickupPanelProps {
  customerId: string;
  onSelectShipment?: (shipment: Shipment) => void;
}

const REASON_OPTIONS: {
  id: DirectPickupReason;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'Heavy / Oversized Load',
    title: 'Heavy / Oversized Load',
    subtitle: 'Machinery, appliances, furniture, or 30+ kg items needing lifting crew & truck.',
    icon: Weight,
  },
  {
    id: 'Heavy Bulk Order',
    title: 'Heavy Bulk Order',
    subtitle: 'Multi-carton, palletized, or wholesale stock needing custom freight pricing.',
    icon: PackagePlus,
  },
  {
    id: 'Need Help Booking',
    title: 'Not Sure How to Book?',
    subtitle: 'Skip dimensions & weights — our owner team measures, packs, and books on-site.',
    icon: HelpCircle,
  },
];

const WEIGHT_PRESETS = [
  'Not Sure — Measure on Pickup',
  '25–100 kg (Heavy)',
  '100–500 kg (Bulk)',
  '500+ kg (Full Truck)',
];

const CITIES = ['Bangalore', 'Chennai', 'Mumbai', 'New Delhi', 'Hyderabad', 'Coimbatore', 'Pune'];

const STATUS_STYLE: Record<DirectPickupStatus, string> = {
  'Pending Owner Review': 'bg-amber-50 text-amber-700 border-amber-200',
  'Owner Contacted': 'bg-blue-50 text-blue-700 border-blue-200',
  'Pickup Team Dispatched': 'bg-orange-50 text-brand-orange border-orange-200',
  'Converted to Shipment': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export function DirectPickupPanel({ customerId, onSelectShipment }: DirectPickupPanelProps) {
  const {
    currentUser,
    settings,
    users,
    drivers,
    shipments,
    directPickupRequests,
    createDirectPickupRequest,
    addToast,
  } = useLogistics();

  const ownerAccount = users.find((u) => u.role === 'admin');
  const myRequests = directPickupRequests.filter((r) => r.customerId === customerId);

  const defaultAddr = currentUser?.savedAddresses?.[0];

  const [reason, setReason] = useState<DirectPickupReason>('Heavy Bulk Order');
  const [customerName, setCustomerName] = useState(currentUser?.name || '');
  const [customerPhone, setCustomerPhone] = useState(currentUser?.phone || '');
  const [pickupAddress, setPickupAddress] = useState(defaultAddr?.street || '');
  const [pickupCity, setPickupCity] = useState(defaultAddr?.city === 'Bengaluru' ? 'Bangalore' : defaultAddr?.city || 'Bangalore');
  const [destinationCity, setDestinationCity] = useState('');
  const [loadDescription, setLoadDescription] = useState('');
  const [estimatedWeightRange, setEstimatedWeightRange] = useState(WEIGHT_PRESETS[0]);
  const [approxItemCount, setApproxItemCount] = useState('');
  const [needsLoadingCrew, setNeedsLoadingCrew] = useState(true);
  const [needsOnSiteWeighing, setNeedsOnSiteWeighing] = useState(true);
  const [needsHeavyPackaging, setNeedsHeavyPackaging] = useState(false);
  const [preferredVehicle, setPreferredVehicle] = useState<
    'Owner to Suggest' | 'Cargo Van' | 'Light Truck' | 'Heavy Freight Truck'
  >('Owner to Suggest');
  const [preferredPickupDate, setPreferredPickupDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [preferredTimeWindow, setPreferredTimeWindow] = useState('Urgent / Earliest Today');
  const [contactPreference, setContactPreference] = useState<
    'Direct Phone Call' | 'WhatsApp / Callback' | 'On-Site Visit'
  >('Direct Phone Call');
  const [lastSubmittedCode, setLastSubmittedCode] = useState<string | null>(null);

  const fillQuickSample = () => {
    setReason('Heavy Bulk Order');
    setPickupAddress(defaultAddr?.street || '18 Indiranagar 100ft Road, Bangalore');
    setPickupCity(defaultAddr?.city === 'Bengaluru' ? 'Bangalore' : defaultAddr?.city || 'Bangalore');
    setDestinationCity('Hyderabad');
    setLoadDescription(
      '15 heavy cartons of power backup units & server racks — not sure exact weight, need truck + 2 helpers.'
    );
    setEstimatedWeightRange('100–500 kg (Bulk)');
    setApproxItemCount('15 Cartons');
    setNeedsLoadingCrew(true);
    setNeedsOnSiteWeighing(true);
    setNeedsHeavyPackaging(true);
    setPreferredVehicle('Light Truck');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim() || !pickupAddress.trim() || !loadDescription.trim()) {
      addToast('Missing Details', 'Please enter your name, phone, pickup address, and a brief note about the load.', 'warning');
      return;
    }
    const created = createDirectPickupRequest({
      customerId,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      companyName: currentUser?.companyName,
      reason,
      pickupAddress: pickupAddress.trim(),
      pickupCity: pickupCity.trim(),
      destinationCity: destinationCity.trim() || undefined,
      loadDescription: loadDescription.trim(),
      estimatedWeightRange,
      approxItemCount: approxItemCount.trim() || undefined,
      needsLoadingCrew,
      needsOnSiteWeighing,
      needsHeavyPackaging,
      preferredVehicle,
      preferredPickupDate,
      preferredTimeWindow,
      contactPreference,
    });
    setLastSubmittedCode(created.requestCode);
    setLoadDescription('');
    setApproxItemCount('');
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-navy placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-orange/30 focus:border-brand-orange transition';

  return (
    <div className="space-y-6">
      {/* Direct Owner / Operations Hotline Banner */}
      <div className="bg-navy text-white rounded-2xl p-6 shadow-card relative overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center relative z-10">
          <div className="lg:col-span-7 space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-orange/20 text-brand-orange text-[11px] font-bold uppercase tracking-wider">
              <PhoneCall className="w-3.5 h-3.5" />
              Direct Owner Desk &amp; Assisted Heavy Pickup
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold">
              Heavy Load, Bulk Order, or Not Sure How to Book?
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Skip the self-booking form. Contact our owner&apos;s operations desk directly or submit a quick
              pickup request below — we&apos;ll send the right truck, loading helpers, and weigh/book everything
              right at your doorstep.
            </p>
          </div>

          <div className="lg:col-span-5 bg-white/10 border border-white/15 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-slate-300">Owner / Operations Head</p>
                <p className="text-base font-bold text-white">{ownerAccount?.name || 'Rajeshwar Menon'}</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
                Direct Line Active
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-200">
              <div className="p-2.5 rounded-xl bg-navy-900/50 border border-white/10">
                <span className="block text-[10px] text-slate-400">Owner Direct Mobile</span>
                <span className="font-mono font-bold text-white">{ownerAccount?.phone || '+91 98400 10001'}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-navy-900/50 border border-white/10">
                <span className="block text-[10px] text-slate-400">Bulk Desk Helpline</span>
                <span className="font-mono font-bold text-white">{settings.supportPhone}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={`tel:${(ownerAccount?.phone || '+919840010001').replace(/\s+/g, '')}`}
                onClick={() =>
                  addToast(
                    'Calling Owner Desk (Demo)',
                    `Connecting to ${ownerAccount?.name || 'Rajeshwar Menon'} (${ownerAccount?.phone || '+91 98400 10001'})`,
                    'info'
                  )
                }
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold transition"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                Call Owner Now
              </a>
              <button
                type="button"
                onClick={() => {
                  setContactPreference('Direct Phone Call');
                  addToast(
                    'Callback Mode Selected',
                    'Fill your pickup address & load note below — the owner will call you back within 15 minutes.',
                    'info'
                  );
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold transition"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                15-Min Callback
              </button>
            </div>
          </div>
        </div>
      </div>

      {lastSubmittedCode && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-emerald-900">
              <p className="font-bold">Direct Pickup Request {lastSubmittedCode} Sent to Owner!</p>
              <p className="text-emerald-700 mt-0.5">
                Your request is now live in the Dispatcher Panel. You can track owner
                responses and quotes in the list on the right.
              </p>
            </div>
          </div>
          <Link
            href="/dispatcher"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-navy text-white text-xs font-bold hover:bg-navy-700 transition"
          >
            View in Dispatcher Portal <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* Form + My Direct Pickup Requests */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Request Form */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-card p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-navy">Request Direct Owner Pickup</h3>
              <p className="text-xs text-slate-500">
                No exact box dimensions or weight required — just tell us what you need picked up.
              </p>
            </div>
            <button
              type="button"
              onClick={fillQuickSample}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-orange-light text-brand-orange text-xs font-semibold hover:bg-orange-100 transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Fill Sample Bulk Order
            </button>
          </div>

          {/* Step 1: Reason Cards */}
          <div>
            <label className="block text-xs font-bold text-navy mb-2">Why do you need direct pickup?</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {REASON_OPTIONS.map((opt) => {
                const active = reason === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setReason(opt.id)}
                    className={`text-left p-3.5 rounded-xl border-2 transition ${
                      active
                        ? 'border-brand-orange bg-brand-orange-light/40'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <opt.icon className={`w-5 h-5 ${active ? 'text-brand-orange' : 'text-navy'}`} />
                    <p className="mt-2 text-xs font-bold text-navy">{opt.title}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">{opt.subtitle}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Contact & Pickup Location */}
          <div className="space-y-3 p-4 rounded-xl bg-brand-surface border border-slate-200/70">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-orange">
                Contact &amp; Pickup Location
              </span>
              {currentUser?.savedAddresses && currentUser.savedAddresses.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {currentUser.savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => {
                        setCustomerName(addr.name);
                        setCustomerPhone(addr.phone);
                        setPickupAddress(addr.street);
                        setPickupCity(addr.city);
                      }}
                      className="px-2 py-1 rounded-lg bg-white border border-slate-200 hover:border-brand-orange text-[11px] font-semibold text-navy transition"
                    >
                      Use {addr.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                required
                className={inputClass}
                placeholder="Your Full Name *"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
              <input
                required
                className={inputClass}
                placeholder="Mobile / WhatsApp Number *"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
              />
              <input
                required
                className={`${inputClass} sm:col-span-2`}
                placeholder="Pickup Street Address / Landmark (e.g. Indiranagar, Bangalore) *"
                value={pickupAddress}
                onChange={(e) => setPickupAddress(e.target.value)}
              />
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Pickup City *</label>
                <select className={inputClass} value={pickupCity} onChange={(e) => setPickupCity(e.target.value)}>
                  {CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Destination City (Optional)
                </label>
                <input
                  className={inputClass}
                  placeholder="e.g. Bangalore (or leave blank)"
                  value={destinationCity}
                  onChange={(e) => setDestinationCity(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Step 3: Load Details & Assistance Needed */}
          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-navy mb-1.5">
                Approximate Weight / Load Size
              </label>
              <div className="flex flex-wrap gap-2">
                {WEIGHT_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setEstimatedWeightRange(preset)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                      estimatedWeightRange === preset
                        ? 'bg-navy text-white border-navy'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-navy/40'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Approx. Boxes / Pallets / Items
                </label>
                <input
                  className={inputClass}
                  placeholder="e.g. 15 cartons, 2 pallets, or Not sure"
                  value={approxItemCount}
                  onChange={(e) => setApproxItemCount(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Vehicle Requirement</label>
                <select
                  className={inputClass}
                  value={preferredVehicle}
                  onChange={(e) => setPreferredVehicle(e.target.value as typeof preferredVehicle)}
                >
                  <option>Owner to Suggest</option>
                  <option>Cargo Van</option>
                  <option>Light Truck</option>
                  <option>Heavy Freight Truck</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                What needs to be picked up? *
              </label>
              <textarea
                required
                rows={3}
                className={inputClass}
                placeholder="Briefly describe your heavy items, bulk cartons, or any help you need with packing/booking..."
                value={loadDescription}
                onChange={(e) => setLoadDescription(e.target.value)}
              />
            </div>

            {/* On-Site Assistance Checkboxes */}
            <div>
              <label className="block text-xs font-bold text-navy mb-2">On-Site Assistance Needed</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  {
                    label: 'Loading Helpers',
                    desc: 'Crew to lift heavy cargo',
                    checked: needsLoadingCrew,
                    toggle: () => setNeedsLoadingCrew((v) => !v),
                    icon: Users,
                  },
                  {
                    label: 'On-Site Weighing',
                    desc: 'Weigh & measure at pickup',
                    checked: needsOnSiteWeighing,
                    toggle: () => setNeedsOnSiteWeighing((v) => !v),
                    icon: Scale,
                  },
                  {
                    label: 'Heavy Packaging',
                    desc: 'Strapping, wrap or crating',
                    checked: needsHeavyPackaging,
                    toggle: () => setNeedsHeavyPackaging((v) => !v),
                    icon: Box,
                  },
                ].map((addon) => (
                  <button
                    key={addon.label}
                    type="button"
                    onClick={addon.toggle}
                    className={`p-3 rounded-xl border text-left transition flex items-start gap-2.5 ${
                      addon.checked
                        ? 'border-brand-orange bg-brand-orange-light/40'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <addon.icon
                      className={`w-4 h-4 shrink-0 mt-0.5 ${addon.checked ? 'text-brand-orange' : 'text-slate-400'}`}
                    />
                    <div>
                      <p className="text-xs font-bold text-navy">{addon.label}</p>
                      <p className="text-[11px] text-slate-500">{addon.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Schedule & Contact Preference */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Preferred Pickup Date</label>
                <input
                  type="date"
                  className={inputClass}
                  value={preferredPickupDate}
                  onChange={(e) => setPreferredPickupDate(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Time Window</label>
                <select
                  className={inputClass}
                  value={preferredTimeWindow}
                  onChange={(e) => setPreferredTimeWindow(e.target.value)}
                >
                  <option>Urgent / Earliest Today</option>
                  <option>09:00 AM – 12:00 PM</option>
                  <option>12:00 PM – 03:00 PM</option>
                  <option>03:00 PM – 06:00 PM</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">How should owner contact you?</label>
                <select
                  className={inputClass}
                  value={contactPreference}
                  onChange={(e) => setContactPreference(e.target.value as typeof contactPreference)}
                >
                  <option>Direct Phone Call</option>
                  <option>WhatsApp / Callback</option>
                  <option>On-Site Visit</option>
                </select>
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 flex items-start gap-2.5 text-xs text-blue-900">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-blue-600" />
            <span>
              <strong>No Upfront Payment Required:</strong> The owner&apos;s desk will confirm your custom bulk rate
              over call and convert this into a tracked shipment once pickup is scheduled.
            </span>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-bold shadow-sm transition inline-flex items-center justify-center gap-2"
          >
            <PhoneCall className="w-4 h-4" />
            Send Direct Pickup Request to Owner
          </button>
        </form>

        {/* Right Column: My Direct Pickup Requests */}
        <div className="xl:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-navy">
              Your Direct Pickup Requests ({myRequests.length})
            </h3>
          </div>

          {myRequests.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center space-y-2">
              <Truck className="w-9 h-9 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-navy">No direct pickup requests yet</p>
              <p className="text-xs text-slate-500">
                Submit a request on the left whenever you have heavy cargo, bulk orders, or want owner-assisted
                pickup.
              </p>
            </div>
          ) : (
            myRequests.map((req) => {
              const assignedDriver = drivers.find((d) => d.id === req.assignedDriverId);
              const linkedShipment = req.convertedTrackingNumber
                ? shipments.find((s) => s.trackingNumber === req.convertedTrackingNumber)
                : undefined;

              return (
                <div
                  key={req.id}
                  className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-navy text-xs">{req.requestCode}</span>
                        <span className="px-2 py-0.5 rounded-md bg-navy-50 text-navy text-[10px] font-bold">
                          {req.reason}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-brand-orange shrink-0" />
                        {req.pickupCity}
                        {req.destinationCity ? ` → ${req.destinationCity}` : ' (Destination TBD)'}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold border whitespace-nowrap ${STATUS_STYLE[req.status]}`}
                    >
                      {req.status}
                    </span>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed">{req.loadDescription}</p>

                  <div className="flex flex-wrap gap-1.5 text-[10px]">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold">
                      {req.estimatedWeightRange}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold">
                      {req.preferredVehicle}
                    </span>
                    {req.needsLoadingCrew && (
                      <span className="px-2 py-0.5 rounded-md bg-brand-orange-light text-brand-orange font-semibold">
                        Loading Crew
                      </span>
                    )}
                    {req.needsOnSiteWeighing && (
                      <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-semibold">
                        On-Site Weighing
                      </span>
                    )}
                    {req.needsHeavyPackaging && (
                      <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 font-semibold">
                        Heavy Packaging
                      </span>
                    )}
                  </div>

                  {(req.ownerNotes || req.quotedAmount) && (
                    <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-emerald-900">Owner Desk Response</span>
                        {req.quotedAmount && (
                          <span className="font-extrabold text-emerald-700">
                            Quote: {formatCurrency(req.quotedAmount, settings.currencySymbol)}
                          </span>
                        )}
                      </div>
                      {req.ownerNotes && <p className="text-emerald-800">{req.ownerNotes}</p>}
                    </div>
                  )}

                  {assignedDriver && (
                    <div className="p-3 rounded-xl bg-brand-surface text-xs flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">
                          Assigned Pickup Team
                        </span>
                        <span className="font-bold text-navy">
                          {assignedDriver.name} • {assignedDriver.vehicleType} ({assignedDriver.vehicleNumber})
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-600">{assignedDriver.phone}</span>
                    </div>
                  )}

                  {req.convertedTrackingNumber && (
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-xs text-slate-600">
                        Live Tracking:{' '}
                        <strong className="font-mono text-navy">{req.convertedTrackingNumber}</strong>
                      </span>
                      {linkedShipment && onSelectShipment ? (
                        <button
                          type="button"
                          onClick={() => onSelectShipment(linkedShipment)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy text-white text-xs font-semibold hover:bg-navy-700 transition"
                        >
                          View Shipment <ExternalLink className="w-3 h-3" />
                        </button>
                      ) : (
                        <Link
                          href={`/track?id=${req.convertedTrackingNumber}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy text-white text-xs font-semibold hover:bg-navy-700 transition"
                        >
                          Track Now <ExternalLink className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {req.preferredPickupDate} • {req.preferredTimeWindow}
                    </span>
                    <span>{formatDateTime(req.createdAt)}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
