import { DeliveryPartner, DriverLiveLocation, Shipment } from '@/types/logistics';
import {
  LatLng,
  Polyline,
  buildPolyline,
  driverBasePoint,
  geocodeAddress,
  hashString,
  haversineKm,
  pointAlong,
  straightLine,
  bearingDeg,
} from './geo';

export type FleetPhase =
  | 'off-shift'
  | 'idle'
  | 'assigned'
  | 'to-pickup'
  | 'at-pickup'
  | 'loaded'
  | 'to-drop'
  | 'at-drop';

export const PHASE_LABEL: Record<FleetPhase, string> = {
  'off-shift': 'Off shift',
  idle: 'Idle / available',
  assigned: 'Assigned – awaiting accept',
  'to-pickup': 'Heading to pickup',
  'at-pickup': 'At pickup location',
  loaded: 'Parcel loaded',
  'to-drop': 'Out for delivery',
  'at-drop': 'At receiver – awaiting OTP',
};

export const MOVING_PHASES: FleetPhase[] = ['to-pickup', 'to-drop'];

/** GPS fixes older than this fall back to the simulated route */
export const GPS_STALE_MS = 60_000;

export interface LegRequest {
  from: LatLng;
  to: LatLng;
}

export interface FleetVehicle {
  driver: DeliveryPartner;
  shipment?: Shipment;
  queued: Shipment[];
  phase: FleetPhase;
  position: LatLng;
  heading: number;
  pickupPoint?: LatLng;
  dropPoint?: LatLng;
  /** active driving leg */
  leg?: {
    line: Polyline;
    routeSource: 'road' | 'straight';
    progress: number;
    remainingKm: number;
    etaMs: number;
    splitIndex: number;
  };
  source: 'gps' | 'sim';
  gps?: DriverLiveLocation & { ageMs: number };
}

type RouteLookup = (from: LatLng, to: LatLng) => { points: LatLng[]; source: 'road' | 'straight' } | undefined;

/** Demo-time duration of a drive: ~20 s per km, between 2.5 and 20 minutes. */
export function legDurationMs(km: number) {
  return Math.min(20 * 60_000, Math.max(150_000, km * 20_000));
}

function activePriority(s: Shipment): number {
  if (s.status === 'Out for Delivery') return 5;
  if (s.status === 'Pickup Scheduled' && s.driverAccepted && !s.driverArrivedPickup) return 4;
  if (s.status === 'Pickup Scheduled' && s.driverArrivedPickup) return 3;
  if (s.status === 'Picked Up') return 2;
  if (s.status === 'Pickup Scheduled') return 1;
  return 0;
}

function isDriverOf(s: Shipment, driverId: string): boolean {
  if (s.status === 'Pickup Scheduled') return s.assignedPickupDriverId === driverId;
  return (s.assignedDeliveryDriverId || s.assignedPickupDriverId) === driverId;
}

function ts(iso?: string) {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(t) ? t : undefined;
}

/** Where the driver was before starting a leg: last drop point, else their base. */
function lastKnownPoint(driver: DeliveryPartner, shipments: Shipment[], beforeMs: number): LatLng {
  let best: { t: number; p: LatLng } | undefined;
  for (const s of shipments) {
    if (!['Delivered', 'Delivery Failed'].includes(s.status)) continue;
    const by = s.proofOfDelivery?.driverId || s.assignedDeliveryDriverId || s.assignedPickupDriverId;
    if (by !== driver.id) continue;
    const t = ts(s.proofOfDelivery?.deliveredAt) ?? ts(s.updatedAt);
    if (t === undefined || t > beforeMs) continue;
    if (!best || t > best.t) best = { t, p: geocodeAddress(s.receiver) };
  }
  return best?.p ?? driverBasePoint(driver.id, driver.city);
}

/** Leg start time; seed data without one is staggered from the demo start so the map is alive. */
function legStart(iso: string | undefined, seedKey: string, durationMs: number, demoEpoch: number) {
  const t = ts(iso);
  if (t !== undefined) return t;
  const head = ((hashString(seedKey) % 55) / 100) * durationMs; // 0–55% into the trip at demo start
  return demoEpoch - head;
}

