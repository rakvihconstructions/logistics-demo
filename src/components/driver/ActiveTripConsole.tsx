'use client';

import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  MapPin,
  Phone,
  Navigation,
  QrCode,
  Package,
  Truck,
  ShieldCheck,
  Camera,
  AlertTriangle,
  Clock,
  Radio,
  Banknote,
  Send,
  CheckSquare,
  Square,
} from 'lucide-react';
import { DeliveryPartner, Shipment } from '@/types/logistics';
import { useLogistics } from '@/context/LogisticsContext';
import { StatusBadge } from '@/components/StatusBadge';
import { SignaturePad } from '@/components/driver/SignaturePad';
import { PhotoCapture } from '@/components/driver/PhotoCapture';
import { ProofPhotos } from '@/components/ProofPhotos';
import { saveMedia } from '@/lib/mediaStore';
import { formatCurrency, formatDateTime } from '@/lib/utils';

interface ActiveTripConsoleProps {
  shipment: Shipment;
  driver: DeliveryPartner;
  onBack: () => void;
}

const STEP_LABELS = [
  { id: 1, label: 'Accept' },
  { id: 2, label: 'Arrive' },
  { id: 3, label: 'Scan & Pickup' },
  { id: 4, label: 'Start Delivery' },
  { id: 5, label: 'OTP & POD' },
];

function getTripStep(s: Shipment): number {
  if (s.status === 'Delivered') return 6;
  if (s.status === 'Out for Delivery') return 5;
  if (s.status === 'Picked Up') return 4;
  if (s.status === 'Pickup Scheduled') {
    if (s.driverArrivedPickup) return 3;
    if (s.driverAccepted) return 2;
    return 1;
  }
  // Failed / on hold / returned / cancelled / not yet scheduled: no driver action available
  return 0;
}

const CLOSED_MESSAGES: Partial<Record<Shipment['status'], string>> = {
  'Delivery Failed': 'Delivery attempt failed. Keep the parcel safe — the dispatcher will schedule a re-attempt and it will reappear in your Active jobs.',
  'On Hold': 'This shipment is on hold by operations. Wait for dispatcher instructions.',
  'Return to Sender': 'This shipment is being returned to the sender. No delivery action is required.',
  Cancelled: 'This shipment was cancelled.',
  'Booking Confirmed': 'This job is not scheduled for you yet. Wait for the dispatcher to assign it.',
};

