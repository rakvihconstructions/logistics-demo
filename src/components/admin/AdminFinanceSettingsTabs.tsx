'use client';

import React, { useState } from 'react';
import { CheckCircle2, Save, Shield, Clock, Send, Printer } from 'lucide-react';
import { DownloadPdfButton } from '@/components/documents/DownloadPdfButton';
import { useLogistics } from '@/context/LogisticsContext';
import { PaymentBadge } from '@/components/StatusBadge';
import { formatCurrency, formatDateTime } from '@/lib/utils';
import { RolePermission } from '@/types/logistics';

const inputClass =
  'w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-navy focus:outline-none focus:border-brand-orange';

export function AdminPricingTab() {
  const { pricingRules, settings, savePricingRule } = useLogistics();
  const [drafts, setDrafts] = useState(pricingRules);

  const updateField = (id: string, field: string, value: string | number | boolean) => {
    setDrafts((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      {drafts.map((rule) => (
        <div key={rule.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-navy">{rule.serviceType}</h3>
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <input
                type="checkbox"
                checked={rule.active}
                onChange={(e) => updateField(rule.id, 'active', e.target.checked)}
                className="accent-brand-orange"
              />
              Active
            </label>
          </div>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div>
              <label className="text-slate-500 block mb-1">Base ({settings.currencySymbol})</label>
              <input type="number" className={inputClass} value={rule.baseRate} onChange={(e) => updateField(rule.id, 'baseRate', Number(e.target.value))} />
            </div>
            <div>
              <label className="text-slate-500 block mb-1">Per Kg ({settings.currencySymbol})</label>
              <input type="number" className={inputClass} value={rule.perKgRate} onChange={(e) => updateField(rule.id, 'perKgRate', Number(e.target.value))} />
            </div>
            <div>
              <label className="text-slate-500 block mb-1">COD Fee ({settings.currencySymbol})</label>
              <input type="number" className={inputClass} value={rule.codFee} onChange={(e) => updateField(rule.id, 'codFee', Number(e.target.value))} />
            </div>
          </div>
          <div>
            <label className="text-xs text-slate-500 block mb-1">Estimated Transit Window</label>
            <input className={inputClass} value={rule.estimatedDays} onChange={(e) => updateField(rule.id, 'estimatedDays', e.target.value)} />
          </div>
          <button
            onClick={() => savePricingRule(rule)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold transition"
          >
            <Save className="w-3.5 h-3.5" /> Save Tariff
          </button>
        </div>
      ))}
    </div>
  );
}

export function AdminPaymentsTab({ onlyCod = false }: { onlyCod?: boolean }) {
  const { payments, shipments, settings, markPaymentCollected } = useLogistics();
  const list = onlyCod ? payments.filter((p) => p.method.includes('COD')) : payments;
  const totalAmount = list.reduce((acc, p) => acc + p.amount, 0);

  return (
    <div className="space-y-4">
      <div className="bg-navy text-white rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-brand-orange font-bold uppercase tracking-wider">
            {onlyCod ? 'Cash on Delivery Ledger' : 'Payments & Revenue Ledger'}
          </p>
          <p className="text-2xl font-extrabold mt-0.5">{formatCurrency(totalAmount, settings.currencySymbol)}</p>
        </div>
        <span className="text-xs text-slate-300">{list.length} transactions recorded in demo ledger</span>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Invoice #</th>
                <th className="text-left px-4 py-3 font-semibold">Tracking #</th>
                <th className="text-left px-4 py-3 font-semibold">Customer</th>
                <th className="text-left px-4 py-3 font-semibold">Method</th>
                <th className="text-left px-4 py-3 font-semibold">Status</th>
                <th className="text-right px-4 py-3 font-semibold">Amount</th>
                <th className="text-right px-4 py-3 font-semibold">Invoice</th>
                <th className="text-right px-4 py-3 font-semibold">Reconcile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono font-bold text-navy">{p.invoiceNumber}</td>
                  <td className="px-4 py-3 font-mono text-slate-600">{p.trackingNumber}</td>
                  <td className="px-4 py-3 text-navy font-medium">{p.customerName}</td>
                  <td className="px-4 py-3 text-slate-600">{p.method}</td>
                  <td className="px-4 py-3"><PaymentBadge status={p.status} /></td>
                  <td className="px-4 py-3 text-right font-bold text-navy">{formatCurrency(p.amount, settings.currencySymbol)}</td>
                  <td className="px-4 py-3 text-right">
                    {(() => {
                      const shp = shipments.find((s) => s.id === p.shipmentId);
                      return shp ? (
                        <div className="inline-flex items-center gap-1.5">
                          <DownloadPdfButton
                            kind="invoice"
                            shipment={shp}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-navy-50 hover:bg-navy text-navy hover:text-white text-xs font-semibold disabled:opacity-60 transition"
                          >
                            PDF
                          </DownloadPdfButton>
                          <a
                            href={`/invoice?id=${shp.trackingNumber}&print=1`}
                            target="_blank"
                            rel="opener"
                            title="Print invoice"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-navy-50 hover:bg-navy text-navy hover:text-white text-xs font-semibold transition"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      );
                    })()}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {p.status === 'Pending' || p.status === 'COD Pending' ? (
                      <button
                        onClick={() => markPaymentCollected(p.id)}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Mark Collected
                      </button>
                    ) : (
                      <span className="text-emerald-600 font-semibold">Settled</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminTicketsTab() {
  const { tickets, updateSupportTicket } = useLogistics();
  const [replies, setReplies] = useState<Record<string, string>>({});

  return (
    <div className="space-y-4">
      {tickets.map((t) => (
        <div key={t.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h4 className="font-bold text-navy text-sm">{t.subject}</h4>
              <p className="text-xs text-slate-500">
                {t.customerName} • {t.category} {t.trackingNumber ? `• ${t.trackingNumber}` : ''}
              </p>
            </div>
            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${t.status === 'Resolved' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
              {t.status}
            </span>
          </div>
          <p className="text-xs text-slate-700 bg-brand-surface p-3 rounded-xl">{t.message}</p>
          {t.adminReply && (
            <p className="text-xs text-emerald-800 bg-emerald-50 p-3 rounded-xl border border-emerald-200">
              <strong>Reply sent:</strong> {t.adminReply}
            </p>
          )}
          {t.status !== 'Resolved' && (
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                value={replies[t.id] || ''}
                onChange={(e) => setReplies({ ...replies, [t.id]: e.target.value })}
                placeholder="Write a resolution reply..."
                className={`${inputClass} flex-1`}
              />
              <button
                onClick={() => {
                  updateSupportTicket(t.id, {
                    status: 'Resolved',
                    adminReply: replies[t.id] || 'Resolved by Demo Logistics operations team.',
                  });
                }}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-brand-orange text-white text-xs font-bold shrink-0"
              >
                <Send className="w-3.5 h-3.5" /> Reply &amp; Resolve
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export function AdminRolesTab() {
  const { rolePermissions, updateRolePermission } = useLogistics();
  const keys: { key: keyof RolePermission['permissions']; label: string }[] = [
    { key: 'viewShipments', label: 'View Shipments' },
    { key: 'createShipments', label: 'Create Shipments' },
    { key: 'assignDrivers', label: 'Assign Drivers' },
    { key: 'managePricing', label: 'Manage Pricing' },
    { key: 'manageUsers', label: 'Manage Users' },
    { key: 'viewReports', label: 'View Reports' },
    { key: 'updateDeliveryStatus', label: 'Update Status' },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2 font-bold text-navy text-sm">
        <Shield className="w-4 h-4 text-brand-orange" /> User Roles &amp; Permissions Matrix
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="text-left px-4 py-3 font-semibold">Role</th>
              {keys.map((k) => (
                <th key={k.key} className="text-center px-3 py-3 font-semibold whitespace-nowrap">{k.label}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rolePermissions.map((rp) => (
              <tr key={rp.role} className="hover:bg-slate-50">
                <td className="px-4 py-3.5">
                  <span className="font-bold text-navy block">{rp.label}</span>
                  <span className="text-[11px] text-slate-400">{rp.description}</span>
                </td>
                {keys.map((k) => (
                  <td key={k.key} className="text-center px-3 py-3.5">
                    <input
                      type="checkbox"
                      checked={rp.permissions[k.key]}
                      onChange={(e) => updateRolePermission(rp.role, k.key, e.target.checked)}
                      className="w-4 h-4 accent-brand-orange cursor-pointer"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminSettingsTab() {
  const { settings, auditLogs, updateSettings } = useLogistics();
  const [form, setForm] = useState(settings);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          updateSettings(form);
        }}
        className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 shadow-card space-y-4 h-fit"
      >
        <h3 className="font-bold text-navy text-base">Company Profile &amp; Operational Rules</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Company Name</label>
            <input className={inputClass} value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Tracking Prefix</label>
            <input className={inputClass} value={form.trackingPrefix} onChange={(e) => setForm({ ...form, trackingPrefix: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Support Email</label>
            <input className={inputClass} value={form.supportEmail} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Support Phone</label>
            <input className={inputClass} value={form.supportPhone} onChange={(e) => setForm({ ...form, supportPhone: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Headquarters Address</label>
            <input className={inputClass} value={form.headquarters} onChange={(e) => setForm({ ...form, headquarters: e.target.value })} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">GST / Tax (%)</label>
            <input type="number" className={inputClass} value={form.taxPercent} onChange={(e) => setForm({ ...form, taxPercent: Number(e.target.value) })} />
          </div>
          <div className="flex items-center gap-4 pt-5">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-navy">
              <input type="checkbox" checked={form.requireOtpOnDelivery} onChange={(e) => setForm({ ...form, requireOtpOnDelivery: e.target.checked })} className="accent-brand-orange" />
              Require OTP on Delivery
            </label>
          </div>
        </div>
        <button type="submit" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold">
          <Save className="w-4 h-4" /> Save Settings
        </button>
      </form>

      <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200 shadow-card">
        <h3 className="font-bold text-navy text-base mb-4 flex items-center gap-2">
          <Clock className="w-4 h-4 text-brand-orange" /> Recent Audit Log
        </h3>
        <div className="space-y-3 max-h-[420px] overflow-y-auto scrollbar-thin">
          {auditLogs.slice(0, 15).map((log) => (
            <div key={log.id} className="p-3 rounded-xl bg-brand-surface text-xs">
              <div className="flex justify-between gap-2">
                <span className="font-bold text-navy">{log.action}</span>
                <span className="text-[10px] text-slate-400">{formatDateTime(log.timestamp)}</span>
              </div>
              <p className="text-slate-600 mt-0.5">{log.details}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">{log.actor} ({log.role})</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
