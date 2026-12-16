import React from 'react';

/**
 * Custom 3D-style glossy boutique logo for RR FASHIONS
 */
export function RRLogo({ size = 'md' }) {
  const dims =
    size === 'sm'
      ? 'w-8 h-8 text-xs rounded-xl'
      : size === 'lg'
      ? 'w-12 h-12 text-lg rounded-2xl'
      : 'w-10 h-10 text-sm rounded-xl';

  return (
    <div
      className={`${dims} relative shrink-0 flex items-center justify-center font-display font-bold text-white select-none`}
      style={{
        background: 'linear-gradient(135deg, #9C3D63 0%, #6D2140 55%, #4A142B 100%)',
        boxShadow:
          '0 6px 14px -3px rgba(122, 46, 77, 0.45), inset 0 1.5px 1px rgba(255, 255, 255, 0.45), inset 0 -2px 3px rgba(0, 0, 0, 0.25)',
      }}
    >
      {/* Subtle 3D glossy highlight */}
      <span
        className="pointer-events-none absolute inset-x-1 top-1 h-1/3 rounded-lg opacity-35"
        style={{
          background: 'linear-gradient(180deg, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 100%)',
        }}
      />
      <span className="relative tracking-tight drop-shadow-xs">RR</span>
      {/* Rose-gold diamond dot */}
      <span
        className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white"
        style={{
          background: 'linear-gradient(135deg, #F6D38C 0%, #D49B6A 100%)',
        }}
      />
    </div>
  );
}

/**
 * Reusable 3D glossy icon tile for KPIs & section headers
 */
const TONE_STYLES = {
  plum: {
    bg: 'linear-gradient(135deg, #A3436A 0%, #7A2E4D 100%)',
    shadow: '0 8px 16px -4px rgba(122, 46, 77, 0.38)',
  },
  emerald: {
    bg: 'linear-gradient(135deg, #34D399 0%, #059669 100%)',
    shadow: '0 8px 16px -4px rgba(5, 150, 105, 0.35)',
  },
  amber: {
    bg: 'linear-gradient(135deg, #FBBF24 0%, #D97706 100%)',
    shadow: '0 8px 16px -4px rgba(217, 119, 6, 0.35)',
  },
  purple: {
    bg: 'linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)',
    shadow: '0 8px 16px -4px rgba(124, 58, 237, 0.35)',
  },
  rose: {
    bg: 'linear-gradient(135deg, #FB7185 0%, #E11D48 100%)',
    shadow: '0 8px 16px -4px rgba(225, 29, 72, 0.35)',
  },
  sky: {
    bg: 'linear-gradient(135deg, #38BDF8 0%, #0284C7 100%)',
    shadow: '0 8px 16px -4px rgba(2, 132, 199, 0.35)',
  },
};

export function Icon3D({ icon: Icon, tone = 'plum', size = 'md' }) {
  const style = TONE_STYLES[tone] || TONE_STYLES.plum;
  const dims = size === 'sm' ? 'w-9 h-9 rounded-xl' : 'w-11 h-11 rounded-2xl';
  const iconSize = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';

  return (
    <div
      className={`${dims} relative shrink-0 flex items-center justify-center text-white`}
      style={{
        background: style.bg,
        boxShadow: `${style.shadow}, inset 0 1.5px 1px rgba(255,255,255,0.45), inset 0 -2px 3px rgba(0,0,0,0.18)`,
      }}
    >
      <Icon className={`${iconSize} drop-shadow-xs`} />
    </div>
  );
}

/**
 * 3D-style category visual badges for instant recognition
 */
export const CATEGORY_ICONS = {
  Earrings: { emoji: '✨', bg: 'from-amber-100 to-amber-200/80' },
  'Hair Accessories': { emoji: '🎀', bg: 'from-pink-100 to-rose-200/80' },
  Dresses: { emoji: '👗', bg: 'from-rose-100 to-pink-200/80' },
  Sarees: { emoji: '🥻', bg: 'from-purple-100 to-fuchsia-200/80' },
  'Ladies Clothing': { emoji: '👚', bg: 'from-fuchsia-100 to-pink-200/80' },
  Cosmetics: { emoji: '💄', bg: 'from-red-100 to-rose-200/80' },
  Jewellery: { emoji: '💎', bg: 'from-yellow-100 to-amber-200/80' },
  Handbags: { emoji: '👜', bg: 'from-stone-200 to-amber-100/80' },
  Bangles: { emoji: '⭕', bg: 'from-orange-100 to-amber-200/80' },
  Stationery: { emoji: '📓', bg: 'from-sky-100 to-blue-200/80' },
  Sanitary: { emoji: '🧴', bg: 'from-teal-100 to-emerald-200/80' },
};

export function CategoryIcon3D({ category, size = 'md' }) {
  const meta = CATEGORY_ICONS[category] || { emoji: '🛍️', bg: 'from-rose-100 to-pink-200/80' };
  const dims =
    size === 'sm' ? 'w-7 h-7 text-sm rounded-lg' : 'w-10 h-10 text-lg rounded-xl';

  return (
    <div
      className={`${dims} shrink-0 bg-gradient-to-br ${meta.bg} flex items-center justify-center select-none`}
      style={{
        boxShadow:
          '0 4px 10px -2px rgba(42, 31, 36, 0.12), inset 0 1.5px 1px rgba(255, 255, 255, 0.85), inset 0 -1.5px 2px rgba(0, 0, 0, 0.08)',
      }}
    >
      <span className="drop-shadow-xs">{meta.emoji}</span>
    </div>
  );
}
