import { LatLng, straightLine } from './geo';

/**
 * Road routes from the public OSRM server (OpenStreetMap data).
 * Only the two approximate map points are sent — never names, phones or addresses.
 * Results are cached in memory + localStorage, requests are queued (OSRM demo
 * server asks for <= 1 request/second) and a straight line is used as fallback.
 */

export interface RouteResult {
  points: LatLng[];
  source: 'road' | 'straight';
}

const CACHE_KEY = 'swiftlogix_route_cache_v1';
const memory = new Map<string, RouteResult>();
const inflight = new Map<string, Promise<RouteResult>>();
let queue: Promise<unknown> = Promise.resolve();
let loaded = false;

function keyOf(a: LatLng, b: LatLng) {
  const r = (n: number) => n.toFixed(4);
  return `${r(a[0])},${r(a[1])};${r(b[0])},${r(b[1])}`;
}

function loadCache() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return;
    const obj = JSON.parse(raw) as Record<string, LatLng[]>;
    Object.entries(obj).forEach(([k, pts]) => memory.set(k, { points: pts, source: 'road' }));
  } catch {
    // ignore
  }
}

function saveCache() {
  try {
    const obj: Record<string, LatLng[]> = {};
    let n = 0;
    // keep the most recent ~60 road routes
    Array.from(memory.entries())
      .reverse()
      .forEach(([k, v]) => {
        if (v.source === 'road' && n < 60) {
          obj[k] = v.points;
          n++;
        }
      });
    localStorage.setItem(CACHE_KEY, JSON.stringify(obj));
  } catch {
    // ignore quota errors
  }
}

/** Reduce very dense polylines (long highway routes) to keep the map fast. */
function simplify(points: LatLng[], maxPoints = 600): LatLng[] {
  if (points.length <= maxPoints) return points;
  const step = Math.ceil(points.length / maxPoints);
  const out = points.filter((_, i) => i % step === 0);
  const last = points[points.length - 1];
  if (out[out.length - 1] !== last) out.push(last);
  return out;
}

async function fetchOsrm(a: LatLng, b: LatLng): Promise<RouteResult> {
  const url = `https://router.project-osrm.org/route/v1/driving/${a[1]},${a[0]};${b[1]},${b[0]}?overview=full&geometries=geojson`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`OSRM ${res.status}`);
    const data = await res.json();
    const coords: [number, number][] | undefined = data?.routes?.[0]?.geometry?.coordinates;
    if (!coords || coords.length < 2) throw new Error('no route');
    // Start/end exactly at the requested points so markers sit on the line
    const pts: LatLng[] = [a, ...coords.map(([lng, lat]) => [lat, lng] as LatLng), b];
    return { points: simplify(pts), source: 'road' };
  } finally {
    clearTimeout(timer);
  }
}

export function getCachedRoute(a: LatLng, b: LatLng): RouteResult | undefined {
  loadCache();
  return memory.get(keyOf(a, b));
}

export function getRoute(a: LatLng, b: LatLng): Promise<RouteResult> {
  loadCache();
  const k = keyOf(a, b);
  const hit = memory.get(k);
  if (hit) return Promise.resolve(hit);
  const pending = inflight.get(k);
  if (pending) return pending;

  const p = (queue = queue
    .catch(() => undefined)
    .then(async () => {
      try {
        const r = await fetchOsrm(a, b);
        memory.set(k, r);
        saveCache();
        await new Promise((res) => setTimeout(res, 1100)); // be polite to the demo server
        return r;
      } catch {
        // Not cached, so a later visit can retry the road route
        return { points: straightLine(a, b), source: 'straight' as const };
      }
    })) as Promise<RouteResult>;

  inflight.set(k, p);
  p.finally(() => inflight.delete(k));
  return p;
}
