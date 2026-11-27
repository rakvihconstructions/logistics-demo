'use client';

import React, { useState } from 'react';
import { Plus, Trash2, Edit3, CheckCircle2, Star, ShieldCheck, Truck, Building2 } from 'lucide-react';
import { useLogistics } from '@/context/LogisticsContext';
import { BranchHub, DeliveryPartner, Employee, Vehicle } from '@/types/logistics';
import { Modal } from '@/components/Modal';
import { ConfirmModal } from '@/components/ConfirmModal';
import { formatCurrency } from '@/lib/utils';

const inputClass =
  'w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-navy focus:outline-none focus:border-brand-orange';

export function AdminDriversTab() {
  const { drivers, branches, vehicles, settings, saveDriver, deleteDriver } = useLogistics();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DeliveryPartner | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    licenseNumber: '',
    vehicleNumber: '',
    vehicleType: 'Cargo Van' as DeliveryPartner['vehicleType'],
    branchId: branches[0]?.id || 'br-chn',
    city: 'Chennai',
  });

  const openNew = () => {
    setEditing(null);
    setForm({
      name: '',
      phone: '+91 98400 ',
      email: '',
      licenseNumber: 'TN01-2026',
      vehicleNumber: 'TN-01-SL-',
      vehicleType: 'Cargo Van',
      branchId: branches[0]?.id || 'br-chn',
      city: 'Chennai',
    });
    setModalOpen(true);
  };

  const openEdit = (d: DeliveryPartner) => {
    setEditing(d);
    setForm({
      name: d.name,
      phone: d.phone,
      email: d.email,
      licenseNumber: d.licenseNumber,
      vehicleNumber: d.vehicleNumber,
      vehicleType: d.vehicleType,
      branchId: d.branchId,
      city: d.city,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveDriver({
      id: editing?.id,
      ...form,
      vehicleId: editing?.vehicleId || vehicles[0]?.id || 'veh-1',
      availability: editing?.availability || 'Available',
      verified: editing ? editing.verified : true,
      status: editing?.status || 'Active',
      rating: editing?.rating || 4.8,
      completedDeliveries: editing?.completedDeliveries || 0,
      earningsTotal: editing?.earningsTotal || 0,
      todayEarnings: editing?.todayEarnings || 0,
      currentLocation: `${form.city} Hub`,
      mapCoords: editing?.mapCoords || { x: 52, y: 60 },
    });
    setModalOpen(false);
  };

  const filtered = drivers.filter(
    (d) =>
      d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.city.toLowerCase().includes(search.toLowerCase()) ||
      d.vehicleNumber.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-card flex flex-wrap items-center justify-between gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search delivery partners by name, city, vehicle..."
          className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-navy w-full sm:w-72"
        />
        <button onClick={openNew} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-orange text-white text-xs font-bold hover:bg-brand-orange-hover">
          <Plus className="w-4 h-4" /> Add Delivery Partner
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((d) => (
          <div key={d.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-bold text-navy text-sm flex items-center gap-1.5">
                  {d.name}
                  {d.verified && <ShieldCheck className="w-4 h-4 text-emerald-500" />}
                </h3>
                <p className="text-xs text-slate-500">{d.phone} • {d.city}</p>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${d.availability === 'Available' ? 'bg-emerald-50 text-emerald-700' : d.availability === 'On Delivery' ? 'bg-orange-50 text-orange-700' : 'bg-slate-100 text-slate-600'}`}>
                {d.availability}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-brand-surface text-xs grid grid-cols-2 gap-2">
              <div><span className="text-slate-400 block">Vehicle</span><strong className="text-navy">{d.vehicleNumber}</strong></div>
              <div><span className="text-slate-400 block">Type</span><strong className="text-navy">{d.vehicleType}</strong></div>
              <div><span className="text-slate-400 block">Completed</span><strong className="text-navy">{d.completedDeliveries}</strong></div>
              <div><span className="text-slate-400 block">Rating</span><strong className="text-navy inline-flex items-center gap-1"><Star className="w-3 h-3 text-brand-orange fill-brand-orange" />{d.rating}</strong></div>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
              <span className="text-slate-500">Earnings: <strong className="text-navy">{formatCurrency(d.earningsTotal, settings.currencySymbol)}</strong></span>
              <div className="flex gap-1.5">
                <button onClick={() => openEdit(d)} className="p-1.5 rounded-lg bg-navy-50 text-navy hover:bg-navy hover:text-white"><Edit3 className="w-3.5 h-3.5" /></button>
                <button onClick={() => setDeleteId(d.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Delivery Partner' : 'Add Delivery Partner'}>
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input required className={inputClass} placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input required className={inputClass} placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <input required type="email" className={inputClass} placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <input required className={inputClass} placeholder="License Number" value={form.licenseNumber} onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })} />
            <input required className={inputClass} placeholder="Vehicle Reg #" value={form.vehicleNumber} onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })} />
            <select className={inputClass} value={form.vehicleType} onChange={(e) => setForm({ ...form, vehicleType: e.target.value as DeliveryPartner['vehicleType'] })}>
              <option>Two-Wheeler</option>
              <option>Cargo Van</option>
              <option>Light Truck</option>
              <option>Heavy Freight Truck</option>
            </select>
            <input required className={inputClass} placeholder="Operating City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            <select className={inputClass} value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </div>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-brand-orange text-white text-sm font-bold hover:bg-brand-orange-hover">
            Save Delivery Partner
          </button>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => deleteId && deleteDriver(deleteId)}
        title="Remove Delivery Partner?"
        message="This will remove the delivery partner from the active fleet list."
        confirmLabel="Remove"
        destructive
      />
    </div>
  );
}

export function AdminBranchesTab({ filterType }: { filterType?: 'all' | 'hubs' }) {
  const { branches, saveBranch, deleteBranch } = useLogistics();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BranchHub | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({
    code: '',
    name: '',
    type: 'Branch' as BranchHub['type'],
    city: '',
    state: '',
    address: '',
    managerName: '',
    phone: '',
    serviceAreas: '',
    capacity: 1500,
    status: 'Operational' as BranchHub['status'],
  });

  const list = filterType === 'hubs' ? branches.filter((b) => b.type !== 'Branch') : branches;

  const openNew = () => {
    setEditing(null);
    setForm({
      code: 'IND-BR-05',
      name: '',
      type: filterType === 'hubs' ? 'Regional Hub' : 'Branch',
      city: '',
      state: '',
      address: '',
      managerName: '',
      phone: '+91 ',
      serviceAreas: '',
      capacity: 1500,
      status: 'Operational',
    });
    setModalOpen(true);
  };

  const openEdit = (b: BranchHub) => {
    setEditing(b);
    setForm({
      ...b,
      serviceAreas: b.serviceAreas.join(', '),
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveBranch({
      id: editing?.id,
      ...form,
      serviceAreas: form.serviceAreas.split(',').map((s) => s.trim()).filter(Boolean),
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-200 shadow-card">
        <h3 className="font-bold text-navy text-sm">
          {filterType === 'hubs' ? `Regional Hubs & Sorting Centers (${list.length})` : `All Branches & Hubs (${list.length})`}
        </h3>
        <button onClick={openNew} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-orange text-white text-xs font-bold">
          <Plus className="w-4 h-4" /> Add {filterType === 'hubs' ? 'Hub' : 'Branch'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {list.map((b) => (
          <div key={b.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card space-y-3">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-0.5 rounded-full bg-navy-50 text-navy font-mono text-xs font-bold">{b.code}</span>
              <span className="text-xs font-semibold text-emerald-600 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> {b.status}
              </span>
            </div>
            <div>
              <h4 className="font-bold text-navy text-sm flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-brand-orange" /> {b.name}
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">{b.type} • {b.city}, {b.state}</p>
              <p className="text-xs text-slate-600 mt-1">{b.address}</p>
            </div>
            <div className="text-xs text-slate-500 pt-2 border-t border-slate-100 flex justify-between items-center">
              <span>Mgr: <strong className="text-navy">{b.managerName}</strong></span>
              <div className="flex gap-1.5">
                <button onClick={() => openEdit(b)} className="p-1.5 rounded-lg bg-navy-50 text-navy hover:bg-navy hover:text-white"><Edit3 className="w-3.5 h-3.5" /></button>
                <button onClick={() => setDeleteId(b.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Location' : 'Add Branch / Hub'}>
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input required className={inputClass} placeholder="Code (e.g. CHN-HUB-01)" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
          <input required className={inputClass} placeholder="Branch / Hub Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <select className={inputClass} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as BranchHub['type'] })}>
            <option>Branch</option>
            <option>Regional Hub</option>
            <option>Sorting Center</option>
          </select>
          <input required className={inputClass} placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          <input required className={inputClass} placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
          <input required className={inputClass} placeholder="Manager Name" value={form.managerName} onChange={(e) => setForm({ ...form, managerName: e.target.value })} />
          <input required className={`${inputClass} sm:col-span-2`} placeholder="Full Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <input className={`${inputClass} sm:col-span-2`} placeholder="Service Areas (comma separated)" value={form.serviceAreas} onChange={(e) => setForm({ ...form, serviceAreas: e.target.value })} />
          <button type="submit" className="sm:col-span-2 py-2.5 rounded-xl bg-brand-orange text-white text-sm font-bold">
            Save Location
          </button>
        </form>
      </Modal>

      <ConfirmModal
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => deleteId && deleteBranch(deleteId)}
        title="Delete Branch / Hub?"
        message="Are you sure you want to remove this facility from the network?"
        confirmLabel="Delete"
        destructive
      />
    </div>
  );
}

export function AdminFleetTab() {
  const { vehicles, branches, drivers, saveVehicle, deleteVehicle } = useLogistics();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [form, setForm] = useState({
    registrationNumber: '',
    type: 'Cargo Van' as Vehicle['type'],
    model: '',
    capacityKg: 750,
    branchId: branches[0]?.id || 'br-chn',
    status: 'Available' as Vehicle['status'],
    lastServiceDate: '2026-11-01',
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveVehicle({ id: editing?.id, ...form, assignedDriverId: editing?.assignedDriverId });
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-card flex justify-between items-center">
        <h3 className="font-bold text-navy text-sm flex items-center gap-2"><Truck className="w-4 h-4 text-brand-orange" /> Fleet &amp; Vehicles ({vehicles.length})</h3>
        <button
          onClick={() => {
            setEditing(null);
            setForm({ registrationNumber: 'TN-01-SL-', type: 'Cargo Van', model: '', capacityKg: 750, branchId: branches[0]?.id || 'br-chn', status: 'Available', lastServiceDate: '2026-11-15' });
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-orange text-white text-xs font-bold"
        >
          <Plus className="w-4 h-4" /> Add Vehicle
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Registration #</th>
                <th className="text-left px-4 py-3 font-semibold">Model &amp; Type</th>
                <th className="text-left px-4 py-3 font-semibold">Capacity</th>
                <th className="text-left px-4 py-3 font-semibold">Assigned Driver</th>
                <th className="text-left px-4 py-3 font-semibold">Status</th>
                <th className="text-right px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {vehicles.map((v) => {
                const drv = drivers.find((d) => d.id === v.assignedDriverId);
                return (
                  <tr key={v.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono font-bold text-navy">{v.registrationNumber}</td>
                    <td className="px-4 py-3 text-navy font-medium">{v.model} <span className="text-slate-400">({v.type})</span></td>
                    <td className="px-4 py-3 text-slate-600">{v.capacityKg} kg</td>
                    <td className="px-4 py-3 text-slate-600">{drv?.name || 'Unassigned'}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] ${v.status === 'Available' ? 'bg-emerald-50 text-emerald-700' : v.status === 'In Use' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'}`}>
                        {v.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-1.5">
                      <button
                        onClick={() => {
                          setEditing(v);
                          setForm({ registrationNumber: v.registrationNumber, type: v.type, model: v.model, capacityKg: v.capacityKg, branchId: v.branchId, status: v.status, lastServiceDate: v.lastServiceDate });
                          setModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg bg-navy-50 text-navy hover:bg-navy hover:text-white"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => deleteVehicle(v.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Vehicle' : 'Add Vehicle'}>
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input required className={inputClass} placeholder="Registration #" value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })} />
          <input required className={inputClass} placeholder="Vehicle Model" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
          <select className={inputClass} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as Vehicle['type'] })}>
            <option>Two-Wheeler</option><option>Cargo Van</option><option>Light Truck</option><option>Heavy Freight Truck</option>
          </select>
          <input type="number" className={inputClass} placeholder="Capacity kg" value={form.capacityKg} onChange={(e) => setForm({ ...form, capacityKg: Number(e.target.value) })} />
          <select className={inputClass} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Vehicle['status'] })}>
            <option>Available</option><option>In Use</option><option>Maintenance</option>
          </select>
          <input type="date" className={inputClass} value={form.lastServiceDate} onChange={(e) => setForm({ ...form, lastServiceDate: e.target.value })} />
          <button type="submit" className="sm:col-span-2 py-2.5 rounded-xl bg-brand-orange text-white text-sm font-bold">Save Vehicle</button>
        </form>
      </Modal>
    </div>
  );
}

