'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Package,
  MapPin,
  CreditCard,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Truck,
  ShieldCheck,
  Calendar,
  Sparkles,
  PhoneCall,
  Printer,
  AlertTriangle,
} from 'lucide-react';
import { useLogistics } from '@/context/LogisticsContext';
import { PaymentMethod, ServiceType, Shipment } from '@/types/logistics';
import { calculateShippingPrice } from '@/lib/pricing';
import { DownloadPdfButton } from '@/components/documents/DownloadPdfButton';
import { formatCurrency, formatDate } from '@/lib/utils';

interface BookingWizardProps {
  onBooked?: (shipment: Shipment) => void;
  defaultService?: ServiceType;
  onRequestDirectPickup?: () => void;
}

const CITIES = [
  { city: 'Bangalore', state: 'Karnataka', postal: '560038' },
  { city: 'Chennai', state: 'Tamil Nadu', postal: '600032' },
  { city: 'Mumbai', state: 'Maharashtra', postal: '400069' },
  { city: 'New Delhi', state: 'Delhi', postal: '110017' },
  { city: 'Hyderabad', state: 'Telangana', postal: '500081' },
  { city: 'Coimbatore', state: 'Tamil Nadu', postal: '641018' },
  { city: 'Pune', state: 'Maharashtra', postal: '411045' },
];

