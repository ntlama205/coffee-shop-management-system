// Illustrated artwork for a menu item, drawn in SVG so it is sharp at any size,
// loads instantly and matches the brand colours.
// If staff add an image URL to a menu item, that photo is shown instead.

import { useState } from 'react';

const PALETTE = {
  Coffee: { bg: ['#f3e3cc', '#e7c9a1'], main: '#6b3f26', accent: '#d9a066' },
  Tea: { bg: ['#efe6cf', '#dccfa7'], main: '#8a5a2b', accent: '#7d8f5a' },
  'Cold Drinks': { bg: ['#e9e4d8', '#d2c6ad'], main: '#5b3a24', accent: '#c58a4a' },
  Pastries: { bg: ['#f6e6c9', '#ebcd97'], main: '#b8742f', accent: '#8c5422' },
  Food: { bg: ['#ece6d6', '#d9ccb0'], main: '#6e7d4f', accent: '#b8742f' }
};

// A tiny hash so every item gets slightly different background decoration.
function seedFrom(text = '') {
  return [...text].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 997, 7);
}

function Coffee({ c }) {
  return (
    <g>
      <ellipse cx="100" cy="114" rx="60" ry="9" fill="#fffaf2" opacity="0.9" />
      <path d="M150 74h6a13 13 0 0 1 0 26h-9" fill="none" stroke="#fffaf2" strokeWidth="7" strokeLinecap="round" />
      <path d="M56 64h92v14c0 24-20 36-46 36S56 102 56 78z" fill="#fffaf2" />
      <ellipse cx="102" cy="64" rx="46" ry="9" fill={c.main} />
      <path d="M102 60c-5-6-14-2-10 4l10 8 10-8c4-6-5-10-10-4z" fill={c.accent} opacity="0.9" />
      <path d="M86 46c-6-7 6-11 0-19M104 46c-6-7 6-11 0-19M122 46c-6-7 6-11 0-19" fill="none" stroke="#fffaf2" strokeWidth="3.5" strokeLinecap="round" opacity="0.75" />
    </g>
  );
}

function Tea({ c }) {
  return (
    <g>
      <ellipse cx="100" cy="114" rx="58" ry="9" fill="#fffaf2" opacity="0.9" />
      <path d="M147 76h5a12 12 0 0 1 0 24h-8" fill="none" stroke="#fffaf2" strokeWidth="6" strokeLinecap="round" />
      <path d="M58 62h90v18c0 22-20 34-45 34S58 102 58 80z" fill="#fffaf2" />
      <ellipse cx="103" cy="62" rx="45" ry="8" fill={c.main} />
      <path d="M128 62V30" stroke="#fffaf2" strokeWidth="2" />
      <rect x="119" y="18" width="18" height="16" rx="3" fill={c.accent} />
      <path d="M82 46c-5-6 5-9 0-16M100 46c-5-6 5-9 0-16" fill="none" stroke="#fffaf2" strokeWidth="3.5" strokeLinecap="round" opacity="0.75" />
    </g>
  );
}

function ColdDrink({ c }) {
  return (
    <g>
      <path d="M118 16l-10 40" stroke={c.accent} strokeWidth="6" strokeLinecap="round" />
      <path d="M70 40h60l-8 76a8 8 0 0 1-8 7H86a8 8 0 0 1-8-7z" fill="#fffaf2" opacity="0.95" />
      <path d="M74 62h52l-6 54a6 6 0 0 1-6 5H86a6 6 0 0 1-6-5z" fill={c.main} />
      <rect x="84" y="66" width="14" height="14" rx="3" fill="#fffaf2" opacity="0.45" transform="rotate(-12 91 73)" />
      <rect x="102" y="76" width="13" height="13" rx="3" fill="#fffaf2" opacity="0.35" transform="rotate(14 108 82)" />
      <path d="M78 62c16 6 30-6 48 0" fill="none" stroke={c.accent} strokeWidth="4" opacity="0.8" />
    </g>
  );
}

function Pastry({ c }) {
  return (
    <g>
      <ellipse cx="100" cy="112" rx="64" ry="9" fill="#fffaf2" opacity="0.9" />
      <g fill={c.main} stroke={c.accent} strokeWidth="2.5">
        <ellipse cx="52" cy="92" rx="16" ry="11" transform="rotate(-35 52 92)" />
        <ellipse cx="148" cy="92" rx="16" ry="11" transform="rotate(35 148 92)" />
        <ellipse cx="70" cy="76" rx="20" ry="16" transform="rotate(-20 70 76)" />
        <ellipse cx="130" cy="76" rx="20" ry="16" transform="rotate(20 130 76)" />
        <ellipse cx="100" cy="70" rx="24" ry="22" />
      </g>
      <path d="M84 56c10 6 22 6 32 0M64 70c4 8 10 12 16 12M136 70c-4 8-10 12-16 12" fill="none" stroke="#fff3dc" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
    </g>
  );
}

function Food({ c }) {
  return (
    <g>
      <ellipse cx="100" cy="104" rx="70" ry="20" fill="#fffaf2" />
      <ellipse cx="100" cy="102" rx="52" ry="13" fill="none" stroke="#eadbc8" strokeWidth="2" />
      <path d="M58 96l44-46 44 46z" fill="#e9c891" stroke={c.accent} strokeWidth="3" strokeLinejoin="round" />
      <path d="M66 90l36-38 36 38" fill="none" stroke={c.main} strokeWidth="6" strokeLinejoin="round" />
      <path d="M72 84l30-31 30 31" fill="none" stroke="#c0503b" strokeWidth="3" strokeLinejoin="round" opacity="0.8" />
    </g>
  );
}

const DRAWINGS = { Coffee, Tea, 'Cold Drinks': ColdDrink, Pastries: Pastry, Food };

export default function ProductArt({ item, className = '' }) {
  const [photoFailed, setPhotoFailed] = useState(false);

  if (item.imageUrl && !photoFailed) {
    return (
      <img
        className={`product-art product-art--photo ${className}`}
        src={item.imageUrl}
        alt={item.name}
        loading="lazy"
        onError={() => setPhotoFailed(true)}
      />
    );
  }

  const colours = PALETTE[item.category] || PALETTE.Coffee;
  const Drawing = DRAWINGS[item.category] || Coffee;
  const seed = seedFrom(item.name);
  const id = `art-${seed}-${item.category?.replace(/\W/g, '')}`;

  return (
    <svg className={`product-art ${className}`} viewBox="0 0 200 140" role="img" aria-label={`Illustration of ${item.name}`} preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={colours.bg[0]} />
          <stop offset="1" stopColor={colours.bg[1]} />
        </linearGradient>
      </defs>
      <rect width="200" height="140" fill={`url(#${id})`} />
      <circle cx={20 + (seed % 50)} cy={18 + (seed % 25)} r={26 + (seed % 14)} fill="#fffaf2" opacity="0.18" />
      <circle cx={150 + (seed % 40)} cy={110 - (seed % 30)} r={34 + (seed % 10)} fill="#fffaf2" opacity="0.14" />
      <Drawing c={colours} />
    </svg>
  );
}
