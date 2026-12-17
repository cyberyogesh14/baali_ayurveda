import React from 'react';

export const BRAND_LOGO_URL = 'https://ik.imagekit.io/cyberyogesh14/BAALI.PNG';

export function BrandMark({ size = 40, className = '' }) {
  return (
    <img
      src={BRAND_LOGO_URL}
      alt="Baali Ayurveda"
      width={size}
      height={size}
      className={`object-contain ${className}`}
    />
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
