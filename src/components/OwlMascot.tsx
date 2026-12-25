import { useId } from 'react';
import type { CountryJersey } from '../data/countryJerseys';
import { getCountryJersey } from '../data/countryJerseys';
import type { HatId, OutfitId, ThemeId } from '../utils/skins';

interface OwlMascotProps {
  hatId: HatId;
  outfitId: OutfitId;
  themeId?: ThemeId;
  countryCode?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES = {
  xs: 'h-10 w-10',
  sm: 'h-16 w-16',
  md: 'h-28 w-28',
  lg: 'h-48 w-48',
  xl: 'h-56 w-56',
} as const;

export function getFlagUrl(code: string): string {
  return `${import.meta.env.BASE_URL}flags/${code.toLowerCase()}.svg`;
}

export function CountryFlag({
  code,
  name,
  className = 'h-3.5 w-5',
}: {
  code: string;
  name?: string;
  className?: string;
}) {
  return (
    <img
      src={getFlagUrl(code)}
      alt={name ? `${name} bayrağı` : ''}
      loading="lazy"
      className={`${className} shrink-0 rounded-[2px] border border-white/15 object-cover`}
    />
  );
}

export function JerseySwatch({
  jersey,
  champion = false,
  className = 'h-12 w-12',
}: {
  jersey: CountryJersey;
  champion?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const clipId = `js-${uid}`;
  const flagClipId = `jf-${uid}`;
  const [c1, c2, c3] = jersey.colors;
  const trimColor = champion ? '#FACC15' : c3;

  return (
    <svg viewBox="0 0 64 64" className={`${className} shrink-0`} aria-hidden="true">
      <defs>
        <clipPath id={clipId}>
          <path d="M18 12 L26 10 Q32 16 38 10 L46 12 L58 22 L51 32 L45 28 L45 56 L19 56 L19 28 L13 32 L6 22 Z" />
        </clipPath>
        <clipPath id={flagClipId}>
          <circle cx="38" cy="29" r="5.5" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="64" height="64" fill={c1} />
        {jersey.pattern === 'vertical' && (
          <>
            <rect x="10" y="0" width="5.5" height="64" fill={c2} />
            <rect x="21" y="0" width="5.5" height="64" fill={c2} />
            <rect x="33" y="0" width="5.5" height="64" fill={c2} />
            <rect x="44" y="0" width="5.5" height="64" fill={c2} />
          </>
        )}
        {jersey.pattern === 'hoops' && (
          <>
            <rect x="0" y="20" width="64" height="8" fill={c2} />
            <rect x="0" y="34" width="64" height="8" fill={c2} />
            <rect x="0" y="48" width="64" height="8" fill={trimColor} />
          </>
        )}
        {jersey.pattern === 'sash' && (
          <>
            <polygon points="8,10 24,10 56,56 40,56" fill={c2} />
            <polygon points="22,10 27,10 59,56 54,56" fill={trimColor} />
          </>
        )}
        {jersey.pattern === 'halves' && (
          <>
            <rect x="32" y="0" width="32" height="64" fill={c2} />
            <rect x="29" y="0" width="6" height="64" fill={trimColor} />
          </>
        )}
        {jersey.pattern === 'solid-trim' && (
          <>
            <rect x="29" y="0" width="6" height="64" fill={c2} />
            <rect x="0" y="26" width="64" height="6" fill={c2} />
          </>
        )}
        {/* Subtle depth shadow under collar & hem */}
        <rect x="0" y="49" width="64" height="8" fill="rgba(0,0,0,0.16)" />
        {/* Collar & sleeve cuffs */}
        <path d="M24 10 Q32 18 40 10" fill="none" stroke={trimColor} strokeWidth="3.5" />
        <line x1="6" y1="22" x2="13" y2="32" stroke={trimColor} strokeWidth="3" />
        <line x1="58" y1="22" x2="51" y2="32" stroke={trimColor} strokeWidth="3" />
      </g>

      {/* Crisp jersey outline */}
      <path
        d="M18 12 L26 10 Q32 16 38 10 L46 12 L58 22 L51 32 L45 28 L45 56 L19 56 L19 28 L13 32 L6 22 Z"
        fill="none"
        stroke={champion ? '#FACC15' : 'rgba(255,255,255,0.25)'}
        strokeWidth={champion ? '2' : '1.4'}
      />

      {/* Real vector flag crest clipped neatly into a circular badge */}
      <circle cx="38" cy="29" r="6" fill="#0B1117" stroke={champion ? '#FACC15' : '#FFFFFF'} strokeWidth="1" />
      <image
        href={getFlagUrl(jersey.code)}
        x="30.5"
        y="23.5"
        width="15"
        height="11"
        preserveAspectRatio="xMidYMid slice"
        clipPath={`url(#${flagClipId})`}
      />

      {/* Small gold star on champion edition */}
      {champion && (
        <polygon
          points="38,19 39.2,21.5 42,21.8 40,23.6 40.5,26.3 38,25 35.5,26.3 36,23.6 34,21.8 36.8,21.5"
          fill="#FACC15"
        />
      )}
    </svg>
  );
}

export function OwlMascot({
  hatId,
  outfitId,
  themeId = 'default',
  countryCode = 'TR',
  size = 'lg',
  className = '',
}: OwlMascotProps) {
  const uid = useId().replace(/:/g, '');
  const bodyGradId = `owl-body-${uid}`;
  const jerseyClipId = `owl-jclip-${uid}`;
  const flagClipId = `owl-flag-${uid}`;
  const crownGradId = `owl-crown-${uid}`;
  const jersey = getCountryJersey(countryCode);
  const [c1, c2, c3] = jersey.colors;
  const isChampJersey = outfitId === 'champion_jersey';
  const showJersey = outfitId === 'jersey' || isChampJersey;
  const trimColor = isChampJersey ? '#FACC15' : c3;

  const hideEars = hatId === 'cap' || hatId === 'beanie';

  return (
    <svg
      viewBox="0 0 200 208"
      className={`${SIZE_CLASSES[size]} shrink-0 select-none ${className}`}
      role="img"
      aria-label="KodLingo maskotu"
    >
      <defs>
        <linearGradient id={bodyGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#7AD957" />
          <stop offset="55%" stopColor="#58CC02" />
          <stop offset="100%" stopColor="#3B9B00" />
        </linearGradient>
        <linearGradient id={crownGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#CA8A04" />
        </linearGradient>
        <clipPath id={jerseyClipId}>
          <path d="M46 130 Q100 144 154 130 L158 192 Q100 204 42 192 Z" />
        </clipPath>
        <clipPath id={flagClipId}>
          <circle cx="122" cy="160" r="11" />
        </clipPath>
      </defs>

      {/* Subtle grounded shadow ellipse */}
      <ellipse cx="100" cy="200" rx="54" ry="6" fill="rgba(0,0,0,0.35)" />

      {/* Subtle ring matching active theme on larger previews */}
      {size !== 'xs' && size !== 'sm' && (
        <circle
          cx="100"
          cy="112"
          r="86"
          fill="none"
          stroke={
            themeId === 'champion_gold'
              ? '#EAB308'
              : themeId === 'cyber_cyan'
                ? '#38BDF8'
                : '#22C55E'
          }
          strokeOpacity="0.16"
          strokeWidth="2"
        />
      )}

      {/* Champion cape backdrop */}
      {outfitId === 'champion_robe' && (
        <path
          d="M42 128 Q16 168 28 198 Q100 210 172 198 Q184 168 158 128 Z"
          fill="#7F1D1D"
          stroke="#FACC15"
          strokeWidth="2.5"
        />
      )}

      {/* Ear tufts (hidden under cap/beanie so hats never clip awkwardly) */}
      {!hideEars && (
        <>
          <path
            d="M52 70 L42 36 Q66 44 79 58 Z"
            fill="#66D424"
            stroke="#2D7800"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M148 70 L158 36 Q134 44 121 58 Z"
            fill="#66D424"
            stroke="#2D7800"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </>
      )}

      {/* Main owl body */}
      <ellipse cx="100" cy="118" rx="58" ry="70" fill={`url(#${bodyGradId})`} stroke="#2D7800" strokeWidth="2.4" />

      {/* Forehead feather accent */}
      <path d="M82 58 Q100 44 118 58 Q100 66 82 58 Z" fill="#89E219" opacity="0.7" />

      {/* Eyes */}
      <circle cx="77" cy="92" r="23" fill="#FFFFFF" stroke="#2D7800" strokeWidth="2.2" />
      <circle cx="123" cy="92" r="23" fill="#FFFFFF" stroke="#2D7800" strokeWidth="2.2" />

      {/* Irises matching cover owl's dark slate-blue look */}
      <circle cx="81" cy="92" r="13.5" fill="#164E63" />
      <circle cx="81" cy="92" r="9" fill="#0B1924" />
      <circle cx="76" cy="86" r="4" fill="#FFFFFF" />
      <circle cx="86" cy="97" r="1.7" fill="#FFFFFF" opacity="0.85" />

      <circle cx="119" cy="92" r="13.5" fill="#164E63" />
      <circle cx="119" cy="92" r="9" fill="#0B1924" />
      <circle cx="114" cy="86" r="4" fill="#FFFFFF" />
      <circle cx="124" cy="97" r="1.7" fill="#FFFFFF" opacity="0.85" />

      {/* Warm friendly beak */}
      <path
        d="M89 107 Q100 99 111 107 L100 124 Z"
        fill="#F59E0B"
        stroke="#B45309"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M94 112 Q100 116 106 112" fill="none" stroke="#92400E" strokeWidth="1.4" strokeLinecap="round" />

      {/* Outfits */}
      {outfitId === 'hoodie' && (
        <g>
          <path
            d="M44 134 Q100 148 156 134 L158 188 Q100 202 42 188 Z"
            fill="#1D2733"
            stroke="#0F172A"
            strokeWidth="2.4"
          />
          <path d="M68 134 Q100 152 132 134" fill="none" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
          <line x1="86" y1="142" x2="86" y2="160" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
          <line x1="114" y1="142" x2="114" y2="160" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
          <text
            x="100"
            y="174"
            textAnchor="middle"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="700"
            fontSize="18"
            fill="#4ADE80"
          >
            {'</>'}
          </text>
        </g>
      )}

      {showJersey && (
        <g>
          <g clipPath={`url(#${jerseyClipId})`}>
            <rect x="40" y="126" width="120" height="76" fill={c1} />
            {jersey.pattern === 'vertical' && (
              <>
                <rect x="52" y="126" width="12" height="76" fill={c2} />
                <rect x="76" y="126" width="12" height="76" fill={c2} />
                <rect x="100" y="126" width="12" height="76" fill={c2} />
                <rect x="124" y="126" width="12" height="76" fill={c2} />
              </>
            )}
            {jersey.pattern === 'hoops' && (
              <>
                <rect x="40" y="140" width="120" height="14" fill={c2} />
                <rect x="40" y="164" width="120" height="14" fill={c2} />
                <rect x="40" y="182" width="120" height="12" fill={trimColor} />
              </>
            )}
            {jersey.pattern === 'sash' && (
              <>
                <polygon points="48,126 78,126 148,202 118,202" fill={c2} />
                <polygon points="74,126 84,126 154,202 144,202" fill={trimColor} />
              </>
            )}
            {jersey.pattern === 'halves' && (
              <>
                <rect x="100" y="126" width="60" height="76" fill={c2} />
                <rect x="94" y="126" width="12" height="76" fill={trimColor} />
              </>
            )}
            {jersey.pattern === 'solid-trim' && (
              <>
                <rect x="92" y="126" width="16" height="76" fill={c2} />
                <rect x="40" y="156" width="120" height="14" fill={c2} />
              </>
            )}
            {/* Subtle bottom jersey shading */}
            <rect x="40" y="178" width="120" height="24" fill="rgba(0,0,0,0.16)" />
            {/* Collar trim */}
            <path
              d="M64 134 Q100 152 136 134"
              fill="none"
              stroke={trimColor}
              strokeWidth={isChampJersey ? '7' : '5.5'}
              strokeLinecap="round"
            />
          </g>

          <path
            d="M46 130 Q100 144 154 130 L158 192 Q100 204 42 192 Z"
            fill="none"
            stroke={isChampJersey ? '#FACC15' : 'rgba(11,25,36,0.55)'}
            strokeWidth={isChampJersey ? '3' : '2.2'}
          />

          {/* Real vector country flag badge on chest */}
          <circle
            cx="122"
            cy="160"
            r="12"
            fill="#0B1117"
            stroke={isChampJersey ? '#FACC15' : '#FFFFFF'}
            strokeWidth="1.6"
          />
          <image
            href={getFlagUrl(jersey.code)}
            x="107"
            y="149"
            width="30"
            height="22"
            preserveAspectRatio="xMidYMid slice"
            clipPath={`url(#${flagClipId})`}
          />

          {/* Winner star above flag on Champion Jersey */}
          {isChampJersey && (
            <polygon
              points="122,139 124.2,143.5 129,144.2 125.5,147.6 126.3,152.3 122,150 117.7,152.3 118.5,147.6 115,144.2 119.8,143.5"
              fill="#FACC15"
              stroke="#78350F"
              strokeWidth="0.8"
            />
          )}

          {/* Crisp player number on left chest */}
          <text
            x="78"
            y="170"
            textAnchor="middle"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="700"
            fontSize="18"
            fill={isChampJersey ? '#FACC15' : '#FFFFFF'}
            stroke="#0B1117"
            strokeWidth="3.5"
            paintOrder="stroke"
          >
            10
          </text>
        </g>
      )}

      {outfitId === 'suit' && (
        <g>
          <path
            d="M44 132 Q100 146 156 132 L158 190 Q100 202 42 190 Z"
            fill="#111827"
            stroke="#374151"
            strokeWidth="2"
          />
          <polygon points="80,134 100,178 120,134" fill="#F8FAFC" />
          <polygon points="96,138 104,138 107,170 100,180 93,170" fill="#10B981" />
          <polygon points="95,136 105,136 103,144 97,144" fill="#047857" />
          <polygon points="72,133 94,174 68,162" fill="#1F2937" />
          <polygon points="128,133 106,174 132,162" fill="#1F2937" />
        </g>
      )}

      {outfitId === 'champion_robe' && (
        <g>
          <path
            d="M42 130 Q100 146 158 130 L160 190 Q100 202 40 190 Z"
            fill="#111827"
            stroke="#FACC15"
            strokeWidth="2.8"
          />
          <ellipse cx="52" cy="138" rx="15" ry="7.5" fill={`url(#${crownGradId})`} />
          <ellipse cx="148" cy="138" rx="15" ry="7.5" fill={`url(#${crownGradId})`} />
          <rect x="92" y="138" width="16" height="54" fill={`url(#${crownGradId})`} rx="3" />
          <circle cx="100" cy="162" r="14" fill="#064E3B" stroke="#FEF08A" strokeWidth="2.2" />
          <polygon
            points="100,151 103.5,158.5 111.5,159.5 105.5,165 107,173 100,169 93,173 94.5,165 88.5,159.5 96.5,158.5"
            fill="#FEF08A"
          />
        </g>
      )}

      {/* Wings tucked naturally against torso */}
      <ellipse cx="42" cy="152" rx="13" ry="25" transform="rotate(14 42 152)" fill="#4CB800" stroke="#2D7800" strokeWidth="2" />
      <ellipse cx="158" cy="152" rx="13" ry="25" transform="rotate(-14 158 152)" fill="#4CB800" stroke="#2D7800" strokeWidth="2" />

      {/* Feet */}
      <ellipse cx="82" cy="194" rx="12" ry="6" fill="#F59E0B" stroke="#B45309" strokeWidth="1.6" />
      <ellipse cx="118" cy="194" rx="12" ry="6" fill="#F59E0B" stroke="#B45309" strokeWidth="1.6" />

      {/* Hats & Headgear */}
      {hatId === 'headphones' && (
        <g>
          <path d="M40 94 C40 30, 160 30, 160 94" fill="none" stroke="#1E293B" strokeWidth="10" strokeLinecap="round" />
          <path d="M42 92 C42 34, 158 34, 158 92" fill="none" stroke="#334155" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="28" y="76" width="18" height="35" rx="7" fill="#0F172A" stroke="#22C55E" strokeWidth="2" />
          <rect x="154" y="76" width="18" height="35" rx="7" fill="#0F172A" stroke="#22C55E" strokeWidth="2" />
          <path d="M161 110 Q148 128 115 121" fill="none" stroke="#334155" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="114" cy="121" r="3.6" fill="#38BDF8" />
        </g>
      )}

      {hatId === 'cap' && (
        <g>
          <path d="M44 68 Q100 24 156 68 Z" fill="#1E293B" stroke="#0F172A" strokeWidth="2.4" />
          <path d="M46 62 Q100 48 154 62" fill="none" stroke="#38BDF8" strokeWidth="3" />
          <path d="M126 57 Q166 59 170 72 Q144 74 124 68 Z" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.8" />
          <circle cx="100" cy="39" r="3.8" fill="#F8FAFC" />
        </g>
      )}

      {hatId === 'beanie' && (
        <g>
          <path d="M46 70 Q100 20 154 70 Z" fill="#1E3A5F" stroke="#0F172A" strokeWidth="2.2" />
          <rect x="42" y="59" width="116" height="16" rx="7" fill="#2563EB" stroke="#1E3A5F" strokeWidth="1.6" />
          <circle cx="100" cy="24" r="8.5" fill="#60A5FA" stroke="#1E3A5F" strokeWidth="1.8" />
        </g>
      )}

      {hatId === 'champion_crown' && (
        <g>
          <path
            d="M54 64 L64 28 L84 46 L100 16 L116 46 L136 28 L146 64 Z"
            fill={`url(#${crownGradId})`}
            stroke="#92400E"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <rect x="52" y="56" width="96" height="12" rx="4" fill="#D97706" stroke="#FEF08A" strokeWidth="1.4" />
          <circle cx="100" cy="24" r="4.5" fill="#10B981" stroke="#FEF08A" strokeWidth="1.4" />
          <circle cx="72" cy="62" r="3" fill="#38BDF8" />
          <circle cx="100" cy="62" r="4" fill="#10B981" />
          <circle cx="128" cy="62" r="3" fill="#38BDF8" />
        </g>
      )}

      {hatId === 'champion_laurel' && (
        <g fill={`url(#${crownGradId})`} stroke="#92400E" strokeWidth="1.3">
          {/* Left golden laurel leaves */}
          <ellipse cx="52" cy="64" rx="8" ry="4" transform="rotate(-38 52 64)" />
          <ellipse cx="62" cy="52" rx="9" ry="4" transform="rotate(-24 62 52)" />
          <ellipse cx="75" cy="44" rx="9" ry="4" transform="rotate(-12 75 44)" />
          <ellipse cx="89" cy="40" rx="8" ry="3.8" transform="rotate(-2 89 40)" />
          {/* Right golden laurel leaves */}
          <ellipse cx="148" cy="64" rx="8" ry="4" transform="rotate(38 148 64)" />
          <ellipse cx="138" cy="52" rx="9" ry="4" transform="rotate(24 138 52)" />
          <ellipse cx="125" cy="44" rx="9" ry="4" transform="rotate(12 125 44)" />
          <ellipse cx="111" cy="40" rx="8" ry="3.8" transform="rotate(2 111 40)" />
          {/* Center victory gem */}
          <circle cx="100" cy="39" r="5" fill="#10B981" stroke="#FEF08A" strokeWidth="1.6" />
        </g>
      )}
    </svg>
  );
}
