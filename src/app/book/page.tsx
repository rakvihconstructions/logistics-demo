'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { PublicNavbar } from '@/components/PublicNavbar';
import { PublicFooter } from '@/components/PublicFooter';
import { BookingWizard } from '@/components/BookingWizard';
import { ServiceType } from '@/types/logistics';
import { useLogistics } from '@/context/LogisticsContext';

function BookContent() {
  const searchParams = useSearchParams();
  const { hydrated } = useLogistics();
  const svc = searchParams.get('service') as ServiceType | null;
  const validServices: ServiceType[] = [
    'Domestic Courier',
    'Express Delivery',
    'Business Shipping',
    'Bulk Delivery',
  ];
  const defaultService: ServiceType =
    svc && validServices.includes(svc) ? svc : 'Express Delivery';

  // Wait for the saved session to load so the form matches between server and
  // browser (avoids a hydration error) and sender details prefill from the user.
  if (!hydrated) {
    return <div className="flex-1 p-10 text-center text-sm text-slate-500">Loading booking form...</div>;
  }

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <BookingWizard defaultService={defaultService} />
    </main>
  );
}

export default function BookShipmentPage() {
  return (
    <div className="min-h-screen flex flex-col bg-brand-bg">
      <PublicNavbar />
      <section className="bg-navy-900 text-white py-7 sm:py-9 dotted-map-bg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="inline-block px-3.5 py-1 rounded-full bg-brand-orange text-white text-xs font-bold">
            Online Booking
          </span>
          <h1 className="mt-2.5 text-3xl sm:text-4xl font-extrabold">Book a Shipment</h1>
          <p className="mt-2 text-slate-300 text-sm sm:text-base max-w-2xl">
            Schedule doorstep pickup, calculate instant shipping charges, complete a simulated demo payment, and generate your live tracking number.
          </p>
        </div>
      </section>
      <Suspense fallback={<div className="p-10 text-center text-sm text-slate-500">Loading booking form...</div>}>
        <BookContent />
      </Suspense>
      <PublicFooter />
    </div>
  );
}
