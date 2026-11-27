import type { Metadata } from 'next';
import '@fontsource-variable/manrope';
import './globals.css';
import { LogisticsProvider } from '@/context/LogisticsContext';
import { ToastContainer } from '@/components/ToastContainer';

export const metadata: Metadata = {
  title: 'Demo Logistics | Deliver Faster. Go Further.',
  description:
    'Demo Logistics & Delivery Management System — Book shipments, track parcels in real-time, and manage end-to-end fleet, dispatch, and direct delivery operations.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans bg-brand-bg text-navy antialiased min-h-screen overflow-x-hidden">
        <LogisticsProvider>
          {children}
          <ToastContainer />
        </LogisticsProvider>
      </body>
    </html>
  );
}