export function computeFleet(
  drivers: DeliveryPartner[],
  shipments: Shipment[],
  now: number,
  demoEpoch: number,
  lookupRoute: RouteLookup,
  requestRoute: (leg: LegRequest) => void
): FleetVehicle[] {
  return drivers.map((driver) => {
    const mine = shipments.filter((s) => isDriverOf(s, driver.id) && activePriority(s) > 0);
    mine.sort((a, b) => activePriority(b) - activePriority(a) || (ts(b.updatedAt) ?? 0) - (ts(a.updatedAt) ?? 0));
    const shipment = mine[0];
    const queued = mine.slice(1);

    const gpsAge = driver.liveLocation ? now - (ts(driver.liveLocation.updatedAt) ?? 0) : Infinity;
    const gpsFresh = !!driver.liveLocation && gpsAge < GPS_STALE_MS;
    const gps = gpsFresh ? { ...driver.liveLocation!, ageMs: gpsAge } : undefined;

    const resting = lastKnownPoint(driver, shipments, now);
    let phase: FleetPhase = driver.availability === 'Off Shift' ? 'off-shift' : 'idle';
    let position: LatLng = resting;
    let heading = 0;
    let pickupPoint: LatLng | undefined;
    let dropPoint: LatLng | undefined;
    let leg: FleetVehicle['leg'];

    const drive = (from: LatLng, to: LatLng, startIso: string | undefined, seedKey: string) => {
      const cached = lookupRoute(from, to);
      if (!cached) requestRoute({ from, to });
      const pts = cached?.points ?? straightLine(from, to);
      const line = buildPolyline(pts);
      const km = Math.max(line.totalKm, haversineKm(from, to));
      const duration = legDurationMs(km);
      const start = legStart(startIso, seedKey, duration, demoEpoch);
      const progress = Math.min(1, Math.max(0, (now - start) / duration));
      const at = pointAlong(line, progress);
      return {
        line,
        routeSource: cached?.source ?? ('straight' as const),
        progress,
        remainingKm: line.totalKm * (1 - progress),
        etaMs: Math.max(0, start + duration - now),
        splitIndex: at.index,
        point: at.point,
        heading: at.heading,
      };
    };

    if (shipment) {
      pickupPoint = geocodeAddress(shipment.sender);
      dropPoint = geocodeAddress(shipment.receiver);
      const st = shipment.status;

      if (st === 'Out for Delivery') {
        const d = drive(pickupPoint, dropPoint, shipment.deliveryLegStartedAt, `drop|${shipment.id}`);
        position = d.point;
        heading = d.heading;
        phase = d.progress >= 1 ? 'at-drop' : 'to-drop';
        leg = d;
      } else if (st === 'Pickup Scheduled' && shipment.driverArrivedPickup) {
        phase = 'at-pickup';
        position = pickupPoint;
      } else if (st === 'Pickup Scheduled' && shipment.driverAccepted) {
        const startMs = ts(shipment.pickupLegStartedAt) ?? now;
        const origin = lastKnownPoint(driver, shipments, startMs);
        const d = drive(origin, pickupPoint, shipment.pickupLegStartedAt, `pick|${shipment.id}`);
        position = d.point;
        heading = d.heading;
        phase = d.progress >= 1 ? 'at-pickup' : 'to-pickup';
        leg = d;
      } else if (st === 'Picked Up') {
        phase = 'loaded';
        position = pickupPoint;
      } else {
        phase = driver.availability === 'Off Shift' ? 'off-shift' : 'assigned';
      }
    }

    // Real GPS from the driver app overrides the simulation while it is fresh
    if (gps) {
      const target = phase === 'to-pickup' || phase === 'assigned' ? pickupPoint : phase === 'to-drop' ? dropPoint : undefined;
      const gpsPoint: LatLng = [gps.lat, gps.lng];
      heading = gps.heading ?? (target ? bearingDeg(gpsPoint, target) : heading);
      position = gpsPoint;
      if (leg && target) {
        const remainingKm = haversineKm(gpsPoint, target);
        const speed = gps.speedKmh && gps.speedKmh > 3 ? gps.speedKmh : 25;
        leg = { ...leg, remainingKm, etaMs: (remainingKm / speed) * 3_600_000 };
      }
    }

    return {
      driver,
      shipment,
      queued,
      phase,
      position,
      heading,
      pickupPoint,
      dropPoint,
      leg,
      source: gps ? 'gps' : 'sim',
      gps,
    };
  });
}

export function formatEta(ms: number) {
  if (ms <= 0) return 'Arrived';
  const m = Math.round(ms / 60_000);
  if (m < 1) return '< 1 min';
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${m % 60} min`;
}
