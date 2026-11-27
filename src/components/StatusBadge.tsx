'use client';

import React from 'react';
import { PaymentStatus, ShipmentStatus } from '@/types/logistics';
import { getPaymentColor, getStatusColor } from '@/lib/utils';

export function StatusBadge({ status }: { status: ShipmentStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${getStatusColor(
        status
      )}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
      {status}
    </span>
  );
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${getPaymentColor(
        status
      )}`}
    >
      {status}
    </span>
  );
}
