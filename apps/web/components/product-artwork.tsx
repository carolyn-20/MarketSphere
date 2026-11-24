import { useId } from 'react';

type ArtworkKind = 'headphones' | 'bag' | 'lamp' | 'notebook' | 'shoe' | 'object';

const palettes = [
  { background: '#f5e6dc', halo: '#f2c8a9', main: '#c86b45', shadow: '#784238', detail: '#fff5e9' },
  { background: '#e5eee8', halo: '#c5dfd0', main: '#4d806a', shadow: '#315747', detail: '#f6fbf7' },
  { background: '#e6eafb', halo: '#cbd3f4', main: '#5269bd', shadow: '#344078', detail: '#f6f7ff' },
  { background: '#f1e9f4', halo: '#dfc8e9', main: '#9968a8', shadow: '#604270', detail: '#fcf7ff' },
  { background: '#f3edda', halo: '#e9d99d', main: '#b28a37', shadow: '#705521', detail: '#fffbed' },
];

export function getProductArtworkKind(name: string, category = ''): ArtworkKind {
  const text = `${name} ${category}`.toLowerCase();
  if (/headphone|headset|earbud|audio/.test(text)) return 'headphones';
  if (/tote|bag|backpack|purse/.test(text)) return 'bag';
  if (/lamp|light|lantern/.test(text)) return 'lamp';
  if (/notebook|journal|book|planner/.test(text)) return 'notebook';
  if (/shoe|sneaker|boot|footwear/.test(text)) return 'shoe';
  if (/electronics/.test(text)) return 'headphones';
  if (/accessories/.test(text)) return 'bag';
  if (/home/.test(text)) return 'lamp';
  if (/stationery/.test(text)) return 'notebook';
  return 'object';
}

function getPaletteIndex(name: string, category: string) {
  const text = `${name} ${category}`.toLowerCase();
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  return hash % palettes.length;
}

export function ProductArtwork({ name, category = '', className = '' }: { name: string; category?: string; className?: string }) {
  const kind = getProductArtworkKind(name, category);
  const palette = palettes[getPaletteIndex(name, category)];
  const id = useId().replace(/:/g, '');
  const gradientId = `artwork-gradient-${id}`;

  return (
    <svg
      className={`product-artwork${className ? ` ${className}` : ''}`}
      viewBox="0 0 480 320"
      role="img"
      aria-label={`${name} product image`}
      data-artwork-kind={kind}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor={palette.detail} />
          <stop offset="1" stopColor={palette.background} />
        </linearGradient>
      </defs>
      <rect width="480" height="320" rx="24" fill={`url(#${gradientId})`} />
      <circle cx="370" cy="76" r="52" fill={palette.halo} opacity=".55" />
      <circle cx="98" cy="252" r="36" fill={palette.halo} opacity=".4" />
      <path d="M30 245c78-30 139 19 218-1s133-15 202 3" fill="none" stroke={palette.detail} strokeWidth="3" opacity=".8" />
      <ellipse cx="240" cy="258" rx="104" ry="15" fill={palette.shadow} opacity=".14" />

      {kind === 'headphones' && (
        <g>
          <path d="M171 164v-24a69 69 0 0 1 138 0v24" fill="none" stroke={palette.shadow} strokeWidth="20" strokeLinecap="round" />
          <rect x="153" y="151" width="46" height="88" rx="19" fill={palette.main} />
          <rect x="281" y="151" width="46" height="88" rx="19" fill={palette.main} />
          <rect x="163" y="163" width="24" height="63" rx="12" fill={palette.detail} opacity=".8" />
          <rect x="293" y="163" width="24" height="63" rx="12" fill={palette.detail} opacity=".8" />
          <path d="M181 145a59 59 0 0 1 118 0" fill="none" stroke={palette.main} strokeWidth="7" strokeLinecap="round" />
        </g>
      )}

      {kind === 'bag' && (
        <g>
          <path d="M185 133v-17a55 55 0 0 1 110 0v17" fill="none" stroke={palette.shadow} strokeWidth="12" strokeLinecap="round" />
          <path d="M157 135h166l-13 111a15 15 0 0 1-15 13h-110a15 15 0 0 1-15-13z" fill={palette.main} />
          <path d="M174 151h132l-9 87H184z" fill={palette.detail} opacity=".24" />
          <path d="M240 157v91" stroke={palette.shadow} strokeWidth="3" opacity=".35" />
          <path d="M193 168h28" stroke={palette.detail} strokeWidth="5" strokeLinecap="round" opacity=".8" />
        </g>
      )}

      {kind === 'lamp' && (
        <g>
          <path d="m181 143 28-57h79l30 57z" fill={palette.main} />
          <path d="M205 94h60l15 33h-91z" fill={palette.detail} opacity=".4" />
          <path d="M241 144v66m0-45 38-25" fill="none" stroke={palette.shadow} strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M205 218h72" stroke={palette.shadow} strokeWidth="14" strokeLinecap="round" />
          <path d="m169 153 17 10m-29 12 20 4m144-26-17 10m29 12-20 4" stroke={palette.main} strokeWidth="4" strokeLinecap="round" opacity=".55" />
        </g>
      )}

      {kind === 'notebook' && (
        <g transform="rotate(-7 240 165)">
          <rect x="170" y="76" width="145" height="182" rx="12" fill={palette.shadow} opacity=".18" />
          <rect x="160" y="67" width="145" height="182" rx="12" fill={palette.main} />
          <rect x="177" y="82" width="112" height="151" rx="5" fill={palette.detail} opacity=".2" />
          <path d="M190 125h82m-82 19h82m-82 19h62" stroke={palette.detail} strokeWidth="5" strokeLinecap="round" opacity=".85" />
          <path d="M181 72v172" stroke={palette.shadow} strokeWidth="5" opacity=".55" />
          <circle cx="181" cy="103" r="3" fill={palette.detail} />
          <circle cx="181" cy="133" r="3" fill={palette.detail} />
          <circle cx="181" cy="163" r="3" fill={palette.detail} />
          <circle cx="181" cy="193" r="3" fill={palette.detail} />
        </g>
      )}

      {kind === 'shoe' && (
        <g>
          <path d="M151 190c34-3 51-24 63-53l36 12c12 28 31 43 66 49 13 2 22 13 22 26v14H144v-22c0-14 3-24 7-26z" fill={palette.main} />
          <path d="M151 219c61 9 124 7 186-1v20H144v-13z" fill={palette.detail} />
          <path d="m217 157 33 11m-40 5 31 11m-38 4 29 10" stroke={palette.detail} strokeWidth="5" strokeLinecap="round" />
          <path d="M144 241h194" stroke={palette.shadow} strokeWidth="5" strokeLinecap="round" opacity=".55" />
        </g>
      )}

      {kind === 'object' && (
        <g>
          <path d="m180 124 60-37 60 37v100H180z" fill={palette.main} />
          <path d="m180 124 60 31 60-31-60-37z" fill={palette.detail} opacity=".52" />
          <path d="M240 155v69" stroke={palette.shadow} strokeWidth="4" opacity=".45" />
          <path d="M210 181h20m40 0h20" stroke={palette.detail} strokeWidth="6" strokeLinecap="round" opacity=".8" />
        </g>
      )}
      <path d="m98 69 4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill={palette.main} opacity=".55" />
      <path d="m373 206 3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill={palette.main} opacity=".45" />
    </svg>
  );
}
