import { ShipmentStatus, PaymentStatus } from '@/types/logistics';

export function formatCurrency(amount: number, symbol = '₹'): string {
  return `${symbol}${amount.toLocaleString('en-IN')}`;
}

export function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function getStatusColor(status: ShipmentStatus): string {
  switch (status) {
    case 'Delivered':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Out for Delivery':
      return 'bg-orange-50 text-orange-700 border-orange-200';
    case 'Picked Up':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'Booking Confirmed':
    case 'Pickup Scheduled':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'Delivery Failed':
    case 'Cancelled':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'Return to Sender':
    case 'On Hold':
      return 'bg-slate-100 text-slate-700 border-slate-300';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function getPaymentColor(status: PaymentStatus): string {
  switch (status) {
    case 'Paid':
    case 'COD Collected':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Pending':
    case 'COD Pending':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'Refunded':
      return 'bg-slate-100 text-slate-700 border-slate-300';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export const SHIPMENT_STAGES: ShipmentStatus[] = [
  'Booking Confirmed',
  'Pickup Scheduled',
  'Picked Up',
  'Out for Delivery',
  'Delivered',
];

export function getStageIndex(status: ShipmentStatus): number {
  const idx = SHIPMENT_STAGES.indexOf(status);
  return idx === -1 ? 0 : idx;
}
