import React from 'react';

export function BrandMark({ size = 40, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <rect width="64" height="64" rx="16" fill="#1f4e3b" />
      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        rx="13"
        stroke="#a7c957"
        strokeOpacity="0.35"
        strokeWidth="1.5"
      />
      <path
        d="M32 13C25.5 21 23 29.5 23 36.5C23 42.2 27 47 32 49C37 47 41 42.2 41 36.5C41 29.5 38.5 21 32 13Z"
        fill="#a7c957"
      />
      <path
        d="M14 27C21.5 27.2 27.5 31.8 29.8 38.8C30.4 40.8 30.6 43 30.2 45.2C23.5 44.2 17.4 39.5 15 32.5C14.3 30.6 14 28.8 14 27Z"
        fill="#fcfaf8"
        fillOpacity="0.94"
      />
      <path
        d="M50 27C42.5 27.2 36.5 31.8 34.2 38.8C33.6 40.8 33.4 43 33.8 45.2C40.5 44.2 46.6 39.5 49 32.5C49.7 30.6 50 28.8 50 27Z"
        fill="#fcfaf8"
        fillOpacity="0.94"
      />
      <path d="M32 21V51" stroke="#1f4e3b" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="32" cy="51.5" r="2.8" fill="#d4a373" />
    </svg>
  );
}

export default function BrandLogo({ compact = false }) {
  if (compact) {
    return (
      <div className="inline-flex items-center gap-2.5">
        <BrandMark size={34} className="shrink-0" />
        <div className="flex flex-col leading-none">
          <span className="text-[#1f4e3b] text-lg font-bold tracking-tight">Baali</span>
          <span className="text-[#d4a373] text-[11px] font-semibold tracking-widest uppercase">
            Ayurveda
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-2 sm:gap-2.5 min-w-0">
      <BrandMark size={42} className="w-9 h-9 sm:w-[42px] sm:h-[42px] shrink-0 shadow-xs rounded-xl" />
      <div className="flex flex-col min-w-0">
        <div className="flex items-baseline gap-1 sm:gap-1.5 leading-none">
          <span className="text-xl sm:text-2xl lg:text-3xl font-bold text-[#1f4e3b] tracking-tight">
            Baali
          </span>
          <span className="text-[#d4a373] text-xs sm:text-sm font-semibold tracking-wider uppercase">
            Ayurveda
          </span>
        </div>
        <span className="text-[8px] sm:text-[9px] text-gray-500 tracking-wider sm:tracking-widest mt-1 truncate">
          शुद्ध आयुर्वेद | स्वस्थ जीवन
        </span>
      </div>
    </div>
  );
}
