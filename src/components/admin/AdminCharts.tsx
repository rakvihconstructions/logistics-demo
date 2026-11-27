'use client';

import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { DeliveryPartner, Shipment } from '@/types/logistics';

const NAVY = '#101F36';
const ORANGE = '#F28C28';
const PIE_COLORS = ['#10B981', '#F28C28', '#3B82F6', '#F59E0B', '#EF4444', '#64748B'];

export function AdminCharts({
  shipments,
  drivers,
  mode = 'overview',
}: {
  shipments: Shipment[];
  drivers: DeliveryPartner[];
  mode?: 'overview' | 'reports';
}) {
  const volumeData = [
    { day: 'Mon', shipments: 18, delivered: 15, revenue: 14200 },
    { day: 'Tue', shipments: 24, delivered: 21, revenue: 19800 },
    { day: 'Wed', shipments: 22, delivered: 19, revenue: 17600 },
    { day: 'Thu', shipments: 31, delivered: 28, revenue: 26400 },
    { day: 'Fri', shipments: 29, delivered: 26, revenue: 24900 },
    { day: 'Sat', shipments: 26, delivered: 24, revenue: 21500 },
    {
      day: 'Today',
      shipments: Math.max(12, shipments.length + 6),
      delivered: shipments.filter((s) => s.status === 'Delivered').length + 4,
      revenue: shipments.reduce((sum, s) => sum + s.amount, 0) + 12000,
    },
  ];

  const statusCounts = [
    { name: 'Delivered', value: shipments.filter((s) => s.status === 'Delivered').length },
    { name: 'Out for Delivery', value: shipments.filter((s) => s.status === 'Out for Delivery').length },
    {
      name: 'Active Deliveries',
      value: shipments.filter((s) =>
        ['Picked Up', 'Out for Delivery'].includes(s.status)
      ).length,
    },
    {
      name: 'Pending Pickup',
      value: shipments.filter((s) => ['Booking Confirmed', 'Pickup Scheduled'].includes(s.status)).length,
    },
    {
      name: 'Failed / Hold',
      value: shipments.filter((s) => ['Delivery Failed', 'On Hold', 'Cancelled'].includes(s.status)).length,
    },
  ].filter((d) => d.value > 0);

  const serviceRevenue = ['Domestic Courier', 'Express Delivery', 'Business Shipping', 'Bulk Delivery'].map(
    (svc) => ({
      service: svc.replace(' Delivery', '').replace(' Shipping', ''),
      revenue: shipments.filter((s) => s.serviceType === svc).reduce((acc, s) => acc + s.amount, 0),
      count: shipments.filter((s) => s.serviceType === svc).length,
    })
  );

  const driverPerf = drivers.map((d) => ({
    name: d.name.split(' ')[0],
    deliveries: d.completedDeliveries,
    rating: d.rating,
  }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Shipment Volume Trend */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card">
        <div className="mb-4">
          <h3 className="font-bold text-navy text-sm sm:text-base">Weekly Shipment Volume &amp; Completions</h3>
          <p className="text-xs text-slate-500">Total bookings vs completed deliveries (demo trend)</p>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={volumeData} margin={{ top: 5, right: 10, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="navyGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={NAVY} stopOpacity={0.25} />
                  <stop offset="95%" stopColor={NAVY} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="orangeGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={ORANGE} stopOpacity={0.35} />
                  <stop offset="95%" stopColor={ORANGE} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
              <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#E2E8F0', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Area type="monotone" dataKey="shipments" name="Booked" stroke={NAVY} strokeWidth={2.5} fill="url(#navyGrad)" />
              <Area type="monotone" dataKey="delivered" name="Delivered" stroke={ORANGE} strokeWidth={2.5} fill="url(#orangeGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Status Distribution */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card">
        <div className="mb-4">
          <h3 className="font-bold text-navy text-sm sm:text-base">Live Shipment Status Breakdown</h3>
          <p className="text-xs text-slate-500">Reflects real-time demo shipment statuses across all portals</p>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={statusCounts}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={52}
                outerRadius={86}
                paddingAngle={3}
              >
                {statusCounts.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#E2E8F0', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {mode === 'reports' && (
        <>
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card">
            <div className="mb-4">
              <h3 className="font-bold text-navy text-sm sm:text-base">Revenue by Service Category</h3>
              <p className="text-xs text-slate-500">Live total billed amount per service tier</p>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={serviceRevenue} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="service" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#E2E8F0', fontSize: 12 }} />
                  <Bar dataKey="revenue" name="Revenue (₹)" fill={ORANGE} radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card">
            <div className="mb-4">
              <h3 className="font-bold text-navy text-sm sm:text-base">Delivery Partner Completed Jobs</h3>
              <p className="text-xs text-slate-500">Historical + live demo delivery completions</p>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={driverPerf} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#E2E8F0', fontSize: 12 }} />
                  <Bar dataKey="deliveries" name="Deliveries" fill={NAVY} radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
