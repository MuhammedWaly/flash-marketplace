import { useId } from 'react';

/**
 * FlashFlameTrail
 * Delicate, aerodynamic flame wisps and warm micro-embers trailing behind
 * the italic spine of "Flash" to evoke effortless speed without visual clutter.
 */
function FlashFlameTrail({ width = 26, height = 22, variant = 'default', className = '' }) {
  const uid = useId().replace(/:/g, '');
  const upperGradId = `flashWispUpper-${uid}`;
  const coreGradId = `flashWispCore-${uid}`;
  const lowerGradId = `flashWispLower-${uid}`;

  const baseAccent = variant === 'light' ? '#FB923C' : '#C44D26';
  const midFlame = variant === 'light' ? '#FDBA74' : '#EA580C';
  const tipFlame = variant === 'light' ? '#FEF08A' : '#F59E0B';

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 30 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`block shrink-0 pointer-events-none ${className}`.trim()}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={upperGradId} x1="29" y1="6" x2="3" y2="7" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={baseAccent} stopOpacity="0.82" />
          <stop offset="52%" stopColor={midFlame} stopOpacity="0.42" />
          <stop offset="100%" stopColor={tipFlame} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={coreGradId} x1="28" y1="12" x2="1" y2="13" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={baseAccent} stopOpacity="0.76" />
          <stop offset="48%" stopColor={midFlame} stopOpacity="0.38" />
          <stop offset="100%" stopColor={tipFlame} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={lowerGradId} x1="26" y1="18" x2="7" y2="19" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={baseAccent} stopOpacity="0.62" />
          <stop offset="55%" stopColor={midFlame} stopOpacity="0.26" />
          <stop offset="100%" stopColor={tipFlame} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Upper tapered flame wisp */}
      <path
        d="M29.2 4.6C23.4 4.2 15.8 4.8 4.2 6.8C12.6 7.0 20.4 7.3 28.4 8.2L29.2 4.6Z"
        fill={`url(#${upperGradId})`}
      />

      {/* Center aerodynamic flame wake */}
      <path
        d="M27.8 10.2C20.6 9.8 11.4 10.7 1.4 12.8C10.8 13.3 19.4 13.7 26.8 14.4L27.8 10.2Z"
        fill={`url(#${coreGradId})`}
      />

      {/* Lower subtle ember curl */}
      <path
        d="M26.2 16.3C20.8 16.2 14.4 16.9 7.6 18.6C13.8 18.9 19.8 19.1 25.4 19.5L26.2 16.3Z"
        fill={`url(#${lowerGradId})`}
      />

      {/* Subtle fading micro-embers */}
      <circle cx="5.4" cy="9.8" r="0.95" fill={midFlame} fillOpacity="0.42" />
      <circle cx="9.8" cy="15.8" r="0.75" fill={tipFlame} fillOpacity="0.34" />
    </svg>
  );
}

export function BrandLogo({
  size = 'md',
  variant = 'default',
  subtitle = '',
  showWordmark = true,
  className = '',
}) {
  const scaleConfig = {
    sm: { text: 'text-[20px]', trailW: 22, trailH: 18, pull: '-mr-1.5' },
    md: { text: 'text-[24px]', trailW: 27, trailH: 22, pull: '-mr-2' },
    lg: { text: 'text-[35px]', trailW: 38, trailH: 30, pull: '-mr-2.5' },
  };

  const cfg = scaleConfig[size] || scaleConfig.md;
  const subtitleColor = variant === 'light' ? 'text-white/75' : 'text-ink-muted';

  // Subtle warm glow on the trailing spine of "F", settling cleanly into crisp ink/white
  const wordmarkStyle =
    variant === 'light'
      ? {
          backgroundImage:
            'linear-gradient(90deg, #FDBA74 0%, #FFFFFF 24%, #FFFFFF 100%)',
        }
      : {
          backgroundImage:
            'linear-gradient(90deg, #C44D26 0%, #7C2D12 14%, #1A1816 28%, #1A1816 100%)',
        };

  return (
    <span className={`inline-flex items-center gap-2 leading-none select-none ${className}`.trim()}>
      <span
        dir="ltr"
        aria-label="Flash"
        className="inline-flex items-center leading-none transition-transform duration-200 group-hover:scale-[1.02]"
      >
        <FlashFlameTrail
          width={cfg.trailW}
          height={cfg.trailH}
          variant={variant}
          className={cfg.pull}
        />
        <span
          style={wordmarkStyle}
          className={`relative font-black italic tracking-tight leading-none bg-clip-text text-transparent pr-1 ${cfg.text}`}
        >
          {showWordmark ? 'Flash' : 'F'}
        </span>
      </span>

      {subtitle && (
        <span className={`text-[11px] font-semibold leading-none ${subtitleColor}`}>
          {subtitle}
        </span>
      )}
    </span>
  );
}
