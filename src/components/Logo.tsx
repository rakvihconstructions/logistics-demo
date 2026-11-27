'use client';

import React from 'react';

interface LogoProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
  className?: string;
}

export function Logo({ variant = 'light', compact = false, className = '' }: LogoProps) {
  const isLightText = variant === 'light';
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={compact ? 32 : 38}
        height={compact ? 32 : 38}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        {/* Top isometric face */}
        <path d="M24 4L42 14.2L24 24.4L6 14.2L24 4Z" fill="#F28C28" />
        {/* Left face */}
        <path d="M6 16.5L22.5 25.9V44L6 34.6V16.5Z" fill={isLightText ? '#FFFFFF' : '#101F36'} />
        {/* Right face */}
        <path d="M42 16.5L25.5 25.9V44L42 34.6V16.5Z" fill="#F28C28" />
        {/* Stylized ribbon / arrow cut */}
        <path
          d="M15 11.2L32 20.8V28.5L28 26.2V22.8L11.5 13.4L15 11.2Z"
          fill={isLightText ? '#101F36' : '#FFFFFF'}
        />
        <path
          d="M12 24.5L19 28.5V35.5L12 31.5V24.5Z"
          fill="#F28C28"
        />
      </svg>
      <div className="leading-none">
        <div
          className={`font-extrabold tracking-tight ${compact ? 'text-lg' : 'text-[22px]'} ${
            isLightText ? 'text-white' : 'text-navy'
          }`}
        >
          Demo <span className="text-brand-orange">Logistics</span>
        </div>
        {!compact && (
          <div
            className={`text-[10px] font-medium tracking-wide mt-0.5 ${
              isLightText ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            Deliver Faster. Go Further.
          </div>
        )}
      </div>
    </div>
  );
}
