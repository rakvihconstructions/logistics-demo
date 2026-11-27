'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { FleetVehicle, MOVING_PHASES } from '@/lib/fleetSim';
import { LatLng } from '@/lib/geo';

interface LiveFleetMapProps {
  vehicles: FleetVehicle[];
  selectedId: string | null;
  follow: boolean;
  fitSignal: number;
  onSelect: (driverId: string) => void;
}

interface Layers {
  marker: L.Marker;
  iconHtml: string;
  done?: L.Polyline;
  ahead?: L.Polyline;
  pickup?: L.Marker;
  drop?: L.Marker;
}

const initials = (name: string) =>
  name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

function vehicleIconHtml(v: FleetVehicle, selected: boolean) {
  const moving = MOVING_PHASES.includes(v.phase);
  const cls = ['fleet-marker', `phase-${v.phase}`, v.source === 'gps' ? 'is-gps' : '', selected ? 'is-selected' : '']
    .filter(Boolean)
    .join(' ');
  const arrow = moving
    ? `<div class="fleet-arrow" style="transform:rotate(${Math.round(v.heading)}deg)"><i></i></div>`
    : '';
  return `<div class="${cls}" data-driver="${v.driver.id}">${arrow}<span class="fleet-initials">${initials(
    v.driver.name
  )}</span></div>`;
}

const stopIcon = (kind: 'P' | 'D') =>
  L.divIcon({
    className: '',
    html: `<div class="fleet-stop fleet-stop-${kind}">${kind}</div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });

export default function LiveFleetMap({ vehicles, selectedId, follow, fitSignal, onSelect }: LiveFleetMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersRef = useRef<Map<string, Layers>>(new Map());
  const fittedRef = useRef(false);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  // Create the map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, { zoomControl: true, attributionControl: true, preferCanvas: false });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    map.setView([15.5, 78.5], 6);
    mapRef.current = map;
    const layers = layersRef.current;
    return () => {
      map.remove();
      mapRef.current = null;
      layers.clear();
      fittedRef.current = false;
    };
  }, []);

  // Sync vehicles → layers every tick
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const layers = layersRef.current;
    const seen = new Set<string>();

    for (const v of vehicles) {
      const id = v.driver.id;
      seen.add(id);
      const selected = id === selectedId;
      const html = vehicleIconHtml(v, selected);
      let l = layers.get(id);
      if (!l) {
        const marker = L.marker(v.position, {
          icon: L.divIcon({ className: '', html, iconSize: [38, 38], iconAnchor: [19, 19] }),
          zIndexOffset: 500,
          title: v.driver.name,
        })
          .addTo(map)
          .on('click', () => onSelectRef.current(id));
        marker.bindTooltip('', { direction: 'top', offset: [0, -18] });
        l = { marker, iconHtml: html };
        layers.set(id, l);
      }
      l.marker.setLatLng(v.position);
      if (l.iconHtml !== html) {
        l.marker.setIcon(L.divIcon({ className: '', html, iconSize: [38, 38], iconAnchor: [19, 19] }));
        l.iconHtml = html;
      }
      l.marker.setZIndexOffset(selected ? 1000 : MOVING_PHASES.includes(v.phase) ? 600 : 400);
      l.marker.setTooltipContent(
        `<strong>${v.driver.name}</strong> · ${v.driver.vehicleNumber}<br/>${
          v.shipment ? `${v.shipment.trackingNumber}` : 'No active job'
        }${v.source === 'gps' ? ' · <b>LIVE GPS</b>' : ''}`
      );

      // Route lines + pickup/drop pins for vehicles with an active job
      const showRoute = !!v.leg && (selected || MOVING_PHASES.includes(v.phase));
      if (showRoute && v.leg) {
        const pts = v.leg.line.points;
        const split = Math.max(1, Math.min(pts.length - 1, v.leg.splitIndex));
        const done: LatLng[] = [...pts.slice(0, split), v.position];
        const ahead: LatLng[] = [v.position, ...pts.slice(split)];
        const weight = selected ? 5 : 3;
        if (!l.done) l.done = L.polyline(done, { color: '#101F36', weight, opacity: 0.85 }).addTo(map);
        if (!l.ahead)
          l.ahead = L.polyline(ahead, { color: '#F28C28', weight, opacity: 0.95, dashArray: '8 8' }).addTo(map);
        l.done.setLatLngs(done).setStyle({ weight, opacity: selected ? 0.95 : 0.6 });
        l.ahead.setLatLngs(ahead).setStyle({ weight, opacity: selected ? 1 : 0.7 });
      } else {
        l.done?.remove();
        l.ahead?.remove();
        l.done = undefined;
        l.ahead = undefined;
      }

      const showStops = !!v.shipment && (selected || MOVING_PHASES.includes(v.phase));
      if (showStops && v.pickupPoint && v.dropPoint) {
        if (!l.pickup) l.pickup = L.marker(v.pickupPoint, { icon: stopIcon('P'), zIndexOffset: 200 }).addTo(map);
        if (!l.drop) l.drop = L.marker(v.dropPoint, { icon: stopIcon('D'), zIndexOffset: 200 }).addTo(map);
        l.pickup.setLatLng(v.pickupPoint);
        l.drop.setLatLng(v.dropPoint);
        l.pickup.bindTooltip(`Pickup · ${v.shipment!.sender.name}, ${v.shipment!.sender.city}`);
        l.drop.bindTooltip(`Drop · ${v.shipment!.receiver.name}, ${v.shipment!.receiver.city}`);
      } else {
        l.pickup?.remove();
        l.drop?.remove();
        l.pickup = undefined;
        l.drop = undefined;
      }
    }

    // Remove drivers that no longer exist
    layers.forEach((l, id) => {
      if (seen.has(id)) return;
      [l.marker, l.done, l.ahead, l.pickup, l.drop].forEach((x) => x?.remove());
      layers.delete(id);
    });

    // First render: fit everything in view
    if (!fittedRef.current && vehicles.length) {
      fitAll(map, vehicles);
      fittedRef.current = true;
    }

    // Follow the selected vehicle
    if (follow && selectedId) {
      const v = vehicles.find((x) => x.driver.id === selectedId);
      if (v) map.panTo(v.position, { animate: true, duration: 0.8 });
    }
  }, [vehicles, selectedId, follow]);

  // Zoom to a newly selected vehicle
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedId) return;
    const v = vehicles.find((x) => x.driver.id === selectedId);
    if (!v) return;
    if (v.leg && !follow) {
      map.fitBounds(L.latLngBounds(v.leg.line.points).extend(v.position), { padding: [40, 40], maxZoom: 14 });
    } else {
      map.setView(v.position, Math.max(map.getZoom(), 13), { animate: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  // "Fit all" button
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !fitSignal) return;
    fitAll(map, vehicles);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitSignal]);

  return <div ref={containerRef} className="w-full h-full rounded-2xl overflow-hidden z-0" data-testid="live-fleet-map" />;
}

function fitAll(map: L.Map, vehicles: FleetVehicle[]) {
  const pts: LatLng[] = [];
  vehicles.forEach((v) => {
    pts.push(v.position);
    if (v.leg) {
      if (v.pickupPoint) pts.push(v.pickupPoint);
      if (v.dropPoint) pts.push(v.dropPoint);
    }
  });
  if (pts.length) map.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 12 });
}
