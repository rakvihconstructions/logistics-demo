'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Calculator, ArrowRight, CheckCircle2, AlertTriangle, PhoneCall } from 'lucide-react';
import { PublicNavbar } from '@/components/PublicNavbar';
import { PublicFooter } from '@/components/PublicFooter';
import { useLogistics } from '@/context/LogisticsContext';
import { ServiceType } from '@/types/logistics';
import { calculateShippingPrice } from '@/lib/pricing';
import { formatCurrency } from '@/lib/utils';

export default function PricingPage() {
  const { pricingRules, settings } = useLogistics();
  const [serviceType, setServiceType] = useState<ServiceType>('Express Delivery');
  const [weightKg, setWeightKg] = useState(5);
  const [weightLimitNotice, setWeightLimitNotice] = useState('');
  const [isInterstate, setIsInterstate] = useState(true);
  const [isCod, setIsCod] = useState(false);

  const activeRule = useMemo(
    () => pricingRules.find((r) => r.serviceType === serviceType) || pricingRules[0],
    [pricingRules, serviceType]
  );

  const handleServiceChange = (nextService: ServiceType) => {
    setServiceType(nextService);
    const nextRule = pricingRules.find((r) => r.serviceType === nextService);
    if (nextRule && weightKg > nextRule.maxWeightKg) {
      setWeightKg(nextRule.maxWeightKg);
      setWeightLimitNotice(
        `Maximum weight for ${nextRule.serviceType} is ${nextRule.maxWeightKg} kg. Kindly call customer service (${settings.supportPhone}) or owner dealership for heavier shipments.`
      );
    } else {
      setWeightLimitNotice('');
    }
  };

  const handleWeightChange = (rawValue: string) => {
    const val = Number(rawValue);
    if (Number.isNaN(val) || val <= 0) {
      setWeightKg(0.5);
      setWeightLimitNotice('');
      return;
    }
    if (activeRule && val > activeRule.maxWeightKg) {
      setWeightKg(activeRule.maxWeightKg);
      setWeightLimitNotice(
        `Maximum weight for ${activeRule.serviceType} is ${activeRule.maxWeightKg} kg. Kindly call customer service (${settings.supportPhone}) or owner dealership for heavier shipments.`
      );
      return;
    }
    setWeightKg(val);
    setWeightLimitNotice('');
  };

  const estimate = useMemo(
    () =>
      calculateShippingPrice({
        serviceType,
        weightKg: activeRule ? Math.min(weightKg, activeRule.maxWeightKg) : weightKg,
        isInterstate,
        isCod,
        rules: pricingRules,
        taxPercent: settings.taxPercent,
      }),
    [serviceType, weightKg, activeRule, isInterstate, isCod, pricingRules, settings.taxPercent]
  );

  return (
    <div className="min-h-screen flex flex-col bg-brand-bg">
      <PublicNavbar />

      <section className="bg-navy-900 text-white py-8 sm:py-10 dotted-map-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="inline-block px-3.5 py-1 rounded-full bg-brand-orange text-white text-xs font-bold">
            Transparent Shipping Rates
          </span>
          <h1 className="mt-2.5 text-3xl sm:text-4xl font-extrabold">
            Simple, Predictable <span className="text-brand-orange">Pricing</span>
          </h1>
          <p className="mt-2 text-slate-300 max-w-2xl text-sm sm:text-base">
            Estimate your shipment cost instantly from Bangalore and 100+ cities. All rates reflect live Demo Logistics company pricing rules.
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-8 space-y-7">
        {/* Interactive Calculator */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-2 text-navy font-extrabold text-xl">
              <Calculator className="w-5 h-5 text-brand-orange" />
              Instant Shipping Rate Calculator
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Service Type</label>
                <select
                  value={serviceType}
                  onChange={(e) => handleServiceChange(e.target.value as ServiceType)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-navy focus:outline-none focus:border-brand-orange"
                >
                  {pricingRules.map((r) => (
                    <option key={r.id} value={r.serviceType}>
                      {r.serviceType} (Max {r.maxWeightKg} kg)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Parcel Weight (kg) {activeRule ? `— Max ${activeRule.maxWeightKg} kg` : ''}
                </label>
                <input
                  type="number"
                  min={0.5}
                  max={activeRule?.maxWeightKg}
                  step={0.5}
                  value={weightKg}
                  onChange={(e) => handleWeightChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-navy focus:outline-none focus:border-brand-orange"
                />
              </div>
            </div>

            {weightLimitNotice && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-2.5 text-xs text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-bold">Weight Limit Exceeded</p>
                  <p>{weightLimitNotice}</p>
                  <Link
                    href="/customer?tab=direct-pickup"
                    className="inline-flex items-center gap-1 font-bold text-brand-orange hover:underline mt-0.5"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    Request Direct Owner / Dealership Pickup →
                  </Link>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-5 pt-1">
              <label className="inline-flex items-center gap-2 text-sm text-navy font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={isInterstate}
                  onChange={(e) => setIsInterstate(e.target.checked)}
                  className="rounded accent-brand-orange w-4 h-4"
                />
                Interstate / Long-Distance Zone (+25% base)
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-navy font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={isCod}
                  onChange={(e) => setIsCod(e.target.checked)}
                  className="rounded accent-brand-orange w-4 h-4"
                />
                Cash on Delivery (COD)
              </label>
            </div>
          </div>

          <div className="lg:col-span-5 bg-navy text-white rounded-2xl p-5 sm:p-6 space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-orange">Estimated Charge</p>
            <div className="text-4xl font-extrabold">
              {formatCurrency(estimate.total, settings.currencySymbol)}
            </div>
            <p className="text-xs text-slate-300">
              {serviceType} • Est. {estimate.estimatedDays} • Includes {settings.taxPercent}% GST
            </p>
            <div className="pt-3 border-t border-white/10 text-xs space-y-1.5 text-slate-300">
              <div className="flex justify-between"><span>Base Rate</span><span>{formatCurrency(estimate.baseRate, settings.currencySymbol)}</span></div>
              <div className="flex justify-between"><span>Weight ({estimate.chargeableWeightKg} kg)</span><span>{formatCurrency(estimate.weightCharge, settings.currencySymbol)}</span></div>
              {estimate.zoneSurcharge > 0 && <div className="flex justify-between"><span>Zone Surcharge</span><span>{formatCurrency(estimate.zoneSurcharge, settings.currencySymbol)}</span></div>}
              {estimate.codFee > 0 && <div className="flex justify-between"><span>COD Handling</span><span>{formatCurrency(estimate.codFee, settings.currencySymbol)}</span></div>}
              <div className="flex justify-between"><span>GST ({settings.taxPercent}%)</span><span>{formatCurrency(estimate.tax, settings.currencySymbol)}</span></div>
            </div>
            <Link
              href={`/book?service=${encodeURIComponent(serviceType)}`}
              className="mt-3 w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-bold transition"
            >
              Book This Rate <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Rate Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {pricingRules.map((rule) => (
            <div key={rule.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-bold text-navy">{rule.serviceType}</h3>
                <p className="text-xs text-brand-orange font-semibold mt-0.5">{rule.estimatedDays}</p>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-3xl font-extrabold text-navy">
                    {formatCurrency(rule.baseRate, settings.currencySymbol)}
                  </span>
                  <span className="text-xs text-slate-500">base</span>
                </div>
                <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">{rule.description}</p>
                <ul className="mt-3.5 space-y-1.5 text-xs text-slate-700">
                  <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> {formatCurrency(rule.perKgRate, settings.currencySymbol)} per kg</li>
                  <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> COD fee: {formatCurrency(rule.codFee, settings.currencySymbol)}</li>
                  <li className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Max weight: {rule.maxWeightKg} kg</li>
                </ul>
              </div>
              <Link
                href={`/book?service=${encodeURIComponent(rule.serviceType)}`}
                className="mt-5 w-full text-center px-4 py-2.5 rounded-xl bg-navy hover:bg-navy-700 text-white text-xs font-semibold transition"
              >
                Select Plan
              </Link>
            </div>
          ))}
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
