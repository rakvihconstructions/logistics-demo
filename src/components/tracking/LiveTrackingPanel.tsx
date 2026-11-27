'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Radio, Navigation, Crosshair, Maximize2, Satellite, Route, Clock, Package, MapPin } from 'lucide-react';
import { useLogistics } from '@/context/LogisticsContext';
import { computeFleet, formatEta, FleetVehicle, LegRequest, MOVING_PHASES, PHASE_LABEL } from '@/lib/fleetSim';
import { getCachedRoute, getRoute } from '@/lib/routing';

const LiveFleetMap = dynamic(() => import('./LiveFleetMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full rounded-2xl bg-slate-100 flex items-center justify-center text-sm text-slate-500">
      Loading live map...
    </div>
  ),
});

const PHASE_DOT: Record<FleetVehicle['phase'], string> = {
  'to-drop': 'bg-[#F28C28]',
  'to-pickup': 'bg-amber-600',
  'at-pickup': 'bg-blue-600',
  loaded: 'bg-blue-600',
  'at-drop': 'bg-violet-600',
  idle: 'bg-emerald-600',
  assigned: 'bg-slate-600',
  'off-shift': 'bg-slate-400',
};

type Filter = 'active' | 'all';

export function LiveTrackingPanel() {
  const { drivers, shipments, demoEpoch } = useLogistics();
  const [now, setNow] = useState(() => Date.now());
  const [routesVersion, setRoutesVersion] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [follow, setFollow] = useState(false);
  const [filter, setFilter] = useState<Filter>('active');
  const [fitSignal, setFitSignal] = useState(0);
  const requested = useRef(new Set<string>());

  // 1-second live clock
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const requestRoute = useCallback((leg: LegRequest) => {
    const key = `${leg.from.join(',')}|${leg.to.join(',')}`;
    if (requested.current.has(key)) return;
    requested.current.add(key);
    getRoute(leg.from, leg.to).then(() => setRoutesVersion((v) => v + 1));
  }, []);

  const vehicles = useMemo(
    () => computeFleet(drivers, shipments, now, demoEpoch ?? now, getCachedRoute, requestRoute),
    // routesVersion re-runs the calculation when a road route arrives
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [drivers, shipments, now, demoEpoch, routesVersion, requestRoute]
  );

  const onTrip = vehicles.filter((v) => !!v.shipment);
  const moving = vehicles.filter((v) => MOVING_PHASES.includes(v.phase));
  const gpsLive = vehicles.filter((v) => v.source === 'gps');
  const idle = vehicles.filter((v) => !v.shipment && v.phase === 'idle');
  const listed = filter === 'active' ? onTrip : vehicles;
  const selected = vehicles.find((v) => v.driver.id === selectedId) || null;

  return (
    <div className="space-y-4" data-testid="live-tracking-panel">
      {/* Header + KPIs */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
            <Radio className="w-3.5 h-3.5 animate-pulse" /> Live · updates every second
          </span>
          <h2 className="mt-1.5 text-xl font-extrabold text-navy">Live Fleet Tracking</h2>
          <p className="text-xs text-slate-500">
            Real road routes on OpenStreetMap. Vehicles move with each job&apos;s real status; a driver sharing GPS from the Partner
            App shows their actual position.
          </p>
        </div>
        <div className="grid grid-cols-4 gap-2 text-center">
          {[
            { label: 'Moving', value: moving.length, cls: 'text-brand-orange' },
            { label: 'On a job', value: onTrip.length, cls: 'text-navy' },
            { label: 'Live GPS', value: gpsLive.length, cls: 'text-emerald-600' },
            { label: 'Idle', value: idle.length, cls: 'text-slate-600' },
          ].map((k) => (
            <div key={k.label} className="bg-white rounded-xl border border-slate-200 px-3 py-2 min-w-[74px]">
              <p className={`text-lg font-extrabold ${k.cls}`} data-kpi={k.label}>
                {k.value}
              </p>
              <p className="text-[10px] font-semibold text-slate-500">{k.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Vehicle list */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-card flex flex-col h-[420px] lg:h-[640px]">
          <div className="p-3 border-b border-slate-100 flex items-center gap-1.5">
            {(['active', 'all'] as Filter[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition ${
                  filter === f ? 'bg-navy text-white' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {f === 'active' ? `On a job (${onTrip.length})` : `All partners (${vehicles.length})`}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto p-2.5 space-y-2 scrollbar-thin">
            {listed.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-10">No partner is on a job right now.</p>
            )}
            {listed.map((v) => (
              <VehicleCard
                key={v.driver.id}
                v={v}
                selected={v.driver.id === selectedId}
                onClick={() => setSelectedId(v.driver.id === selectedId ? null : v.driver.id)}
              />
            ))}
          </div>
        </div>

        {/* Map */}
        <div className="lg:col-span-8 relative h-[460px] lg:h-[640px] bg-white rounded-2xl border border-slate-200 shadow-card p-1.5">
          <LiveFleetMap
            vehicles={vehicles}
            selectedId={selectedId}
            follow={follow}
            fitSignal={fitSignal}
            onSelect={(id) => setSelectedId(id)}
          />
          {/* Map controls */}
          <div className="absolute top-4 right-4 z-[500] flex flex-col gap-2">
            <button
              onClick={() => setFitSignal((n) => n + 1)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white shadow-lg border border-slate-200 text-xs font-bold text-navy hover:border-brand-orange"
            >
              <Maximize2 className="w-3.5 h-3.5" /> Fit all
            </button>
            {selected && (
              <button
                onClick={() => setFollow((f) => !f)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl shadow-lg border text-xs font-bold ${
                  follow ? 'bg-brand-orange text-white border-brand-orange' : 'bg-white text-navy border-slate-200 hover:border-brand-orange'
                }`}
              >
                <Crosshair className="w-3.5 h-3.5" /> {follow ? 'Following' : 'Follow'}
              </button>
            )}
          </div>
          {/* Legend */}
          <div className="absolute bottom-4 left-4 z-[500] bg-white/95 rounded-xl shadow-lg border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-600 grid grid-cols-2 gap-x-3 gap-y-1">
            {(['to-drop', 'to-pickup', 'loaded', 'at-drop', 'idle', 'off-shift'] as const).map((p) => (
              <span key={p} className="inline-flex items-center gap-1.5">
                <span className={`w-2.5 h-2.5 rounded-full ${PHASE_DOT[p]}`} /> {PHASE_LABEL[p]}
              </span>
            ))}
            <span className="inline-flex items-center gap-1.5 col-span-2">
              <span className="w-2.5 h-2.5 rounded-full ring-2 ring-emerald-500" /> Pulsing ring = live GPS from phone
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function VehicleCard({ v, selected, onClick }: { v: FleetVehicle; selected: boolean; onClick: () => void }) {
  const s = v.shipment;
  const pct = v.leg ? Math.round(v.leg.progress * 100) : null;
  const gpsAgeSec = v.gps ? Math.round(v.gps.ageMs / 1000) : null;
  return (
    <button
      onClick={onClick}
      data-vehicle={v.driver.id}
      data-phase={v.phase}
      className={`w-full text-left p-3 rounded-xl border transition ${
        selected ? 'border-brand-orange bg-brand-orange-light/50' : 'border-slate-200 hover:border-brand-orange/60'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-bold text-navy truncate">{v.driver.name}</p>
          <p className="text-[11px] text-slate-500 truncate">
            {v.driver.vehicleType} · {v.driver.vehicleNumber}
          </p>
        </div>
        {v.source === 'gps' ? (
          <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
            <Satellite className="w-3 h-3" /> GPS {gpsAgeSec}s ago
          </span>
        ) : (
          v.leg && (
            <span className="shrink-0 px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold">Simulated</span>
          )
        )}
      </div>

      <div className="mt-2 flex items-center gap-1.5 text-[11px] font-bold text-navy">
        <span className={`w-2 h-2 rounded-full ${PHASE_DOT[v.phase]}`} />
        <span data-phase-label>{PHASE_LABEL[v.phase]}</span>
      </div>

      {s && (
        <div className="mt-1.5 text-[11px] text-slate-600 space-y-0.5">
          <p className="flex items-center gap-1">
            <Package className="w-3 h-3 text-brand-orange" />
            <span className="font-mono font-bold text-navy">{s.trackingNumber}</span>
            {v.queued.length > 0 && <span className="text-slate-400">+{v.queued.length} queued</span>}
          </p>
          <p className="flex items-center gap-1">
            <MapPin className="w-3 h-3 text-slate-400" />
            {s.sender.city} → {s.receiver.city}
          </p>
        </div>
      )}

      {v.leg && (
        <div className="mt-2">
          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-brand-orange rounded-full transition-all duration-700" style={{ width: `${pct}%` }} />
          </div>
          <div className="mt-1 flex items-center justify-between text-[10px] font-semibold text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Route className="w-3 h-3" />
              <span data-remaining-km>{v.leg.remainingKm.toFixed(1)}</span> km left
              {v.leg.routeSource === 'straight' && <span className="text-amber-600">(approx.)</span>}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" /> ETA {formatEta(v.leg.etaMs)}
            </span>
          </div>
        </div>
      )}

      {!s && (
        <p className="mt-1 text-[11px] text-slate-500 inline-flex items-center gap-1">
          <Navigation className="w-3 h-3" /> {v.driver.currentLocation}
        </p>
      )}
    </button>
  );
}