export function AdminCustomersTab() {
  const { users, shipments, updateCustomerStatus } = useLogistics();
  const customers = users.filter((u) => u.role === 'customer');

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 font-bold text-navy text-sm">
        Registered Customers ({customers.length})
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="text-left px-4 py-3 font-semibold">Customer</th>
              <th className="text-left px-4 py-3 font-semibold">Account Type</th>
              <th className="text-left px-4 py-3 font-semibold">Contact</th>
              <th className="text-left px-4 py-3 font-semibold">Shipments</th>
              <th className="text-left px-4 py-3 font-semibold">Status</th>
              <th className="text-right px-4 py-3 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {customers.map((c) => {
              const count = shipments.filter((s) => s.customerId === c.id).length;
              return (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <span className="font-bold text-navy block">{c.name}</span>
                    {c.companyName && <span className="text-[11px] text-slate-500">{c.companyName}</span>}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{c.accountType || 'Individual'}</td>
                  <td className="px-4 py-3 text-slate-600">{c.email}<span className="block text-[11px] text-slate-400">{c.phone}</span></td>
                  <td className="px-4 py-3 font-bold text-navy">{count}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${c.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => updateCustomerStatus(c.id, c.status === 'Active' ? 'Inactive' : 'Active')}
                      className="px-3 py-1 rounded-lg bg-navy-50 hover:bg-navy text-navy hover:text-white font-semibold transition"
                    >
                      {c.status === 'Active' ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminEmployeesTab({ onlyDispatchers = false }: { onlyDispatchers?: boolean }) {
  const { employees, branches, saveEmployee, deleteEmployee } = useLogistics();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    roleTitle: (onlyDispatchers ? 'Dispatcher' : 'Hub Operator') as Employee['roleTitle'],
    branchId: branches[0]?.id || 'br-chn',
    status: 'Active' as Employee['status'],
  });

  const list = onlyDispatchers ? employees.filter((e) => e.roleTitle === 'Dispatcher') : employees;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveEmployee({
      ...form,
      systemRole: form.roleTitle === 'Dispatcher' ? 'dispatcher' : 'admin',
      joinedAt: new Date().toISOString().split('T')[0],
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-card flex justify-between items-center">
        <h3 className="font-bold text-navy text-sm">
          {onlyDispatchers ? `Dispatchers (${list.length})` : `Company Staff & Employees (${list.length})`}
        </h3>
        <button onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-orange text-white text-xs font-bold">
          <Plus className="w-4 h-4" /> Add {onlyDispatchers ? 'Dispatcher' : 'Employee'}
        </button>
      </div>
      <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="text-left px-4 py-3 font-semibold">Name</th>
                <th className="text-left px-4 py-3 font-semibold">Role</th>
                <th className="text-left px-4 py-3 font-semibold">Branch</th>
                <th className="text-left px-4 py-3 font-semibold">Contact</th>
                <th className="text-right px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((emp) => (
                <tr key={emp.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-navy">{emp.name}</td>
                  <td className="px-4 py-3"><span className="px-2.5 py-0.5 rounded-full bg-navy-50 text-navy font-semibold">{emp.roleTitle}</span></td>
                  <td className="px-4 py-3 text-slate-600">{branches.find((b) => b.id === emp.branchId)?.name || 'HQ'}</td>
                  <td className="px-4 py-3 text-slate-600">{emp.email}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => deleteEmployee(emp.id)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Staff Member">
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input required className={inputClass} placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input required type="email" className={inputClass} placeholder="Work Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input required className={inputClass} placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <select className={inputClass} value={form.roleTitle} onChange={(e) => setForm({ ...form, roleTitle: e.target.value as Employee['roleTitle'] })}>
            <option>Dispatcher</option><option>Branch Manager</option><option>Hub Operator</option><option>Support Agent</option><option>Finance Officer</option><option>Admin</option>
          </select>
          <select className={`${inputClass} sm:col-span-2`} value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <button type="submit" className="sm:col-span-2 py-2.5 rounded-xl bg-brand-orange text-white text-sm font-bold">Add Staff</button>
        </form>
      </Modal>
    </div>
  );
}
