import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  darkText?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Exclusive geometric "AT" lightning-integrated emblem for NGUYỄN ANH TUẤN MOTORS.
 * Designed to stand completely on its own without text (favicon, badge, wheel hub, 3D crown).
 */
export const ATEmblemSvg: React.FC<{ className?: string }> = ({ className = 'h-8 w-8' }) => (
  <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="AT Motors Logo">
    <defs>
      <linearGradient id="at-silver" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="55%" stopColor="#CBD5E1" />
        <stop offset="100%" stopColor="#64748B" />
      </linearGradient>
      <linearGradient id="at-electric" x1="12" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#00E5FF" />
        <stop offset="100%" stopColor="#0284C7" />
      </linearGradient>
    </defs>
    {/* Shielded aerodynamic hexagon frame */}
    <path
      d="M32 4L56 16V40L32 60L8 40V16L32 4Z"
      stroke="url(#at-electric)"
      strokeWidth="2.4"
      fill="#090D14"
    />
    {/* Subtle champagne gold top chevron */}
    <path d="M16 18L32 10L48 18" stroke="#D4AF37" strokeWidth="1.5" strokeLinecap="round" opacity="0.9" />
    {/* Unified monolithic "A" + "T" with electric speed slash */}
    <path
      d="M15 44L27 18H31L21 44H15Z"
      fill="url(#at-silver)"
    />
    <path
      d="M30 18H50L47.5 23.5H40.5L32.8 44H26.6L34.3 23.5H27.8L30 18Z"
      fill="url(#at-electric)"
    />
    {/* High-voltage electric lightning bar uniting A and T */}
    <path
      d="M18 35.5H36L31 29.5H42L27 38.5H18V35.5Z"
      fill="#D4AF37"
    />
  </svg>
);

export const BrandLogo: React.FC<BrandLogoProps> = ({
  compact = false,
  darkText = false,
  size = 'md'
}) => {
  const iconBox =
    size === 'lg' ? 'h-14 w-14' : size === 'sm' ? 'h-9 w-9' : 'h-11 w-11';
  const svgSize =
    size === 'lg' ? 'h-10 w-10' : size === 'sm' ? 'h-6 w-6' : 'h-8 w-8';

  return (
    <div className="flex items-center gap-3 select-none">
      <div
        className={`relative flex ${iconBox} shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#142033] via-[#090D14] to-[#05080F] border border-cyan-400/50 shadow-[0_0_18px_rgba(0,212,255,0.22)]`}
      >
        <ATEmblemSvg className={svgSize} />
      </div>
      {!compact && (
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span
              className={`truncate text-xs sm:text-sm font-extrabold tracking-wider ${
                darkText ? 'text-[#0B1730]' : 'text-white'
              }`}
            >
              NGUYỄN ANH TUẤN
            </span>
            <span className="rounded bg-[#00D4FF]/15 px-1.5 py-0.5 text-[9px] font-black tracking-widest text-[#38E8FF] border border-[#00D4FF]/40">
              MOTORS
            </span>
          </div>
          <p className="truncate text-[10px] font-semibold tracking-[0.14em] text-[#D4AF37]">
            DRIVE THE FUTURE · 100% EV
          </p>
        </div>
      )}
    </div>
  );
};
