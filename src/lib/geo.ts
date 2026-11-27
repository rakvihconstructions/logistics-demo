import { AddressInfo } from '@/types/logistics';

export type LatLng = [number, number]; // [lat, lng]

/**
 * Inland reference point per city (a central, road-dense locality — not the
 * geometric centre, which can fall in the sea for coastal cities).
 * Addresses are placed deterministically around these points; no address data
 * is ever sent to an external geocoding service.
 */
const CITY_POINTS: Record<string, LatLng> = {
  chennai: [13.0418, 80.2341], // T. Nagar / Guindy belt
  bengaluru: [12.9539, 77.6309], // Koramangala / Domlur
  bangalore: [12.9539, 77.6309],
  coimbatore: [11.0168, 76.9558],
  gurugram: [28.4595, 77.0266],
  gurgaon: [28.4595, 77.0266],
  hyderabad: [17.4126, 78.4482],
  secunderabad: [17.4399, 78.4983],
  mumbai: [19.1136, 72.8697], // Andheri
  'navi mumbai': [19.033, 73.0297],
  thane: [19.2183, 72.9781],
  'new delhi': [28.6315, 77.2167],
  delhi: [28.6315, 77.2167],
  noida: [28.5355, 77.391],
  pune: [18.5204, 73.8567],
  kolkata: [22.5726, 88.3639],
  ahmedabad: [23.0225, 72.5714],
  surat: [21.1702, 72.8311],
  jaipur: [26.9124, 75.7873],
  lucknow: [26.8467, 80.9462],
  chandigarh: [30.7333, 76.7794],
  indore: [22.7196, 75.8577],
  bhopal: [23.2599, 77.4126],
  nagpur: [21.1458, 79.0882],
  patna: [25.5941, 85.1376],
  bhubaneswar: [20.2961, 85.8245],
  guwahati: [26.1445, 91.7362],
  kochi: [9.9816, 76.2999],
  thiruvananthapuram: [8.5241, 76.9366],
  madurai: [9.9252, 78.1198],
  tiruchirappalli: [10.7905, 78.7047],
  trichy: [10.7905, 78.7047],
  salem: [11.6643, 78.146],
  vellore: [12.9165, 79.1325],
  hosur: [12.7409, 77.8253],
  mysuru: [12.2958, 76.6394],
  mysore: [12.2958, 76.6394],
  mangaluru: [12.8698, 74.8800],
  visakhapatnam: [17.7231, 83.3013],
  vijayawada: [16.5062, 80.648],
  panaji: [15.4909, 73.8278],
  goa: [15.4909, 73.8278],
};

/** Fallback by state when the city isn't in the table */
const STATE_POINTS: Record<string, LatLng> = {
  'tamil nadu': CITY_POINTS.chennai,
  karnataka: CITY_POINTS.bengaluru,
  maharashtra: CITY_POINTS.mumbai,
  delhi: CITY_POINTS['new delhi'],
  telangana: CITY_POINTS.hyderabad,
  'andhra pradesh': CITY_POINTS.vijayawada,
  kerala: CITY_POINTS.kochi,
  gujarat: CITY_POINTS.ahmedabad,
  'west bengal': CITY_POINTS.kolkata,
  haryana: CITY_POINTS.gurugram,
  'uttar pradesh': CITY_POINTS.lucknow,
  rajasthan: CITY_POINTS.jaipur,
  'madhya pradesh': CITY_POINTS.bhopal,
  punjab: CITY_POINTS.chandigarh,
  bihar: CITY_POINTS.patna,
  odisha: CITY_POINTS.bhubaneswar,
  assam: CITY_POINTS.guwahati,
  goa: CITY_POINTS.goa,
};

const DEFAULT_POINT = CITY_POINTS.chennai; // HQ

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function offsetPoint([lat, lng]: LatLng, seed: string, minKm: number, maxKm: number): LatLng {
  const h = hashString(seed);
  const angle = ((h % 3600) / 3600) * Math.PI * 2;
  const r = minKm + (((h >>> 12) % 1000) / 1000) * (maxKm - minKm);
  const dLat = (r / 111) * Math.cos(angle);
  const dLng = (r / (111 * Math.cos((lat * Math.PI) / 180))) * Math.sin(angle);
  return [lat + dLat, lng + dLng];
}

export function cityPoint(city: string, state?: string): { point: LatLng; approximate: boolean } {
  const c = city.trim().toLowerCase();
  if (CITY_POINTS[c]) return { point: CITY_POINTS[c], approximate: false };
  const st = (state || '').trim().toLowerCase();
  if (STATE_POINTS[st]) return { point: STATE_POINTS[st], approximate: true };
  return { point: DEFAULT_POINT, approximate: true };
}

/** Deterministic map position for an address (same address → same point in every tab). */
export function geocodeAddress(addr: Pick<AddressInfo, 'street' | 'city' | 'state' | 'postalCode'>): LatLng {
  const { point } = cityPoint(addr.city, addr.state);
  return offsetPoint(point, `${addr.street}|${addr.postalCode}|${addr.city}`.toLowerCase(), 0.8, 3.2);
}

/** A driver's home/base position (near their operating city's depot). */
export function driverBasePoint(driverId: string, city: string): LatLng {
  const { point } = cityPoint(city);
  return offsetPoint(point, `base|${driverId}`, 0.2, 0.9);
}

export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = ((b[0] - a[0]) * Math.PI) / 180;
  const dLng = ((b[1] - a[1]) * Math.PI) / 180;
  const la1 = (a[0] * Math.PI) / 180;
  const la2 = (b[0] * Math.PI) / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(x)));
}

export function bearingDeg(a: LatLng, b: LatLng): number {
  const la1 = (a[0] * Math.PI) / 180;
  const la2 = (b[0] * Math.PI) / 180;
  const dLng = ((b[1] - a[1]) * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos(la2);
  const x = Math.cos(la1) * Math.sin(la2) - Math.sin(la1) * Math.cos(la2) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export interface Polyline {
  points: LatLng[];
  cumKm: number[]; // cumulative distance at each point
  totalKm: number;
}

export function buildPolyline(points: LatLng[]): Polyline {
  const cumKm = [0];
  for (let i = 1; i < points.length; i++) cumKm.push(cumKm[i - 1] + haversineKm(points[i - 1], points[i]));
  return { points, cumKm, totalKm: cumKm[cumKm.length - 1] || 0 };
}

/** Point, heading and split index at a fraction (0..1) along the polyline. */
export function pointAlong(line: Polyline, fraction: number): { point: LatLng; heading: number; index: number } {
  const pts = line.points;
  if (pts.length === 1 || line.totalKm === 0) return { point: pts[0], heading: 0, index: 0 };
  const target = Math.min(1, Math.max(0, fraction)) * line.totalKm;
  let i = 1;
  while (i < pts.length - 1 && line.cumKm[i] < target) i++;
  const segLen = line.cumKm[i] - line.cumKm[i - 1] || 1e-9;
  const t = Math.min(1, Math.max(0, (target - line.cumKm[i - 1]) / segLen));
  const a = pts[i - 1];
  const b = pts[i];
  return { point: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], heading: bearingDeg(a, b), index: i };
}

/** Straight line densified into small steps (fallback when road routing is unavailable). */
export function straightLine(a: LatLng, b: LatLng, steps = 24): LatLng[] {
  const out: LatLng[] = [];
  for (let i = 0; i <= steps; i++) out.push([a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps]);
  return out;
}
