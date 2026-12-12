import { useId } from 'react';

/**
 * FlashBurgerMark
 * Standalone brand icon: a crisp layered burger + electric lightning bolt on the left,
 * with its blazing fire tail streaming to the right so the flame tips kiss and scorch
 * the leading edge of the "Flash" wordmark.
 */
function FlashBurgerMark({ width = 46, height = 28, variant = 'default', className = '' }) {
  const uid = useId().replace(/:/g, '');
  const flameOuterId = `flashFlameOuter-${uid}`;
  const flameInnerId = `flashFlameInner-${uid}`;
  const topBunId = `flashTopBun-${uid}`;
  const bottomBunId = `flashBottomBun-${uid}`;
  const boltId = `flashBolt-${uid}`;

  const haloColor = variant === 'light' ? '#1A1816' : '#FFFFFF';

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 56 34"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`block shrink-0 ${className}`.trim()}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={flameOuterId} x1="30" y1="17" x2="55" y2="17" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#DC320A" />
          <stop offset="55%" stopColor="#FF7A00" />
          <stop offset="100%" stopColor="#FFD21F" />
        </linearGradient>
        <linearGradient id={flameInnerId} x1="32" y1="17" x2="49" y2="17" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF9E1B" />
          <stop offset="100%" stopColor="#FFF39E" />
        </linearGradient>
        <linearGradient id={topBunId} x1="19" y1="3" x2="19" y2="15" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFB54C" />
          <stop offset="100%" stopColor="#DE5B18" />
        </linearGradient>
        <linearGradient id={bottomBunId} x1="19" y1="26" x2="19" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F2842E" />
          <stop offset="100%" stopColor="#C74914" />
        </linearGradient>
        <linearGradient id={boltId} x1="23" y1="1" x2="14" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF8A8" />
          <stop offset="50%" stopColor="#FFD21F" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      {/* Blazing Fire Tail streaming right to kiss and scorch the wordmark */}
      <path
        d="M30.5 7.4C36.4 7.2 41.8 8.2 47.4 6.6C44.2 10.2 42.2 12.2 39.4 13.6C45.6 14.6 50.4 15.4 55.2 17.2C49.6 19.2 45.0 20.2 39.2 21.2C42.8 22.8 45.4 25.0 48.2 27.8C42.4 26.6 36.8 27.4 30.5 27.2V7.4Z"
        fill={`url(#${flameOuterId})`}
      />
      {/* Hot Inner Flame Core */}
      <path
        d="M31.5 12.0C36.2 12.2 40.8 13.8 46.2 17.2C41.2 20.2 36.4 21.8 31.5 22.2V12.0Z"
        fill={`url(#${flameInnerId})`}
        fillOpacity="0.9"
      />
      {/* Scorching Ember Sparks */}
      <path
        d="M46.5 10.2H52.8"
        stroke="#FF9E1B"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeOpacity="0.9"
      />
      <circle cx="51.2" cy="23.6" r="1.25" fill="#FFC812" fillOpacity="0.9" />

      {/* Top Brioche Bun (before the wordmark) */}
      <path
        d="M4.0 15.0C4.0 7.6 10.2 3.8 19.2 3.8C28.2 3.8 34.5 7.6 34.5 15.0H4.0Z"
        fill={`url(#${topBunId})`}
      />
      {/* Brioche Highlight */}
      <path
        d="M8.6 11.2C10.4 8.0 13.8 6.2 18.2 6.0"
        stroke="#FFF0C8"
        strokeOpacity="0.65"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Sesame Seeds */}
      <ellipse cx="12.2" cy="10.2" rx="1.35" ry="0.75" transform="rotate(-18 12.2 10.2)" fill="#FFFDF4" />
      <ellipse cx="18.8" cy="8.4" rx="1.35" ry="0.75" transform="rotate(6 18.8 8.4)" fill="#FFFDF4" />
      <ellipse cx="26.8" cy="10.8" rx="1.35" ry="0.75" transform="rotate(20 26.8 10.8)" fill="#FFFDF4" />

      {/* Crisp Green Lettuce Wave */}
      <path
        d="M3.2 17.5C5.6 15.8 8.0 19.2 10.4 17.5C12.8 15.8 15.2 19.2 17.6 17.5C20.0 15.8 22.4 19.2 24.8 17.5C27.2 15.8 29.6 19.2 32.0 17.5C33.4 16.5 34.4 16.9 35.2 17.7"
        stroke="#2EB84C"
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      {/* Seared Beef Patty */}
      <rect x="3.4" y="19.8" width="31.8" height="5.2" rx="2.6" fill="#52200D" />

      {/* Melted Cheddar Cheese Drip */}
      <path
        d="M8.8 19.8H18.6L14.2 24.4C13.8 24.8 13.1 24.8 12.7 24.4L8.8 19.8Z"
        fill="#FFD000"
      />
      <path
        d="M25.0 19.8H30.8L28.4 22.8C28.1 23.1 27.6 23.1 27.3 22.8L25.0 19.8Z"
        fill="#FFC107"
      />

      {/* Toasted Bottom Bun */}
      <path
        d="M4.8 26.6H33.8V28.0C33.8 30.4 31.4 32.0 28.0 32.0H10.6C7.2 32.0 4.8 30.4 4.8 28.0V26.6Z"
        fill={`url(#${bottomBunId})`}
      />

      {/* Cutout Halo behind Lightning Bolt */}
      <path
        d="M24.2 1.4L15.8 16.2H21.0L16.6 32.6L26.4 14.8H21.2L24.2 1.4Z"
        stroke={haloColor}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Electric Gold Lightning Bolt */}
      <path
        d="M24.2 1.4L15.8 16.2H21.0L16.6 32.6L26.4 14.8H21.2L24.2 1.4Z"
        fill={`url(#${boltId})`}
        stroke="#9A3412"
        strokeWidth="0.7"
        strokeLinejoin="round"
      />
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
    sm: { text: 'text-[19px]', w: 40, h: 24, soloW: 36, soloH: 22, overlap: '-ml-1' },
    md: { text: 'text-[23px]', w: 46, h: 28, soloW: 42, soloH: 26, overlap: '-ml-1.5' },
    lg: { text: 'text-[34px]', w: 60, h: 36, soloW: 52, soloH: 32, overlap: '-ml-2' },
  };

  const cfg = scaleConfig[size] || scaleConfig.md;
  const subtitleColor = variant === 'light' ? 'text-white/75' : 'text-ink-muted';

  // Leading edge of "Flash" glows with a fiery scorched gradient where the flame touches it
  const wordmarkStyle =
    variant === 'light'
      ? {
          backgroundImage: 'linear-gradient(90deg, #FFD21F 0%, #FF7A00 18%, #FFFFFF 42%, #FFFFFF 100%)',
        }
      : {
          backgroundImage: 'linear-gradient(90deg, #FF7A00 0%, #DC320A 20%, #1C1917 44%, #1C1917 100%)',
        };

  if (!showWordmark) {
    return (
      <span className={`inline-flex items-center justify-center leading-none select-none ${className}`.trim()}>
        <FlashBurgerMark width={cfg.soloW} height={cfg.soloH} variant={variant} />
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2 leading-none select-none ${className}`.trim()}>
      <span
        dir="ltr"
        aria-label="Flash"
        className="inline-flex items-center leading-none transition-transform duration-200 group-hover:scale-[1.02]"
      >
        <FlashBurgerMark width={cfg.w} height={cfg.h} variant={variant} className="relative z-10" />
        <span
          style={wordmarkStyle}
          className={`relative font-black italic tracking-tight leading-none translate-y-[1px] bg-clip-text text-transparent pr-1 ${cfg.overlap} ${cfg.text}`}
        >
          Flash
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
