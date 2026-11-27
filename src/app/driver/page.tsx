'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Package,
  Truck,
  QrCode,
  CheckCircle2,
  MapPin,
  Wallet,
  User,
  Bell,
  ShieldCheck,
  ArrowLeft,
  Radio,
  Clock,
  Star,
  Phone,
  LogOut,
  Search,
  ChevronRight,
  Banknote,
  CheckSquare,
  Square,
  Headphones,
  Award,
  Satellite,
} from 'lucide-react';
import { useLogistics } from '@/context/LogisticsContext';
import { Logo } from '@/components/Logo';
import { PortalLoginGate } from '@/components/PortalLoginGate';
import { StatusBadge } from '@/components/StatusBadge';
import { ActiveTripConsole } from '@/components/driver/ActiveTripConsole';
import { formatCurrency, formatDateTime } from '@/lib/utils';

export default function DeliveryPartnerAppPage() {
  const {
    currentUser,
    shipments,
    drivers,
    notifications,
    settings,
    logout,
    markNotificationRead,
    addToast,
    toggleDriverAvailability,
    driverLogTrackingCheckpoint,
    updateDriverLiveLocation,
    clearDriverLiveLocation,
  } = useLogistics();

  const [tab, setTab] = useState<'jobs' | 'active' | 'scan' | 'wallet' | 'profile'>('jobs');
  // A signed-in delivery partner is locked to their own driver profile. The
  // switcher is only offered when the account has no linked driver (e.g. staff preview).
  const linkedDriverId = currentUser?.driverId;
  const [selectedDriverId, setSelectedDriverId] = useState(linkedDriverId || 'drv-1');
  const [activeShipmentId, setActiveShipmentId] = useState<string | null>(null);
  const [jobFilter, setJobFilter] = useState<'all' | 'pickups' | 'deliveries' | 'completed'>('all');
  const [jobSearch, setJobSearch] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);

  // Shift timer (seconds while online)
  const [shiftSeconds, setShiftSeconds] = useState(1420);
  const [preShiftChecks, setPreShiftChecks] = useState({
    vehicle: true,
    fuel: true,
    scanner: true,
    idBadge: true,
  });
  const [showChecklist, setShowChecklist] = useState(false);

  // Standalone Scanner tab state
  const [scannerInput, setScannerInput] = useState('');
  const [scannerNote, setScannerNote] = useState('Scanned & verified in cargo bay');

  useEffect(() => {
    if (linkedDriverId) {
      setSelectedDriverId(linkedDriverId);
      setActiveShipmentId(null);
    }
  }, [linkedDriverId]);

  const activeDriver =
    drivers.find((d) => d.id === (linkedDriverId || selectedDriverId)) || drivers[0];

  useEffect(() => {
    if (activeDriver.availability === 'Off Shift') return;
    const timer = setInterval(() => {
      setShiftSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [activeDriver.availability]);

  const formatTimer = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const driverShipments = shipments.filter(
    (s) =>
      s.assignedPickupDriverId === activeDriver.id ||
      s.assignedDeliveryDriverId === activeDriver.id
  );

  const pickupJobs = driverShipments.filter((s) => s.status === 'Pickup Scheduled');
  const deliveryJobs = driverShipments.filter((s) =>
    ['Picked Up', 'Out for Delivery'].includes(s.status)
  );
  const completedJobs = driverShipments.filter((s) =>
    ['Delivered', 'Delivery Failed'].includes(s.status)
  );
  // Only parcels this driver actually delivered earn a trip payout
  const paidTrips = driverShipments.filter(
    (s) => s.status === 'Delivered' && (s.proofOfDelivery?.driverId || s.assignedDeliveryDriverId) === activeDriver.id
  );

  const activeShipment =
    driverShipments.find((s) => s.id === activeShipmentId) ||
    deliveryJobs[0] ||
    pickupJobs[0] ||
    null;

  const filteredJobs = (
    jobFilter === 'pickups'
      ? pickupJobs
      : jobFilter === 'deliveries'
      ? deliveryJobs
      : jobFilter === 'completed'
      ? completedJobs
      : [...pickupJobs, ...deliveryJobs, ...completedJobs]
  ).filter(
    (s) =>
      s.trackingNumber.toLowerCase().includes(jobSearch.toLowerCase()) ||
      s.sender.city.toLowerCase().includes(jobSearch.toLowerCase()) ||
      s.receiver.city.toLowerCase().includes(jobSearch.toLowerCase()) ||
      s.receiver.name.toLowerCase().includes(jobSearch.toLowerCase())
  );

  const driverNotifs = notifications.filter(
    (n) => n.targetRoles.includes('driver') && (!n.targetDriverId || n.targetDriverId === activeDriver.id)
  );
  const codInHand = driverShipments
    .filter((s) => s.paymentStatus === 'COD Collected')
    .reduce((acc, s) => acc + s.codAmount, 0);
  const codPendingToCollect = driverShipments
    .filter((s) => s.paymentStatus === 'COD Pending')
    .reduce((acc, s) => acc + s.codAmount, 0);

  const openTrip = (shipmentId: string) => {
    setActiveShipmentId(shipmentId);
    setTab('active');
  };

  const handleStandaloneScan = (mode: 'open' | 'pickup' | 'ping') => {
    const code = scannerInput.trim().toLowerCase();
    if (!code) {
      addToast('Enter a Tracking Number', 'Scan or type the parcel barcode first.', 'error');
      return;
    }
    const match = driverShipments.find((s) => s.trackingNumber.toLowerCase() === code);
    if (!match) {
      const exists = shipments.some((s) => s.trackingNumber.toLowerCase() === code);
      addToast(
        exists ? 'Not Assigned to You' : 'Tracking ID Not Found',
        exists
          ? 'This parcel is assigned to another delivery partner. Contact dispatch if you have it.'
          : 'Select or enter a valid Demo Logistics tracking number.',
        'error'
      );
      return;
    }
    if (mode === 'open') {
      openTrip(match.id);
    } else if (mode === 'pickup') {
      if (match.status !== 'Pickup Scheduled') {
        addToast('Pickup Not Allowed', `${match.trackingNumber} is already "${match.status}".`, 'error');
        return;
      }
      // Pickup needs the selfie + parcel photo, so open the pickup step instead of confirming blindly
      openTrip(match.id);
      addToast('Barcode Matched', `Take the selfie and parcel photo to confirm pickup of ${match.trackingNumber}.`, 'info');
    } else {
      if (['Delivered', 'Cancelled', 'Return to Sender'].includes(match.status)) {
        addToast('Trip Closed', `${match.trackingNumber} is "${match.status}" — no further checkpoints.`, 'error');
        return;
      }
      driverLogTrackingCheckpoint(
        match.id,
        activeDriver.id,
        activeDriver.currentLocation,
        scannerNote || 'Parcel scanned during transit check'
      );
    }
  };

  const allChecked = Object.values(preShiftChecks).every(Boolean);

  // ===== Live GPS sharing (phone location → dispatcher & admin live map) =====
  const [gpsOn, setGpsOn] = useState(false);
  const [gpsInfo, setGpsInfo] = useState<{ accuracy?: number; error?: string }>({});
  const lastSentRef = useRef(0);
  const gpsDriverId = activeDriver.id;

  useEffect(() => {
    if (!gpsOn) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsInfo({ error: 'This device does not support GPS location.' });
      setGpsOn(false);
      return;
    }
    const onFix = (pos: GeolocationPosition) => {
      setGpsInfo({ accuracy: Math.round(pos.coords.accuracy) });
      const nowMs = Date.now();
      if (nowMs - lastSentRef.current < 3000) return; // never more than one update per 3 s
      lastSentRef.current = nowMs;
      updateDriverLiveLocation(gpsDriverId, {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        accuracyM: Math.round(pos.coords.accuracy),
        speedKmh: pos.coords.speed != null ? Math.round(pos.coords.speed * 3.6) : null,
        heading: pos.coords.heading ?? null,
        updatedAt: new Date(nowMs).toISOString(),
      });
    };
    const onError = (err: GeolocationPositionError) => {
      setGpsInfo({
        error:
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied — allow location for this site to share GPS.'
            : 'Unable to get a GPS fix. Move to an open area and try again.',
      });
      if (err.code === err.PERMISSION_DENIED) setGpsOn(false);
    };
    // Poll a fresh fix every 4 s (one request at a time). This is more reliable than
    // watchPosition, which many phones stop firing while stationary or moving slowly.
    let inFlight = false;
    let stopped = false;
    const poll = () => {
      if (inFlight || stopped) return;
      inFlight = true;
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          inFlight = false;
          if (!stopped) onFix(pos);
        },
        (err) => {
          inFlight = false;
          if (!stopped) onError(err);
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 }
      );
    };
    poll();
    const timer = setInterval(poll, 4000);
    return () => {
      stopped = true;
      clearInterval(timer);
      lastSentRef.current = 0;
      clearDriverLiveLocation(gpsDriverId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gpsOn, gpsDriverId]);

  return (
    <PortalLoginGate role="driver">
      <div className="min-h-screen bg-brand-bg pb-24">
        {/* Mobile-First App Top Bar */}
        <header className="sticky top-0 z-40 bg-navy text-white shadow-lg">
          <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Link
                href="/"
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition"
                aria-label="Back to website"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <Logo variant="light" compact />
              <span className="px-2 py-0.5 rounded-full bg-brand-orange text-[10px] font-bold uppercase tracking-wide">
                Partner App
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setNotifOpen((v) => !v);
                  driverNotifs.filter((n) => !n.read).forEach((n) => markNotificationRead(n.id));
                }}
                className="relative p-2 rounded-xl bg-white/10 hover:bg-white/20 transition"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {driverNotifs.some((n) => !n.read) && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-brand-orange" />
                )}
              </button>
              <button
                onClick={logout}
                className="p-2 rounded-xl bg-white/10 hover:bg-rose-500/30 text-slate-200 hover:text-white transition"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Live Telemetry & Shift Control Bar */}
          <div className="bg-navy-900/95 border-t border-white/10">
            <div className="max-w-3xl mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {linkedDriverId ? (
                  <span className="px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs font-bold text-white">
                    {activeDriver.name} ({activeDriver.city})
                  </span>
                ) : (
                <select
                  value={activeDriver.id}
                  onChange={(e) => {
                    setSelectedDriverId(e.target.value);
                    setActiveShipmentId(null);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/15 text-xs font-bold text-white"
                >
                  {drivers.map((d) => (
                    <option key={d.id} value={d.id} className="text-navy">
                      {d.name} ({d.city})
                    </option>
                  ))}
                </select>
                )}
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 text-[11px] font-mono text-slate-300">
                  <Clock className="w-3.5 h-3.5 text-brand-orange" />
                  Shift {formatTimer(shiftSeconds)}
                </span>
                <button
                  onClick={() => {
                    setGpsInfo({});
                    setGpsOn((v) => !v);
                  }}
                  data-testid="gps-toggle"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition ${
                    gpsOn ? 'bg-emerald-500 text-white' : 'bg-white/10 text-slate-200 hover:bg-white/20'
                  }`}
                  title="Share your live location with dispatch"
                >
                  <Satellite className={`w-3.5 h-3.5 ${gpsOn ? 'animate-pulse' : ''}`} />
                  {gpsOn ? `Live GPS on${gpsInfo.accuracy ? ` · ±${gpsInfo.accuracy} m` : ''}` : 'Share live GPS'}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {(['Available', 'On Delivery', 'Off Shift'] as const).map((status) => (
                  <button
                    key={status}
                    onClick={() => toggleDriverAvailability(activeDriver.id, status)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition ${
                      activeDriver.availability === status
                        ? status === 'Available'
                          ? 'bg-emerald-500 text-white'
                          : status === 'On Delivery'
                          ? 'bg-brand-orange text-white'
                          : 'bg-slate-500 text-white'
                        : 'bg-white/10 text-slate-300 hover:bg-white/20'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {gpsInfo.error && (
            <div className="max-w-3xl mx-auto px-4 pb-2">
              <p className="px-3 py-2 rounded-xl bg-rose-500/20 border border-rose-400/40 text-[11px] font-semibold text-rose-100">
                {gpsInfo.error}
              </p>
            </div>
          )}

          {/* Notification Dropdown */}
          {notifOpen && (
            <div className="max-w-3xl mx-auto px-4 pb-3">
              <div className="bg-white text-navy rounded-2xl p-4 shadow-2xl border border-slate-200 space-y-2 max-h-64 overflow-y-auto">
                <div className="flex items-center justify-between text-xs font-bold border-b border-slate-100 pb-2">
                  <span>Dispatch Alerts ({driverNotifs.length})</span>
                  <button onClick={() => setNotifOpen(false)} className="text-brand-orange">Close</button>
                </div>
                {driverNotifs.slice(0, 6).map((n) => (
                  <div key={n.id} className="p-2.5 rounded-xl bg-brand-surface text-xs">
                    <p className="font-bold">{n.title}</p>
                    <p className="text-slate-600 mt-0.5">{n.message}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{formatDateTime(n.createdAt)}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </header>

        <main className="max-w-3xl mx-auto px-4 py-5 space-y-5">
          {/* TAB 1: JOB QUEUE */}
          {tab === 'jobs' && (
            <>
              {/* Live Demo GPS Banner & Pre-Shift Safety Checklist */}
              <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-card space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <Radio className="w-4 h-4 text-emerald-500 animate-pulse" />
                    <span className="font-bold text-navy">Demo Telemetry Active</span>
                    <span className="text-slate-400">• {activeDriver.currentLocation}</span>
                  </div>
                  <button
                    onClick={() => setShowChecklist((v) => !v)}
                    className="text-xs font-bold text-brand-orange hover:underline"
                  >
                    {allChecked ? 'Pre-Shift Check: Passed ✓' : 'Complete Pre-Shift Check'}
                  </button>
                </div>

                {showChecklist && (
                  <div className="pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { k: 'vehicle' as const, label: 'Vehicle Ready' },
                      { k: 'fuel' as const, label: 'Fuel / Charge OK' },
                      { k: 'scanner' as const, label: 'Scanner Active' },
                      { k: 'idBadge' as const, label: 'ID & Uniform' },
                    ].map((c) => (
                      <button
                        key={c.k}
                        onClick={() => setPreShiftChecks((p) => ({ ...p, [c.k]: !p[c.k] }))}
                        className={`p-2 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 ${
                          preShiftChecks[c.k]
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : 'bg-slate-50 border-slate-200 text-slate-500'
                        }`}
                      >
                        {preShiftChecks[c.k] ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                        {c.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* KPI Strip */}
              <div className="grid grid-cols-4 gap-2.5">
                <div className="bg-white rounded-2xl p-3 border border-slate-200 shadow-card text-center">
                  <p className="text-lg sm:text-xl font-extrabold text-brand-orange">{pickupJobs.length}</p>
                  <p className="text-[10px] sm:text-[11px] font-semibold text-slate-500">Pickups</p>
                </div>
                <div className="bg-white rounded-2xl p-3 border border-slate-200 shadow-card text-center">
                  <p className="text-lg sm:text-xl font-extrabold text-navy">{deliveryJobs.length}</p>
                  <p className="text-[10px] sm:text-[11px] font-semibold text-slate-500">Deliveries</p>
                </div>
                <div className="bg-white rounded-2xl p-3 border border-slate-200 shadow-card text-center">
                  <p className="text-lg sm:text-xl font-extrabold text-emerald-600">{completedJobs.length}</p>
                  <p className="text-[10px] sm:text-[11px] font-semibold text-slate-500">Completed</p>
                </div>
                <div className="bg-white rounded-2xl p-3 border border-slate-200 shadow-card text-center">
                  <p className="text-lg sm:text-xl font-extrabold text-navy">
                    {formatCurrency(activeDriver.todayEarnings, settings.currencySymbol)}
                  </p>
                  <p className="text-[10px] sm:text-[11px] font-semibold text-slate-500">Today</p>
                </div>
              </div>

              {/* Search & Segmented Filters */}
              <div className="space-y-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={jobSearch}
                    onChange={(e) => setJobSearch(e.target.value)}
                    placeholder="Search assigned jobs by tracking #, city, receiver..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs text-navy focus:outline-none focus:border-brand-orange"
                  />
                </div>
                <div className="grid grid-cols-4 gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
                  {(
                    [
                      { id: 'all', label: `All (${driverShipments.length})` },
                      { id: 'pickups', label: `Pickups (${pickupJobs.length})` },
                      { id: 'deliveries', label: `Active (${deliveryJobs.length})` },
                      { id: 'completed', label: `Done (${completedJobs.length})` },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setJobFilter(f.id)}
                      className={`py-2 rounded-lg text-[11px] font-bold transition ${
                        jobFilter === f.id ? 'bg-navy text-white' : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Job Cards List */}
              <div className="space-y-3">
                {filteredJobs.length === 0 ? (
                  <div className="bg-white rounded-2xl p-8 text-center border border-slate-200 space-y-2">
                    <Package className="w-10 h-10 text-slate-300 mx-auto" />
                    <p className="text-sm font-bold text-navy">No jobs in this filter</p>
                    <p className="text-xs text-slate-500">
                      Assign a new shipment to {activeDriver.name} from the{' '}
                      <Link href="/dispatcher" className="text-brand-orange font-bold underline">
                        Dispatcher Panel
                      </Link>
                      .
                    </p>
                  </div>
                ) : (
                  filteredJobs.map((job) => (
                    <div
                      key={job.id}
                      className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-card hover:border-brand-orange/60 transition space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-extrabold text-sm text-navy">
                              {job.trackingNumber}
                            </span>
                            {job.codAmount > 0 && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                                COD {formatCurrency(job.codAmount, settings.currencySymbol)}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {job.parcelDescription} • {job.weightKg} kg • {job.serviceType}
                          </p>
                        </div>
                        <StatusBadge status={job.status} />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-brand-surface p-3 rounded-xl">
                        <div className="flex items-start gap-2">
                          <MapPin className="w-3.5 h-3.5 text-brand-orange shrink-0 mt-0.5" />
                          <div>
                            <span className="text-[10px] font-bold uppercase text-slate-400 block">From</span>
                            <span className="font-bold text-navy">{job.sender.name}</span>
                            <span className="block text-slate-500">{job.sender.city}</span>
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <div>
                            <span className="text-[10px] font-bold uppercase text-slate-400 block">To</span>
                            <span className="font-bold text-navy">{job.receiver.name}</span>
                            <span className="block text-slate-500">{job.receiver.city}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11px] text-slate-500">
                          {job.history.length} tracking events • Est. Payout{' '}
                          <strong className="text-emerald-600">{formatCurrency(180, settings.currencySymbol)}</strong>
                        </span>
                        <button
                          onClick={() => openTrip(job.id)}
                          className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold transition"
                        >
                          Open Step-by-Step Trip
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {/* TAB 2: ACTIVE TRIP STEP-BY-STEP EXECUTION CONSOLE */}
          {tab === 'active' &&
            (activeShipment ? (
              <ActiveTripConsole
                key={activeShipment.id}
                shipment={activeShipment}
                driver={activeDriver}
                onBack={() => setTab('jobs')}
              />
            ) : (
              <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 space-y-3">
                <Truck className="w-12 h-12 text-slate-300 mx-auto" />
                <h3 className="font-bold text-navy">No Active Trip Selected</h3>
                <p className="text-xs text-slate-500">Select any assigned job from the Jobs tab to start step-by-step execution.</p>
                <button
                  onClick={() => setTab('jobs')}
                  className="px-5 py-2.5 rounded-xl bg-brand-orange text-white text-xs font-bold"
                >
                  Browse Assigned Jobs
                </button>
              </div>
            ))}

          {/* TAB 3: STANDALONE BARCODE / QR SCANNER */}
          {tab === 'scan' && (
            <div className="bg-white rounded-2xl p-5 sm:p-7 border border-slate-200 shadow-card space-y-5">
              <div className="p-7 rounded-2xl bg-navy text-white text-center border-2 border-dashed border-brand-orange/70 space-y-2">
                <QrCode className="w-14 h-14 text-brand-orange mx-auto" />
                <h2 className="text-lg font-extrabold">Parcel Barcode / QR Scanner</h2>
                <p className="text-xs text-slate-300 max-w-md mx-auto">
                  Scan any Demo Logistics parcel label to jump directly into its trip console, confirm pickup, or log a live transit checkpoint.
                </p>
              </div>

              <div className="space-y-3">
                <label className="block text-xs font-bold text-navy">Tracking Number / Barcode</label>
                <input
                  value={scannerInput}
                  onChange={(e) => setScannerInput(e.target.value)}
                  placeholder="Enter or tap a tracking ID below..."
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 font-mono text-sm text-navy"
                />
                <input
                  value={scannerNote}
                  onChange={(e) => setScannerNote(e.target.value)}
                  placeholder="Checkpoint note (for transit ping)"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs text-navy"
                />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    onClick={() => handleStandaloneScan('open')}
                    className="py-2.5 rounded-xl bg-navy text-white text-xs font-bold hover:bg-navy-700"
                  >
                    Open Trip Console
                  </button>
                  <button
                    onClick={() => handleStandaloneScan('pickup')}
                    className="py-2.5 rounded-xl bg-brand-orange text-white text-xs font-bold hover:bg-brand-orange-hover"
                  >
                    Scan &amp; Start Pickup
                  </button>
                  <button
                    onClick={() => handleStandaloneScan('ping')}
                    className="py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                  >
                    Log Transit Ping
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <p className="text-[11px] font-bold uppercase text-slate-400 mb-2">Tap to Populate Assigned Parcel:</p>
                <div className="flex flex-wrap gap-2">
                  {driverShipments.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setScannerInput(s.trackingNumber)}
                      className="px-3 py-1.5 rounded-lg bg-brand-surface hover:bg-brand-orange-light font-mono text-xs font-bold text-navy transition"
                    >
                      {s.trackingNumber}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: WALLET, EARNINGS & COD LEDGER */}
          {tab === 'wallet' && (
            <div className="space-y-4">
              <div className="bg-navy text-white rounded-2xl p-6 dotted-map-bg space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-brand-orange">Partner Earnings</p>
                    <p className="text-3xl font-extrabold mt-1">
                      {formatCurrency(activeDriver.earningsTotal, settings.currencySymbol)}
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-brand-orange">
                    <Wallet className="w-6 h-6" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/10 text-xs">
                  <div>
                    <span className="text-slate-400 block">Today</span>
                    <strong className="text-base text-emerald-400">
                      {formatCurrency(activeDriver.todayEarnings, settings.currencySymbol)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Trips Done</span>
                    <strong className="text-base">{activeDriver.completedDeliveries}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Rating</span>
                    <strong className="text-base inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-brand-orange fill-brand-orange" />
                      {activeDriver.rating}
                    </strong>
                  </div>
                </div>
              </div>

              {/* COD Cash-in-Hand Card */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
                    <Banknote className="w-4 h-4" /> COD Cash Collected (To Deposit)
                  </div>
                  <p className="text-2xl font-extrabold text-navy mt-1">
                    {formatCurrency(codInHand, settings.currencySymbol)}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-brand-surface border border-slate-200">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
                    <Clock className="w-4 h-4 text-brand-orange" /> Pending COD on Route
                  </div>
                  <p className="text-2xl font-extrabold text-navy mt-1">
                    {formatCurrency(codPendingToCollect, settings.currencySymbol)}
                  </p>
                </div>
              </div>

              {/* Trip Payout Breakdown */}
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card space-y-3">
                <h3 className="font-bold text-navy text-sm">Recent Completed Trip Payouts</h3>
                {paidTrips.length === 0 ? (
                  <p className="text-xs text-slate-500">Complete a delivery to see trip payouts credited live.</p>
                ) : (
                  paidTrips.map((s) => (
                    <div key={s.id} className="p-3 rounded-xl bg-brand-surface flex items-center justify-between text-xs">
                      <div>
                        <p className="font-mono font-bold text-navy">{s.trackingNumber}</p>
                        <p className="text-slate-500">{s.receiver.city} • {formatDateTime(s.updatedAt)}</p>
                      </div>
                      <div className="text-right">
                        <span className="font-extrabold text-emerald-600 block">
                          +{formatCurrency(180, settings.currencySymbol)}
                        </span>
                        <StatusBadge status={s.status} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 5: PROFILE, DOCUMENTS & DISPATCH SUPPORT */}
          {tab === 'profile' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-card space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-navy text-brand-orange font-extrabold text-xl flex items-center justify-center">
                      {activeDriver.name.charAt(0)}
                    </div>
                    <div>
                      <h2 className="text-lg font-extrabold text-navy flex items-center gap-1.5">
                        {activeDriver.name}
                        <ShieldCheck className="w-4 h-4 text-emerald-500" />
                      </h2>
                      <p className="text-xs text-slate-500">
                        Verified Partner • ★ {activeDriver.rating} • {activeDriver.completedDeliveries} deliveries
                      </p>
                    </div>
                  </div>
                  <Award className="w-7 h-7 text-brand-orange shrink-0" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-3 border-t border-slate-100">
                  <div className="p-3 rounded-xl bg-brand-surface"><span className="text-slate-400 block">Phone</span><strong className="text-navy">{activeDriver.phone}</strong></div>
                  <div className="p-3 rounded-xl bg-brand-surface"><span className="text-slate-400 block">Driving License</span><strong className="text-navy font-mono">{activeDriver.licenseNumber}</strong></div>
                  <div className="p-3 rounded-xl bg-brand-surface"><span className="text-slate-400 block">Assigned Vehicle</span><strong className="text-navy">{activeDriver.vehicleNumber} ({activeDriver.vehicleType})</strong></div>
                  <div className="p-3 rounded-xl bg-brand-surface"><span className="text-slate-400 block">Operating City</span><strong className="text-navy">{activeDriver.city}</strong></div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card space-y-3">
                <h3 className="font-bold text-navy text-sm flex items-center gap-2">
                  <Headphones className="w-4 h-4 text-brand-orange" /> Operations &amp; Emergency Support
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    onClick={() => addToast('Calling Dispatcher Desk (Demo)', 'Connected to Demo Logistics Central Dispatch.', 'info')}
                    className="py-2.5 px-4 rounded-xl bg-navy text-white text-xs font-bold flex items-center justify-center gap-2"
                  >
                    <Phone className="w-4 h-4 text-brand-orange" /> Call Dispatcher Desk
                  </button>
                  <button
                    onClick={() => addToast('Roadside Assistance Alerted (Demo)', 'Operations team notified of support request.', 'warning')}
                    className="py-2.5 px-4 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold flex items-center justify-center gap-2"
                  >
                    <ShieldCheck className="w-4 h-4" /> SOS / Breakdown Alert
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* 5-Tab Mobile Bottom Navigation Bar */}
        <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 z-40 shadow-[0_-4px_16px_rgba(16,31,54,0.06)]">
          <div className="max-w-3xl mx-auto grid grid-cols-5">
            {[
              { id: 'jobs', label: 'Jobs', icon: Package },
              { id: 'active', label: 'Active Trip', icon: Truck },
              { id: 'scan', label: 'Scan', icon: QrCode },
              { id: 'wallet', label: 'Wallet', icon: Wallet },
              { id: 'profile', label: 'Profile', icon: User },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id as typeof tab)}
                className={`py-2.5 flex flex-col items-center gap-0.5 text-[10px] sm:text-[11px] font-bold transition ${
                  tab === item.id ? 'text-brand-orange' : 'text-slate-400 hover:text-navy'
                }`}
              >
                <item.icon className="w-5 h-5" />
                {item.label}
              </button>
            ))}
          </div>
        </nav>
      </div>
    </PortalLoginGate>
  );
}