export function BookingWizard({ onBooked, defaultService = 'Express Delivery', onRequestDirectPickup }: BookingWizardProps) {
  const { currentUser, pricingRules, settings, createShipment } = useLogistics();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [createdShipment, setCreatedShipment] = useState<Shipment | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [weightLimitNotice, setWeightLimitNotice] = useState('');

  const defaultAddr = currentUser?.savedAddresses?.[0];
  const initialSenderCity =
    defaultAddr?.city === 'Bengaluru' ? 'Bangalore' : defaultAddr?.city || 'Bangalore';

  const [sender, setSender] = useState({
    name: defaultAddr?.name || currentUser?.name || 'Aarav Sharma',
    phone: defaultAddr?.phone || currentUser?.phone || '+91 98842 55410',
    email: currentUser?.email || 'customer@demologistics.demo',
    company: currentUser?.companyName || '',
    street: defaultAddr?.street || '18 Indiranagar 100ft Road, Bangalore',
    city: initialSenderCity,
    state: defaultAddr?.state || 'Karnataka',
    postalCode: defaultAddr?.postalCode || '560038',
  });

  const [receiver, setReceiver] = useState({
    name: '',
    phone: '',
    company: '',
    street: '',
    city: 'Bangalore',
    state: 'Karnataka',
    postalCode: '560038',
  });

  const [parcel, setParcel] = useState({
    description: '',
    quantity: 1,
    weightKg: 3.5,
    length: 30,
    width: 24,
    height: 15,
  });

  const [serviceType, setServiceType] = useState<ServiceType>(defaultService);
  const [pickupDate, setPickupDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [pickupWindow, setPickupWindow] = useState('10:00 AM – 01:00 PM');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Card (Demo)');
  const [codAmount, setCodAmount] = useState(1500);

  const activeRule = useMemo(
    () => pricingRules.find((r) => r.serviceType === serviceType) || pricingRules[0],
    [pricingRules, serviceType]
  );

  const maxWeightKg = activeRule?.maxWeightKg ?? 100;

  const handleWeightChange = (rawVal: string) => {
    const num = Number(rawVal);
    if (Number.isNaN(num)) return;
    if (num > maxWeightKg) {
      setParcel((prev) => ({ ...prev, weightKg: maxWeightKg }));
      setWeightLimitNotice(
        `Maximum weight allowed for ${serviceType} is ${maxWeightKg} kg. Kindly call customer service (${settings.supportPhone}) or owner dealership for heavier shipments.`
      );
      return;
    }
    setWeightLimitNotice('');
    setParcel((prev) => ({ ...prev, weightKg: num }));
  };

  const handleServiceSelect = (nextService: ServiceType) => {
    setServiceType(nextService);
    const nextRule = pricingRules.find((r) => r.serviceType === nextService);
    if (nextRule && parcel.weightKg > nextRule.maxWeightKg) {
      setParcel((prev) => ({ ...prev, weightKg: nextRule.maxWeightKg }));
      setWeightLimitNotice(
        `Weight adjusted to ${nextRule.maxWeightKg} kg (maximum for ${nextRule.serviceType}). Kindly call customer service (${settings.supportPhone}) or owner dealership for heavier shipments.`
      );
    } else {
      setWeightLimitNotice('');
    }
  };

  const isInterstate = sender.state.trim().toLowerCase() !== receiver.state.trim().toLowerCase();
  const isCod = paymentMethod === 'Cash on Delivery (COD)';

  const estimate = useMemo(
    () =>
      calculateShippingPrice({
        serviceType,
        weightKg: Math.min(Number(parcel.weightKg) || 1, maxWeightKg),
        lengthCm: Number(parcel.length) || 20,
        widthCm: Number(parcel.width) || 15,
        heightCm: Number(parcel.height) || 10,
        isInterstate,
        isCod,
        rules: pricingRules,
        taxPercent: settings.taxPercent,
      }),
    [serviceType, parcel, maxWeightKg, isInterstate, isCod, pricingRules, settings.taxPercent]
  );

  const fillSampleReceiver = () => {
    setReceiver({
      name: 'Priya Menon',
      phone: '+91 99004 51209',
      company: 'Horizon Retail',
      street: '74 Residency Road, Ashok Nagar, Bangalore',
      city: 'Bangalore',
      state: 'Karnataka',
      postalCode: '560025',
    });
    setParcel((p) => ({
      ...p,
      description: p.description || 'Electronics Accessories & Demo Samples',
    }));
  };

  const validateStep1 = () => {
    if (!sender.name.trim() || !sender.phone.trim() || !sender.street.trim() || !sender.city.trim()) {
      setError('Please complete all required sender details.');
      return false;
    }
    if (!receiver.name.trim() || !receiver.phone.trim() || !receiver.street.trim() || !receiver.city.trim()) {
      setError('Please complete all required receiver details (or click "Fill Sample Details").');
      return false;
    }
    setError('');
    return true;
  };

  const validateStep2 = () => {
    if (!parcel.description.trim() || parcel.weightKg <= 0) {
      setError('Please enter a parcel description and valid weight.');
      return false;
    }
    if (parcel.weightKg > maxWeightKg) {
      const msg = `Maximum weight allowed for ${serviceType} is ${maxWeightKg} kg. Kindly call customer service (${settings.supportPhone}) or owner dealership for heavier shipments.`;
      setWeightLimitNotice(msg);
      setError(msg);
      return false;
    }
    setError('');
    return true;
  };

  const handleConfirmBooking = () => {
    if (parcel.weightKg > maxWeightKg) {
      const msg = `Maximum weight allowed for ${serviceType} is ${maxWeightKg} kg. Kindly call customer service (${settings.supportPhone}) or owner dealership for heavier shipments.`;
      setWeightLimitNotice(msg);
      setError(msg);
      setStep(2);
      return;
    }
    setProcessing(true);
    setTimeout(() => {
      const shp = createShipment({
        sender,
        receiver,
        parcelDescription: parcel.description,
        quantity: Number(parcel.quantity) || 1,
        weightKg: Math.min(Number(parcel.weightKg) || 1, maxWeightKg),
        dimensionsCm: {
          length: Number(parcel.length) || 20,
          width: Number(parcel.width) || 15,
          height: Number(parcel.height) || 10,
        },
        serviceType,
        pickupDate,
        pickupWindow,
        paymentMethod,
        codAmount: isCod ? codAmount : 0,
      });
      setCreatedShipment(shp);
      setProcessing(false);
      setStep(4);
      onBooked?.(shp);
    }, 650);
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-navy placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-orange/30 focus:border-brand-orange transition';

  if (step === 4 && createdShipment) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 sm:p-8 text-center max-w-2xl mx-auto">
        <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <span className="inline-block mt-4 px-3 py-1 rounded-full bg-brand-orange-light text-brand-orange text-xs font-bold">
          Simulated Demo Booking Confirmed
        </span>
        <h2 className="text-2xl font-extrabold text-navy mt-2">Booking Confirmed!</h2>
        <p className="text-sm text-slate-600 mt-1">
          This shipment is now live across the Dispatcher Panel, Delivery Partner App, and Tracking page.
        </p>

        <div className="mt-6 p-5 rounded-2xl bg-navy text-white text-left grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Tracking Number</p>
            <p className="text-xl font-mono font-bold text-brand-orange mt-0.5">{createdShipment.trackingNumber}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Receiver Delivery OTP (Demo)</p>
            <p className="text-xl font-mono font-bold text-white mt-0.5">{createdShipment.deliveryOtp}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Route</p>
            <p className="text-sm font-semibold mt-0.5">
              {createdShipment.sender.city} → {createdShipment.receiver.city}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Amount ({createdShipment.paymentMethod})</p>
            <p className="text-sm font-semibold mt-0.5">
              {formatCurrency(createdShipment.amount, settings.currencySymbol)} • {createdShipment.paymentStatus}
            </p>
          </div>
        </div>

        {/* Next step: pack & label before pickup */}
        <div className="mt-6 p-5 rounded-2xl border-2 border-brand-orange bg-brand-orange-light/60 text-left" data-testid="label-next-step">
          <p className="text-xs font-extrabold uppercase tracking-wider text-brand-orange">Next step — before pickup</p>
          <h3 className="text-base font-extrabold text-navy mt-1">Pack your parcel &amp; paste the shipping label</h3>
          <ol className="mt-3 space-y-1.5 text-xs text-slate-700 list-decimal pl-4">
            <li>Pack the item securely in a sturdy box and seal all edges.</li>
            <li>
              Print the label and stick it flat on the largest side of the box (don&apos;t cover the barcode with tape).
            </li>
            <li>
              Keep the parcel ready on <strong>{formatDate(createdShipment.pickupDate)}</strong> ({createdShipment.pickupWindow}) —
              our partner will scan the label and collect it.
            </li>
          </ol>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <a
              href={`/label?id=${createdShipment.trackingNumber}&print=1`}
              target="_blank"
              rel="opener"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-bold transition"
            >
              <Printer className="w-4 h-4" /> Print Label
            </a>
            <DownloadPdfButton
              kind="label"
              shipment={createdShipment}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-navy text-sm font-semibold hover:border-brand-orange disabled:opacity-60 transition"
            >
              Download Label PDF
            </DownloadPdfButton>
            <a
              href={`/invoice?id=${createdShipment.trackingNumber}`}
              target="_blank"
              rel="opener"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-navy text-sm font-semibold hover:text-brand-orange transition"
            >
              View Invoice
            </a>
          </div>
          <p className="mt-3 text-[11px] text-slate-500">
            No printer? Write <strong className="font-mono text-navy">{createdShipment.trackingNumber}</strong> clearly on the box — our
            partner can scan the label from your phone.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href={`/track?id=${createdShipment.trackingNumber}`}
            className="px-5 py-2.5 rounded-xl bg-navy hover:bg-navy-700 text-white text-sm font-semibold transition"
          >
            Track This Shipment →
          </Link>
          <button
            onClick={() => {
              setCreatedShipment(null);
              setStep(1);
            }}
            className="px-5 py-2.5 rounded-xl border border-slate-200 text-navy hover:bg-slate-50 text-sm font-semibold transition"
          >
            Book Another Parcel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
      {/* Main Form */}
      <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-card p-5 sm:p-6">
        {/* Stepper */}
        <div className="flex items-center justify-between gap-2 pb-5 mb-5 border-b border-slate-100">
          {[
            { num: 1, label: 'Addresses', icon: MapPin },
            { num: 2, label: 'Parcel & Service', icon: Package },
            { num: 3, label: 'Pickup & Payment', icon: CreditCard },
          ].map((s) => (
            <div key={s.num} className="flex items-center gap-2 flex-1">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition ${
                  step >= s.num ? 'bg-brand-orange text-white' : 'bg-slate-100 text-slate-400'
                }`}
              >
                {s.num}
              </div>
              <span
                className={`text-xs sm:text-sm font-semibold truncate ${
                  step >= s.num ? 'text-navy' : 'text-slate-400'
                }`}
              >
                {s.label}
              </span>
            </div>
          ))}
        </div>

        {/* Assisted / Heavy Bulk Owner Pickup Shortcut */}
        <div className="mb-5 p-3.5 rounded-xl bg-brand-orange-light/50 border border-brand-orange/30 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-navy">
            <PhoneCall className="w-4 h-4 text-brand-orange shrink-0" />
            <span>
              <strong>Heavy bulk order or unsure how to book?</strong> Contact the owner directly for assisted on-site pickup.
            </span>
          </div>
          {onRequestDirectPickup ? (
            <button
              type="button"
              onClick={onRequestDirectPickup}
              className="px-3 py-1.5 rounded-lg bg-navy hover:bg-navy-700 text-white text-xs font-bold transition whitespace-nowrap"
            >
              Direct Owner Pickup →
            </button>
          ) : (
            <Link
              href="/customer?tab=direct-pickup"
              className="px-3 py-1.5 rounded-lg bg-navy hover:bg-navy-700 text-white text-xs font-bold transition whitespace-nowrap"
            >
              Direct Owner Pickup →
            </Link>
          )}
        </div>

        {error && (
          <div className="mb-5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-navy">Sender &amp; Receiver Details</h3>
              <button
                type="button"
                onClick={fillSampleReceiver}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-orange-light text-brand-orange text-xs font-semibold hover:bg-orange-100 transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Fill Sample Receiver
              </button>
            </div>

            {currentUser?.savedAddresses && currentUser.savedAddresses.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-500">Use saved sender address:</span>
                {currentUser.savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() =>
                      setSender((prev) => ({
                        ...prev,
                        name: addr.name,
                        phone: addr.phone,
                        street: addr.street,
                        city: addr.city === 'Bengaluru' ? 'Bangalore' : addr.city,
                        state: addr.state,
                        postalCode: addr.postalCode,
                      }))
                    }
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-navy transition"
                  >
                    {addr.label}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-brand-surface border border-slate-200/70">
              <div className="sm:col-span-2 text-xs font-bold uppercase tracking-wider text-brand-orange">
                Pickup / Sender Address
              </div>
              <input className={inputClass} placeholder="Sender Full Name *" value={sender.name} onChange={(e) => setSender({ ...sender, name: e.target.value })} />
              <input className={inputClass} placeholder="Sender Phone *" value={sender.phone} onChange={(e) => setSender({ ...sender, phone: e.target.value })} />
              <input className={`${inputClass} sm:col-span-2`} placeholder="Street Address / Landmark (e.g. Indiranagar, Bangalore) *" value={sender.street} onChange={(e) => setSender({ ...sender, street: e.target.value })} />
              <select
                className={inputClass}
                value={sender.city}
                onChange={(e) => {
                  const found = CITIES.find((c) => c.city === e.target.value);
                  setSender({ ...sender, city: e.target.value, state: found?.state || sender.state, postalCode: found?.postal || sender.postalCode });
                }}
              >
                {CITIES.map((c) => (
                  <option key={c.city} value={c.city}>{c.city}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input className={inputClass} placeholder="State (e.g. Karnataka)" value={sender.state} onChange={(e) => setSender({ ...sender, state: e.target.value })} />
                <input className={inputClass} placeholder="PIN Code (e.g. 560038)" value={sender.postalCode} onChange={(e) => setSender({ ...sender, postalCode: e.target.value })} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-brand-surface border border-slate-200/70">
              <div className="sm:col-span-2 text-xs font-bold uppercase tracking-wider text-emerald-600">
                Delivery / Receiver Address
              </div>
              <input className={inputClass} placeholder="Receiver Full Name *" value={receiver.name} onChange={(e) => setReceiver({ ...receiver, name: e.target.value })} />
              <input className={inputClass} placeholder="Receiver Phone *" value={receiver.phone} onChange={(e) => setReceiver({ ...receiver, phone: e.target.value })} />
              <input className={`${inputClass} sm:col-span-2`} placeholder="Delivery Street Address (e.g. Koramangala, Bangalore) *" value={receiver.street} onChange={(e) => setReceiver({ ...receiver, street: e.target.value })} />
              <select
                className={inputClass}
                value={receiver.city}
                onChange={(e) => {
                  const found = CITIES.find((c) => c.city === e.target.value);
                  setReceiver({ ...receiver, city: e.target.value, state: found?.state || receiver.state, postalCode: found?.postal || receiver.postalCode });
                }}
              >
                {CITIES.map((c) => (
                  <option key={c.city} value={c.city}>{c.city}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input className={inputClass} placeholder="State (e.g. Karnataka)" value={receiver.state} onChange={(e) => setReceiver({ ...receiver, state: e.target.value })} />
                <input className={inputClass} placeholder="PIN Code (e.g. 560038)" value={receiver.postalCode} onChange={(e) => setReceiver({ ...receiver, postalCode: e.target.value })} />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => validateStep1() && setStep(2)}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-semibold transition"
              >
                Continue to Parcel Details
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <h3 className="text-base font-bold text-navy">Parcel Specifications &amp; Delivery Service</h3>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-2">Select Delivery Service Plan</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {pricingRules.filter((r) => r.active).map((rule) => {
                  const selected = serviceType === rule.serviceType;
                  return (
                    <button
                      key={rule.id}
                      type="button"
                      onClick={() => handleServiceSelect(rule.serviceType)}
                      className={`text-left p-4 rounded-xl border-2 transition ${
                        selected
                          ? 'border-brand-orange bg-brand-orange-light/40'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-navy">{rule.serviceType}</span>
                        <span className="text-xs font-bold text-brand-orange">
                          From {formatCurrency(rule.baseRate, settings.currencySymbol)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-1">
                        <p className="text-xs text-slate-500">{rule.estimatedDays}</p>
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-navy-50 text-navy">
                          Max {rule.maxWeightKg} kg
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Parcel Contents / Description *</label>
                <input
                  className={inputClass}
                  placeholder="e.g., Electronics Accessories, Documents, Apparel Boxes"
                  value={parcel.description}
                  onChange={(e) => setParcel({ ...parcel, description: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Actual Weight (kg) * <span className="text-brand-orange font-bold">(Limit: {maxWeightKg} kg)</span>
                </label>
                <input
                  type="number"
                  min={0.5}
                  max={maxWeightKg}
                  step={0.5}
                  className={inputClass}
                  value={parcel.weightKg}
                  onChange={(e) => handleWeightChange(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Quantity (Boxes / Units)</label>
                <input
                  type="number"
                  min={1}
                  className={inputClass}
                  value={parcel.quantity}
                  onChange={(e) => setParcel({ ...parcel, quantity: Number(e.target.value) })}
                />
              </div>

              {weightLimitNotice && (
                <div className="sm:col-span-2 p-3.5 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-2.5 text-xs text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold">Plan Weight Limit Reached ({maxWeightKg} kg max)</p>
                    <p>{weightLimitNotice}</p>
                    {onRequestDirectPickup ? (
                      <button
                        type="button"
                        onClick={onRequestDirectPickup}
                        className="inline-flex items-center gap-1 font-bold text-brand-orange hover:underline mt-0.5"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        Contact Owner Dealership / Direct Bulk Pickup →
                      </button>
                    ) : (
                      <Link
                        href="/customer?tab=direct-pickup"
                        className="inline-flex items-center gap-1 font-bold text-brand-orange hover:underline mt-0.5"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        Contact Owner Dealership / Direct Bulk Pickup →
                      </Link>
                    )}
                  </div>
                </div>
              )}

              <div className="sm:col-span-2 grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Length (cm)</label>
                  <input type="number" min={5} className={inputClass} value={parcel.length} onChange={(e) => setParcel({ ...parcel, length: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Width (cm)</label>
                  <input type="number" min={5} className={inputClass} value={parcel.width} onChange={(e) => setParcel({ ...parcel, width: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Height (cm)</label>
                  <input type="number" min={2} className={inputClass} value={parcel.height} onChange={(e) => setParcel({ ...parcel, height: Number(e.target.value) })} />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy text-sm font-semibold transition"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              <button
                type="button"
                onClick={() => validateStep2() && setStep(3)}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-semibold transition"
              >
                Continue to Payment
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <h3 className="text-base font-bold text-navy">Schedule Pickup &amp; Simulated Payment</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-brand-orange" /> Pickup Date
                </label>
                <input type="date" className={inputClass} value={pickupDate} onChange={(e) => setPickupDate(e.target.value)} />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Preferred Time Window</label>
                <select className={inputClass} value={pickupWindow} onChange={(e) => setPickupWindow(e.target.value)}>
                  <option>09:00 AM – 12:00 PM</option>
                  <option>10:00 AM – 01:00 PM</option>
                  <option>02:00 PM – 05:00 PM</option>
                  <option>05:00 PM – 08:00 PM</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-2">Select Payment Method (Demo Only)</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(['Card (Demo)', 'UPI (Demo)', 'Net Banking (Demo)', 'Cash on Delivery (COD)'] as PaymentMethod[]).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`p-3.5 rounded-xl border-2 text-left text-sm font-semibold transition ${
                      paymentMethod === method
                        ? 'border-brand-orange bg-brand-orange-light/40 text-navy'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
            </div>

            {isCod && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                <label className="block text-xs font-bold text-amber-900 mb-1">
                  Cash on Delivery Amount to Collect from Receiver ({settings.currencySymbol})
                </label>
                <input
                  type="number"
                  min={100}
                  className={inputClass}
                  value={codAmount}
                  onChange={(e) => setCodAmount(Number(e.target.value))}
                />
              </div>
            )}

            <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 flex items-start gap-2.5 text-xs text-blue-800">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-blue-600" />
              <span>
                <strong>Demo Payment Notice:</strong> No real payment or card charge occurs. Clicking confirm simulates payment and immediately creates a live shipment record in local storage.
              </span>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy text-sm font-semibold transition"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={handleConfirmBooking}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-orange hover:bg-brand-orange-hover disabled:opacity-60 text-white text-sm font-bold shadow-sm transition"
              >
                {processing ? 'Processing Demo Payment...' : `Pay ${formatCurrency(estimate.total, settings.currencySymbol)} & Confirm Booking`}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Live Price Estimate Summary */}
      <div className="bg-navy text-white rounded-2xl p-5 sm:p-6 shadow-card sticky top-24">
        <div className="flex items-center gap-2 text-brand-orange text-xs font-bold uppercase tracking-wider">
          <Truck className="w-4 h-4" />
          Live Shipping Estimate
        </div>
        <h4 className="text-lg font-bold mt-1">{serviceType}</h4>
        <p className="text-xs text-slate-300 mt-0.5">
          {sender.city || 'Bangalore'} → {receiver.city || 'Bangalore'} • {estimate.estimatedDays} • Max {maxWeightKg} kg
        </p>

        <div className="mt-4 space-y-2.5 text-sm border-t border-white/10 pt-4">
          <div className="flex justify-between text-slate-300">
            <span>Base Rate</span>
            <span>{formatCurrency(estimate.baseRate, settings.currencySymbol)}</span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span>Weight Charge ({estimate.chargeableWeightKg} kg)</span>
            <span>{formatCurrency(estimate.weightCharge, settings.currencySymbol)}</span>
          </div>
          {estimate.zoneSurcharge > 0 && (
            <div className="flex justify-between text-slate-300">
              <span>Interstate Zone Fee</span>
              <span>{formatCurrency(estimate.zoneSurcharge, settings.currencySymbol)}</span>
            </div>
          )}
          {estimate.codFee > 0 && (
            <div className="flex justify-between text-slate-300">
              <span>COD Handling Fee</span>
              <span>{formatCurrency(estimate.codFee, settings.currencySymbol)}</span>
            </div>
          )}
          <div className="flex justify-between text-slate-300">
            <span>GST ({settings.taxPercent}%)</span>
            <span>{formatCurrency(estimate.tax, settings.currencySymbol)}</span>
          </div>
          <div className="flex justify-between items-center pt-3 border-t border-white/15 text-base font-extrabold">
            <span>Estimated Total</span>
            <span className="text-brand-orange text-xl">
              {formatCurrency(estimate.total, settings.currencySymbol)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