export function ActiveTripConsole({ shipment, driver, onBack }: ActiveTripConsoleProps) {
  const {
    settings,
    addToast,
    driverAcceptJob,
    driverRejectJob,
    driverMarkArrivedPickup,
    driverConfirmPickup,
    driverLogTrackingCheckpoint,
    driverMarkOutForDelivery,
    driverConfirmDelivery,
    driverReportFailure,
  } = useLogistics();

  const currentStep = getTripStep(shipment);

  // Pickup steps belong to the pickup driver; delivery steps to the delivery driver
  // (same person by default). Prevents acting on a parcel that was reassigned.
  const isMyPickup = shipment.assignedPickupDriverId === driver.id;
  const isMyDelivery =
    shipment.assignedDeliveryDriverId === driver.id ||
    (!shipment.assignedDeliveryDriverId && isMyPickup);
  const canAct = currentStep >= 1 && currentStep <= 3 ? isMyPickup : currentStep >= 4 && currentStep <= 5 ? isMyDelivery : true;

  // Reject state
  const [showReject, setShowReject] = useState(false);
  const [rejectReason, setRejectReason] = useState('Vehicle at full capacity');

  // Pickup inspection & scan state
  const [checks, setChecks] = useState({ intact: true, labelOk: true, weightOk: true });
  const [scanCode, setScanCode] = useState(shipment.trackingNumber);
  const [scanningAnim, setScanningAnim] = useState(false);
  const [pickupSelfieId, setPickupSelfieId] = useState<string | undefined>();
  const [pickupParcelId, setPickupParcelId] = useState<string | undefined>();
  const [pickupError, setPickupError] = useState('');

  const handleConfirmPickup = () => {
    setPickupError('');
    if (scanCode.trim().toUpperCase() !== shipment.trackingNumber.toUpperCase()) {
      setPickupError(
        `Scanned barcode "${scanCode.trim() || '—'}" does not match ${shipment.trackingNumber}. Re-scan the label on the parcel.`
      );
      return;
    }
    if (!checks.intact || !checks.labelOk || !checks.weightOk) {
      setPickupError(
        'All inspection checks must pass before collecting. If the packaging is damaged, the label is unreadable or the weight differs, do not collect — call the dispatcher.'
      );
      return;
    }
    if (!pickupSelfieId || !pickupParcelId) {
      setPickupError(
        !pickupSelfieId
          ? 'Take a selfie holding the parcel (photo 1 of 2) before confirming pickup.'
          : 'Take a clear photo of the parcel with its label (photo 2 of 2) before confirming pickup.'
      );
      return;
    }
    const res = driverConfirmPickup(shipment.id, driver.id, scanCode.trim().toUpperCase(), {
      selfiePhotoId: pickupSelfieId,
      parcelPhotoId: pickupParcelId,
    });
    if (!res.ok) setPickupError(res.error || 'Pickup could not be confirmed.');
  };

  // Live checkpoint logger state
  const [checkpointLoc, setCheckpointLoc] = useState(driver.currentLocation);
  const [checkpointNote, setCheckpointNote] = useState('');

  // POD & Delivery confirmation state
  const [receiverName, setReceiverName] = useState(shipment.receiver.name);
  const [otpInput, setOtpInput] = useState('');
  const [signatureDataUrl, setSignatureDataUrl] = useState('');
  const [codCollected, setCodCollected] = useState(false);
  const [dropSelfieId, setDropSelfieId] = useState<string | undefined>();
  const [dropParcelId, setDropParcelId] = useState<string | undefined>();
  const [podError, setPodError] = useState('');
  const [completing, setCompleting] = useState(false);

  // Failure state
  const [showFail, setShowFail] = useState(false);
  const [failReason, setFailReason] = useState('Customer Unavailable');
  const [failNotes, setFailNotes] = useState('');

  const simulateBarcodeScan = () => {
    setScanningAnim(true);
    setTimeout(() => {
      setScanCode(shipment.trackingNumber);
      setScanningAnim(false);
      addToast('Barcode Scanned (Demo)', `Verified ${shipment.trackingNumber}`, 'success');
    }, 650);
  };

  const handleLogQuickPing = (note: string) => {
    driverLogTrackingCheckpoint(shipment.id, driver.id, checkpointLoc || driver.city, note);
  };

  const handleCustomCheckpoint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkpointNote.trim()) return;
    driverLogTrackingCheckpoint(shipment.id, driver.id, checkpointLoc || driver.city, checkpointNote);
    setCheckpointNote('');
  };

  const handleCompleteDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    setPodError('');
    // Order: 1-2 photos → COD → 3 signature → 4 OTP
    if (!dropSelfieId) return setPodError('Step 1: take a selfie with the parcel at the doorstep.');
    if (!dropParcelId) return setPodError('Step 2: take a photo of the parcel being handed over.');
    if (shipment.codAmount > 0 && !codCollected) {
      return setPodError(`Confirm collection of COD amount ${formatCurrency(shipment.codAmount, settings.currencySymbol)}.`);
    }
    if (!receiverName.trim()) return setPodError('Enter the name of the person receiving the parcel.');
    if (!signatureDataUrl) return setPodError('Step 3: ask the receiver to sign on the signature pad.');
    if (!/^\d{4}$/.test(otpInput.trim())) return setPodError('Step 4: enter the 4-digit OTP from the receiver.');

    setCompleting(true);
    try {
      const signatureImageId = `${shipment.id}:delivery:signature:${Date.now()}`;
      await saveMedia(signatureImageId, signatureDataUrl, 'Receiver signature');
      const res = driverConfirmDelivery(shipment.id, driver.id, {
        receiverName: receiverName.trim(),
        otpEntered: otpInput.trim(),
        signatureText: `${receiverName.trim()} (Signed on App)`,
        photoLabel: `POD-${shipment.trackingNumber}.jpg`,
        selfiePhotoId: dropSelfieId,
        parcelPhotoId: dropParcelId,
        signatureImageId,
      });
      if (!res.ok) setPodError(res.error || 'OTP verification failed');
    } catch {
      setPodError('Could not save the signature on this device. Please try again.');
    } finally {
      setCompleting(false);
    }
  };

  const stamp = (stage: string) => ({ trackingNumber: shipment.trackingNumber, stage, driverName: driver.name });

  return (
    <div className="space-y-4">
      {/* Top Trip Header */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-card space-y-4">
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-navy hover:text-brand-orange transition"
          >
            <ArrowLeft className="w-4 h-4" /> All Jobs
          </button>
          <StatusBadge status={shipment.status} />
        </div>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Active Consignment
            </p>
            <h2 className="text-lg font-mono font-extrabold text-navy">{shipment.trackingNumber}</h2>
            <p className="text-xs text-slate-500">
              {shipment.parcelDescription} • {shipment.weightKg} kg • Qty {shipment.quantity} • {shipment.serviceType}
            </p>
          </div>
          <div className="text-right">
            <span className="text-[10px] font-bold uppercase text-slate-400 block">Trip Payout</span>
            <span className="text-base font-extrabold text-emerald-600">
              +{formatCurrency(180, settings.currencySymbol)}
            </span>
          </div>
        </div>

        {/* 5-Step Direct Delivery Progress Stepper */}
        <div className="pt-2 border-t border-slate-100">
          <div className="grid grid-cols-5 gap-1">
            {STEP_LABELS.map((st) => {
              const done = currentStep > st.id;
              const active = currentStep === st.id;
              return (
                <div key={st.id} className="text-center">
                  <div
                    className={`h-1.5 rounded-full mb-1.5 transition-all ${
                      done
                        ? 'bg-emerald-500'
                        : active
                        ? 'bg-brand-orange'
                        : 'bg-slate-200'
                    }`}
                  />
                  <span
                    className={`block text-[10px] font-bold leading-tight ${
                      done ? 'text-emerald-600' : active ? 'text-brand-orange' : 'text-slate-400'
                    }`}
                  >
                    {st.id}. {st.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Simulated Live Route Card */}
      <div className="bg-navy-900 text-white rounded-2xl p-4 sm:p-5 dotted-map-bg border border-navy-700 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-orange">
            <Navigation className="w-4 h-4" />
            Simulated Route Guidance (Demo)
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-[11px] font-semibold text-slate-200">
            {currentStep <= 3 ? 'Heading to Pickup • 12 mins (4.2 km)' : 'Heading to Drop-off • 16 mins (6.1 km)'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className={`p-3 rounded-xl border ${currentStep <= 3 ? 'bg-brand-orange/15 border-brand-orange/50' : 'bg-white/5 border-white/10'}`}>
            <div className="flex items-center justify-between">
              <span className="font-bold text-brand-orange uppercase text-[10px]">Pickup Point</span>
              <button
                onClick={() => addToast('Simulated Call Started', `Calling sender ${shipment.sender.phone} (Demo)`, 'info')}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10px] font-bold"
              >
                <Phone className="w-3 h-3" /> Call
              </button>
            </div>
            <p className="font-bold text-white mt-1">{shipment.sender.name}</p>
            <p className="text-slate-300 mt-0.5">{shipment.sender.street}, {shipment.sender.city}</p>
          </div>

          <div className={`p-3 rounded-xl border ${currentStep >= 4 ? 'bg-emerald-500/15 border-emerald-400/50' : 'bg-white/5 border-white/10'}`}>
            <div className="flex items-center justify-between">
              <span className="font-bold text-emerald-400 uppercase text-[10px]">Delivery Point</span>
              <button
                onClick={() => addToast('Simulated Call Started', `Calling receiver ${shipment.receiver.phone} (Demo)`, 'info')}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10px] font-bold"
              >
                <Phone className="w-3 h-3" /> Call
              </button>
            </div>
            <p className="font-bold text-white mt-1">{shipment.receiver.name}</p>
            <p className="text-slate-300 mt-0.5">{shipment.receiver.street}, {shipment.receiver.city}</p>
          </div>
        </div>
      </div>

      {/* NO ACTION AVAILABLE: failed / held / returned / reassigned */}
      {(currentStep === 0 || !canAct) && (
        <div className="bg-white rounded-2xl p-5 border-2 border-amber-300 shadow-card space-y-2">
          <div className="flex items-center gap-2 text-navy font-extrabold text-base">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
            {currentStep === 0 ? `Shipment ${shipment.status}` : 'Reassigned to Another Partner'}
          </div>
          <p className="text-xs text-slate-600">
            {currentStep === 0
              ? CLOSED_MESSAGES[shipment.status] || 'No action is required from you on this shipment.'
              : 'This leg of the job is now assigned to a different delivery partner. Contact the dispatcher if you still have the parcel.'}
          </p>
          {shipment.exceptionReason && (
            <p className="text-xs font-semibold text-rose-700">
              Reason: {shipment.exceptionReason}
              {shipment.exceptionNotes ? ` — ${shipment.exceptionNotes}` : ''}
            </p>
          )}
          <button onClick={onBack} className="mt-1 px-5 py-2 rounded-xl bg-navy text-white text-xs font-bold">
            Return to Job Queue
          </button>
        </div>
      )}

      {/* STEP 1: ACCEPT OR REJECT JOB */}
      {canAct && currentStep === 1 && (
        <div className="bg-white rounded-2xl p-5 border-2 border-brand-orange/40 shadow-card space-y-4">
          <div className="flex items-center gap-2 text-navy font-extrabold text-base">
            <span className="w-7 h-7 rounded-full bg-brand-orange text-white text-xs flex items-center justify-center">1</span>
            Step 1: Review &amp; Accept Job Assignment
          </div>
          <p className="text-xs text-slate-600">
            Confirm you are ready to pick up this {shipment.weightKg} kg parcel within the scheduled window ({shipment.pickupWindow}).
          </p>

          {!showReject ? (
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                onClick={() => driverAcceptJob(shipment.id, driver.id)}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm transition"
              >
                <CheckCircle2 className="w-5 h-5" /> Accept Job &amp; Start Navigation
              </button>
              <button
                onClick={() => setShowReject(true)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold transition"
              >
                <XCircle className="w-4 h-4" /> Reject
              </button>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 space-y-3">
              <label className="block text-xs font-bold text-rose-800">Select Rejection Reason</label>
              <select
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white text-xs text-navy"
              >
                <option>Vehicle at full capacity</option>
                <option>Route outside current zone</option>
                <option>Vehicle maintenance / breakdown</option>
                <option>Ending shift soon</option>
              </select>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    driverRejectJob(shipment.id, driver.id, rejectReason);
                    onBack();
                  }}
                  className="flex-1 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold"
                >
                  Confirm Rejection
                </button>
                <button
                  onClick={() => setShowReject(false)}
                  className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-navy"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* STEP 2: EN ROUTE & ARRIVE AT PICKUP */}
      {canAct && currentStep === 2 && (
        <div className="bg-white rounded-2xl p-5 border-2 border-brand-orange/40 shadow-card space-y-4">
          <div className="flex items-center gap-2 text-navy font-extrabold text-base">
            <span className="w-7 h-7 rounded-full bg-brand-orange text-white text-xs flex items-center justify-center">2</span>
            Step 2: Navigate &amp; Mark Arrival at Pickup
          </div>
          <p className="text-xs text-slate-600">
            Proceed to <strong>{shipment.sender.street}, {shipment.sender.city}</strong>. Log an en-route ping or tap arrived once you reach the sender.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => handleLogQuickPing('Driver en route to pickup — ETA 10 mins')}
              className="px-3 py-2 rounded-xl bg-brand-surface hover:bg-slate-200 text-xs font-semibold text-navy transition"
            >
              + Ping: En Route (10 mins)
            </button>
            <button
              onClick={() => handleLogQuickPing('Reached pickup building gate — contacting sender')}
              className="px-3 py-2 rounded-xl bg-brand-surface hover:bg-slate-200 text-xs font-semibold text-navy transition"
            >
              + Ping: At Gate
            </button>
          </div>
          <button
            onClick={() => driverMarkArrivedPickup(shipment.id, driver.id)}
            className="w-full py-3 rounded-xl bg-navy hover:bg-navy-700 text-white text-sm font-bold flex items-center justify-center gap-2 transition"
          >
            <MapPin className="w-4 h-4 text-brand-orange" /> Mark Arrived at Pickup Location
          </button>
        </div>
      )}

      {/* STEP 3: INSPECT, BARCODE SCAN & CONFIRM PICKUP */}
      {canAct && currentStep === 3 && (
        <div className="bg-white rounded-2xl p-5 border-2 border-brand-orange/40 shadow-card space-y-4">
          <div className="flex items-center gap-2 text-navy font-extrabold text-base">
            <span className="w-7 h-7 rounded-full bg-brand-orange text-white text-xs flex items-center justify-center">3</span>
            Step 3: Inspect Parcel, Scan Barcode &amp; Collect
          </div>

          {/* Inspection Checklist */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[
              { key: 'intact' as const, label: 'Packaging Intact' },
              { key: 'labelOk' as const, label: 'Barcode Readable' },
              { key: 'weightOk' as const, label: `Weight ~${shipment.weightKg} kg` },
            ].map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setChecks((prev) => ({ ...prev, [c.key]: !prev[c.key] }))}
                className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition ${
                  checks[c.key]
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
              >
                {checks[c.key] ? <CheckSquare className="w-4 h-4 text-emerald-600" /> : <Square className="w-4 h-4" />}
                {c.label}
              </button>
            ))}
          </div>

          {/* Simulated Scanner Viewport */}
          <div className="p-5 rounded-2xl bg-navy text-white text-center relative overflow-hidden border-2 border-dashed border-brand-orange/60">
            <QrCode className={`w-12 h-12 text-brand-orange mx-auto ${scanningAnim ? 'animate-pulse' : ''}`} />
            {scanningAnim && (
              <div className="absolute inset-x-4 top-1/2 h-0.5 bg-brand-orange shadow-[0_0_12px_#F28C28] animate-bounce" />
            )}
            <p className="text-xs text-slate-300 mt-2">
              {scanningAnim ? 'Scanning barcode...' : 'Simulated Camera Barcode Scanner'}
            </p>
            <div className="mt-3 flex flex-col sm:flex-row gap-2 max-w-sm mx-auto">
              <input
                value={scanCode}
                onChange={(e) => setScanCode(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl bg-white/10 border border-white/20 text-center font-mono text-xs text-white"
              />
              <button
                type="button"
                onClick={simulateBarcodeScan}
                className="px-4 py-2 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold"
              >
                Simulate Scan
              </button>
            </div>
          </div>

          {pickupError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {pickupError}
            </div>
          )}

          {/* Pickup proof photos */}
          <div>
            <p className="text-xs font-bold text-navy mb-2">Pickup proof photos (both required)</p>
            <div className="grid grid-cols-2 gap-2.5">
              <PhotoCapture
                testId="pickup-selfie"
                title="1. Selfie with parcel"
                hint="Hold the parcel next to your face so both are clearly visible."
                facing="user"
                idPrefix={`${shipment.id}:pickup:selfie`}
                stamp={stamp('Pickup')}
                value={pickupSelfieId}
                onCaptured={(id) => {
                  setPickupSelfieId(id);
                  setPickupError('');
                }}
              />
              <PhotoCapture
                testId="pickup-parcel"
                title="2. Parcel photo"
                hint="Whole parcel with the shipping label and barcode visible."
                facing="environment"
                idPrefix={`${shipment.id}:pickup:parcel`}
                stamp={stamp('Pickup')}
                value={pickupParcelId}
                onCaptured={(id) => {
                  setPickupParcelId(id);
                  setPickupError('');
                }}
              />
            </div>
          </div>

          <button
            onClick={handleConfirmPickup}
            className="w-full px-6 py-3 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-bold shadow-sm transition"
          >
            Confirm Parcel Picked Up →
          </button>
        </div>
      )}

      {/* STEP 4: START DIRECT DELIVERY */}
      {canAct && currentStep === 4 && (
        <div className="bg-white rounded-2xl p-5 border-2 border-brand-orange/40 shadow-card space-y-4">
          <div className="flex items-center gap-2 text-navy font-extrabold text-base">
            <span className="w-7 h-7 rounded-full bg-brand-orange text-white text-xs flex items-center justify-center">4</span>
            Step 4: Start Direct Delivery to Receiver
          </div>
          <p className="text-xs text-slate-600">
            Parcel is collected and verified! Head straight to <strong>{shipment.receiver.name}</strong> ({shipment.receiver.street}, {shipment.receiver.city}) and mark Out for Delivery.
          </p>
          <button
            onClick={() => driverMarkOutForDelivery(shipment.id, driver.id)}
            className="w-full py-3 px-4 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-bold flex items-center justify-center gap-2 transition"
          >
            <Truck className="w-4 h-4" />
            Start Out for Delivery →
          </button>
        </div>
      )}

      {/* STEP 5: OTP VERIFICATION + SIGNATURE PAD + POD PHOTO + COD */}
      {canAct && currentStep === 5 && (
        <div className="bg-white rounded-2xl p-5 border-2 border-emerald-500/40 shadow-card space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-navy font-extrabold text-base">
              <span className="w-7 h-7 rounded-full bg-emerald-600 text-white text-xs flex items-center justify-center">5</span>
              Step 5: Photos, Signature &amp; OTP
            </div>
            <button
              type="button"
              onClick={() => setShowFail((v) => !v)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-100"
            >
              <AlertTriangle className="w-3.5 h-3.5" /> Failed Attempt
            </button>
          </div>

          {showFail ? (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 space-y-3">
              <h4 className="text-xs font-bold text-rose-800">Record Delivery Exception</h4>
              <select
                value={failReason}
                onChange={(e) => setFailReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white text-xs text-navy"
              >
                <option>Customer Unavailable</option>
                <option>Wrong / Incomplete Address</option>
                <option>Receiver Refused Parcel</option>
                <option>COD Cash Not Ready</option>
                <option>Premises Closed / Gate Locked</option>
              </select>
              <textarea
                rows={2}
                value={failNotes}
                onChange={(e) => setFailNotes(e.target.value)}
                placeholder="Notes for dispatcher & customer..."
                className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white text-xs text-navy"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    driverReportFailure(shipment.id, driver.id, failReason, failNotes || 'Re-attempt requested.');
                    setShowFail(false);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold"
                >
                  Confirm Failed Delivery
                </button>
                <button
                  onClick={() => setShowFail(false)}
                  className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-navy"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleCompleteDelivery} className="space-y-5" noValidate>
              {/* 1-2: proof photos */}
              <div>
                <p className="text-xs font-bold text-navy mb-2">Delivery proof photos (both required)</p>
                <div className="grid grid-cols-2 gap-2.5">
                  <PhotoCapture
                    testId="drop-selfie"
                    title="1. Selfie with parcel"
                    hint="At the doorstep, hold the parcel next to your face."
                    facing="user"
                    idPrefix={`${shipment.id}:delivery:selfie`}
                    stamp={stamp('Delivery')}
                    value={dropSelfieId}
                    onCaptured={(id) => {
                      setDropSelfieId(id);
                      setPodError('');
                    }}
                  />
                  <PhotoCapture
                    testId="drop-parcel"
                    title="2. Parcel photo"
                    hint="Parcel at the door / in the receiver's hands, label visible."
                    facing="environment"
                    idPrefix={`${shipment.id}:delivery:parcel`}
                    stamp={stamp('Delivery')}
                    value={dropParcelId}
                    onCaptured={(id) => {
                      setDropParcelId(id);
                      setPodError('');
                    }}
                  />
                </div>
              </div>

              {shipment.codAmount > 0 && (
                <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-orange-50 border border-orange-200 cursor-pointer">
                  <div className="flex items-center gap-2.5 text-xs">
                    <Banknote className="w-5 h-5 text-brand-orange shrink-0" />
                    <div>
                      <p className="font-bold text-navy">
                        Collect Cash on Delivery: {formatCurrency(shipment.codAmount, settings.currencySymbol)}
                      </p>
                      <p className="text-slate-600">Confirm cash / UPI received before handover</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={codCollected}
                    onChange={(e) => setCodCollected(e.target.checked)}
                    className="w-5 h-5 accent-brand-orange shrink-0"
                  />
                </label>
              )}

              {/* 3: signature */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold text-navy">3. Receiver signature</p>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Received By (Name) *</label>
                  <input
                    value={receiverName}
                    onChange={(e) => setReceiverName(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-navy"
                  />
                </div>
                <SignaturePad onChange={(ok, url) => setSignatureDataUrl(ok ? url : '')} />
              </div>

              {/* 4: OTP last */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-navy">4. Receiver OTP</p>
                <input
                  inputMode="numeric"
                  maxLength={4}
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 4-digit OTP"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-mono text-lg font-bold text-navy tracking-[0.4em] text-center"
                />
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-center justify-between gap-2">
                  <span>
                    <strong>Demo only:</strong> receiver OTP is{' '}
                    <span className="font-mono font-extrabold text-brand-orange">{shipment.deliveryOtp}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setOtpInput(shipment.deliveryOtp)}
                    className="px-2.5 py-1 rounded-lg bg-brand-orange text-white text-[11px] font-bold"
                  >
                    Auto-Fill OTP
                  </button>
                </div>
              </div>

              {podError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700" data-testid="pod-error">
                  {podError}
                </div>
              )}

              <button
                type="submit"
                disabled={completing}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-bold shadow-sm transition"
              >
                <ShieldCheck className="w-4 h-4" />
                {completing ? 'Saving proof…' : 'Verify OTP & Complete Delivery'}
              </button>
            </form>
          )}
        </div>
      )}

      {/* COMPLETED BANNER */}
      {currentStep === 6 && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-2">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
          <h3 className="text-lg font-extrabold text-emerald-900">Delivery Completed &amp; Synced!</h3>
          <p className="text-xs text-emerald-800">
            Proof of delivery, OTP verification, and earnings (+{formatCurrency(180, settings.currencySymbol)}) are live across Customer Tracking and Admin Reports.
          </p>
          <div className="pt-2 text-left">
            <ProofPhotos shipment={shipment} showSelfies compact />
          </div>
          <button onClick={onBack} className="mt-2 px-5 py-2 rounded-xl bg-navy text-white text-xs font-bold">
            Return to Job Queue
          </button>
        </div>
      )}

      {/* LIVE TRACKING CHECKPOINT RECORDER */}
      {canAct && currentStep >= 1 && currentStep < 6 && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card space-y-3">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-navy flex items-center gap-2">
            <Radio className="w-4 h-4 text-brand-orange animate-pulse" />
            Record Live Tracking Update (Visible on Customer Tracker)
          </h3>
          <form onSubmit={handleCustomCheckpoint} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              value={checkpointLoc}
              onChange={(e) => setCheckpointLoc(e.target.value)}
              placeholder="Current Location (e.g. Guindy Bypass)"
              className="sm:col-span-4 px-3 py-2 rounded-xl border border-slate-200 text-xs text-navy"
            />
            <input
              value={checkpointNote}
              onChange={(e) => setCheckpointNote(e.target.value)}
              placeholder="Status note (e.g. Crossed toll plaza, arriving in 15 mins)"
              className="sm:col-span-6 px-3 py-2 rounded-xl border border-slate-200 text-xs text-navy"
            />
            <button
              type="submit"
              className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-navy hover:bg-navy-700 text-white text-xs font-bold transition"
            >
              <Send className="w-3.5 h-3.5" /> Record
            </button>
          </form>
        </div>
      )}

      {/* LIVE RECORDED TRACKING LOG */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-navy mb-4 flex items-center gap-2">
          <Clock className="w-4 h-4 text-brand-orange" />
          Recorded Tracking Timeline ({shipment.history.length} events)
        </h3>
        <div className="space-y-3.5 border-l-2 border-slate-200 pl-4 ml-1.5">
          {[...shipment.history].reverse().map((ev, i) => (
            <div key={ev.id} className="relative">
              <span
                className={`absolute -left-[22px] top-1 w-2.5 h-2.5 rounded-full border-2 border-white ${
                  i === 0 ? 'bg-brand-orange ring-4 ring-brand-orange/20' : 'bg-navy-400'
                }`}
              />
              <div className="flex flex-wrap justify-between gap-1 text-xs">
                <span className="font-bold text-navy">{ev.status}</span>
                <span className="text-[11px] text-slate-400">{formatDateTime(ev.timestamp)}</span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">{ev.note}</p>
              <p className="text-[10px] text-slate-400">{ev.location} • {ev.actor}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
