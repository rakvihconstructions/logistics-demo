'use client';

import React, { useState } from 'react';
import { Mail, Phone, MapPin, Clock, Send, CheckCircle2 } from 'lucide-react';
import { PublicNavbar } from '@/components/PublicNavbar';
import { PublicFooter } from '@/components/PublicFooter';
import { useLogistics } from '@/context/LogisticsContext';

export default function ContactPage() {
  const { settings, currentUser, createSupportTicket } = useLogistics();
  const [name, setName] = useState(currentUser?.name || '');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<'General Inquiry' | 'Delivery Delay' | 'Damaged Parcel' | 'Billing / Invoice' | 'Address Change'>('General Inquiry');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !subject.trim() || !message.trim()) return;
    createSupportTicket({
      customerId: currentUser?.id || 'guest',
      customerName: name.trim(),
      trackingNumber: trackingNumber.trim() || undefined,
      subject: subject.trim(),
      category,
      message: message.trim(),
      priority: category === 'Damaged Parcel' || category === 'Delivery Delay' ? 'High' : 'Medium',
    });
    setSubmitted(true);
    setSubject('');
    setMessage('');
    setTrackingNumber('');
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-navy focus:outline-none focus:ring-2 focus:ring-brand-orange/30 focus:border-brand-orange';

  return (
    <div className="min-h-screen flex flex-col bg-brand-bg">
      <PublicNavbar />

      <section className="bg-navy-900 text-white py-8 sm:py-9 dotted-map-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="inline-block px-3.5 py-1 rounded-full bg-brand-orange text-white text-xs font-bold">
            24/7 Support Desk
          </span>
          <h1 className="mt-2.5 text-3xl sm:text-4xl font-extrabold">Contact Demo Logistics</h1>
          <p className="mt-2 text-slate-300 text-sm sm:text-base max-w-2xl">
            Have a question about a shipment, business account, or bulk freight? Submit an inquiry below — our operations support team will assist you right away.
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-card space-y-4">
            <h2 className="text-lg font-bold text-navy">Direct Channels</h2>
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-brand-orange-light text-brand-orange"><Phone className="w-5 h-5" /></div>
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">Customer Helpline</p>
                <p className="text-sm font-bold text-navy">{settings.supportPhone}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-brand-orange-light text-brand-orange"><Mail className="w-5 h-5" /></div>
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">Email Support</p>
                <p className="text-sm font-bold text-navy">{settings.supportEmail}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-brand-orange-light text-brand-orange"><MapPin className="w-5 h-5" /></div>
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">Headquarters</p>
                <p className="text-sm text-navy">{settings.headquarters}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-brand-orange-light text-brand-orange"><Clock className="w-5 h-5" /></div>
              <div>
                <p className="text-xs font-bold uppercase text-slate-400">Operations Hours</p>
                <p className="text-sm text-navy">24/7 Tracking &amp; Dispatch • Mon–Sat 8 AM–8 PM Branches</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-card">
          {submitted ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
              <h2 className="mt-3 text-xl font-bold text-navy">Inquiry Received!</h2>
              <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
                Your support ticket has been logged with the Demo Logistics support team. Our operations desk will review and reply to it shortly.
              </p>
              <button
                onClick={() => setSubmitted(false)}
                className="mt-5 px-5 py-2.5 rounded-xl bg-brand-orange text-white text-sm font-semibold hover:bg-brand-orange-hover transition"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="text-xl font-bold text-navy">Send a Message or Support Request</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Your Name *</label>
                  <input required className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Tracking Number (Optional)</label>
                  <input className={inputClass} value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} placeholder="SLX-2026-..." />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
                  <select className={inputClass} value={category} onChange={(e) => setCategory(e.target.value as typeof category)}>
                    <option>General Inquiry</option>
                    <option>Delivery Delay</option>
                    <option>Damaged Parcel</option>
                    <option>Billing / Invoice</option>
                    <option>Address Change</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Subject *</label>
                  <input required className={inputClass} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Brief summary" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Message *</label>
                <textarea required rows={4} className={inputClass} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Describe how we can help..." />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-sm font-bold transition"
              >
                <Send className="w-4 h-4" />
                Submit Support Ticket
              </button>
            </form>
          )}
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
