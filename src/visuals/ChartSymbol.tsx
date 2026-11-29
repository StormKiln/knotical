import type { ReactNode } from 'react'
import type { ChartSym } from './spec'

const INK = '#1c2733'
const MAG = '#b0157a'

export const SYMBOL_INFO: Record<ChartSym, { name: string; meaning: string }> = {
  sounding: { name: 'Sounding', meaning: 'Depth of water below chart datum at that spot.' },
  decimetres: { name: 'Metric sounding', meaning: 'A depth in metres and decimetres (here 4.1 m).' },
  drying: { name: 'Drying height', meaning: 'An underlined number is a height above chart datum, such as a rock that covers and uncovers.' },
  outofpos: { name: 'Sounding out of position', meaning: 'Brackets mean the figure is printed beside the spot it refers to.' },
  bottom: { name: 'Seabed type', meaning: 'Letters describe the bottom. Canadian charts write them in different ways: Cy, Cl or cl can all mean clay.' },
  dangerline: { name: 'Danger line', meaning: 'A dotted line drawn around a hazard to make it stand out.' },
  rock: { name: 'Dangerous underwater rock', meaning: 'An underwater rock of unknown depth, dangerous to navigation: a plain cross inside a dotted danger line (the handout’s symbol 10). A rock awash has a dot in each corner of the cross. On some charts it appears as a plain cross without the circle.' },
  awash: { name: 'Rock awash', meaning: 'A rock awash at chart datum: its top is about level with chart datum, so at low water it is just at the surface. A cross with a dot in each corner, inside a dotted danger line (the handout’s symbol 7). A dangerous underwater rock is the same without the dots.' },
  covers: { name: 'Rock that covers and uncovers', meaning: 'Sometimes covered, sometimes exposed. The underlined figure is its drying height, in brackets because it’s printed beside the rock.' },
  kelp: { name: 'Kelp', meaning: 'Kelp or weed growing from the bottom.' },
  cable: { name: 'Submarine cable', meaning: 'A cable on the bottom. Never anchor on it.' },
  flood: { name: 'Flood stream', meaning: 'Arrow with feathers: direction and rate of the flood tidal current.' },
  ebb: { name: 'Ebb stream', meaning: 'Arrow without feathers: direction and rate of the ebb tidal current.' },
  wreck: { name: 'Wreck showing', meaning: 'A wreck with part of its hull or superstructure visible.' },
  dangerwreck: { name: 'Dangerous wreck', meaning: 'A wreck of unknown depth that is dangerous to navigation.' },
  islet: { name: 'Rock which does not cover', meaning: 'An islet: a rock that stays above water at all tides, drawn as a small patch of land. The figure in brackets is its height above high water (here 1.7 m; Chart 1 prints it 1,7).' },
  light: { name: 'Light', meaning: 'A magenta flare marks a lit aid. Its abbreviation (e.g. Fl R 4s) gives colour and rhythm.' },
}

export function ChartSymbol({ sym, size = 96 }: { sym: ChartSym; size?: number }) {
  const t = (s: string, x = 40, y = 50, fs = 26, extra = {}) => (
    <text x={x} y={y} textAnchor="middle" fontSize={fs} fontFamily="Newsreader, serif" fontStyle="italic" fill={INK} {...extra}>
      {s}
    </text>
  )
  let g: ReactNode
  switch (sym) {
    case 'sounding':
      g = t('25', 40, 50, 30, { fontStyle: 'normal' })
      break
    case 'decimetres':
      g = (
        <>
          {t('4', 36, 50, 30, { fontStyle: 'normal' })}
          {t('1', 49, 56, 16, { fontStyle: 'normal' })}
        </>
      )
      break
    case 'drying':
      g = (
        <>
          {t('4', 40, 50, 30, { fontStyle: 'normal' })}
          <line x1="31" y1="55" x2="49" y2="55" stroke={INK} strokeWidth="2" />
        </>
      )
      break
    case 'outofpos':
      g = t('(2)', 40, 50, 28, { fontStyle: 'normal' })
      break
    case 'bottom':
      g = t('Cy', 40, 50, 30)
      break
    case 'dangerline':
      g = <circle cx="40" cy="40" r="22" fill="#d5dde3" stroke={INK} strokeWidth="2.2" strokeDasharray="1 5" strokeLinecap="round" />
      break
    case 'rock':
      g = (
        <>
          <circle cx="40" cy="40" r="22" fill="#d5dde3" stroke={INK} strokeWidth="2.2" strokeDasharray="1 5" strokeLinecap="round" />
          <path d="M40 28 V52 M28 40 H52" stroke={INK} strokeWidth="2.4" />
        </>
      )
      break
    case 'awash':
      g = (
        <>
          <circle cx="40" cy="40" r="22" fill="#d5dde3" stroke={INK} strokeWidth="2.2" strokeDasharray="1 5" strokeLinecap="round" />
          <path d="M40 28 V52 M28 40 H52" stroke={INK} strokeWidth="2.4" />
          {[
            [33, 33],
            [47, 33],
            [33, 47],
            [47, 47],
          ].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r="1.8" fill={INK} />
          ))}
        </>
      )
      break
    case 'covers':
      g = (
        <>
          <path d="M30 40 H50 M35 31 L45 49 M45 31 L35 49" stroke={INK} strokeWidth="2.4" />
          {t('(2)', 62, 46, 15, { fontStyle: 'normal' })}
          <line x1="58" y1="49" x2="66" y2="49" stroke={INK} strokeWidth="1.4" />
        </>
      )
      break
    case 'kelp':
      g = <path d="M16 46 Q30 40 40 44 T64 40 M30 42 l-4 -10 M30 42 l-2 10 M44 44 l4 -10 M44 44 l2 10 M56 41 l5 -8 M56 41 l4 9 M22 44 l-4 -6" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      break
    case 'cable':
      g = <path d="M12 40 q5 -8 10 0 t10 0 t10 0 t10 0 t10 0 t10 0" fill="none" stroke={MAG} strokeWidth="2.2" />
      break
    case 'flood':
      g = (
        <g transform="rotate(30 40 40)">
          <line x1="12" y1="40" x2="66" y2="40" stroke={INK} strokeWidth="2" />
          <path d="M60 34 L68 40 L60 46" fill="none" stroke={INK} strokeWidth="2" />
          {[16, 22, 28].map(x => (
            <path key={x} d={`M${x} 40 l-5 -7`} stroke={INK} strokeWidth="1.6" />
          ))}
          {t('2½ kn', 46, 32, 13)}
        </g>
      )
      break
    case 'ebb':
      g = (
        <g transform="rotate(-150 40 40)">
          <line x1="12" y1="40" x2="66" y2="40" stroke={INK} strokeWidth="2" />
          <path d="M60 34 L68 40 L60 46" fill="none" stroke={INK} strokeWidth="2" />
          <g transform="rotate(180 40 30)">{t('4.5 kn', 40, 30, 13)}</g>
        </g>
      )
      break
    case 'wreck':
      g = (
        <>
          <path d="M18 46 L58 46 L50 54 L24 54 Z" fill={INK} />
          <line x1="40" y1="46" x2="50" y2="26" stroke={INK} strokeWidth="2.4" />
          <path d="M12 54 q8 -4 16 0 t16 0 t16 0 t16 0" fill="none" stroke="#7fb3d5" strokeWidth="1.6" />
        </>
      )
      break
    case 'dangerwreck':
      g = (
        <>
          <ellipse cx="40" cy="40" rx="27" ry="16" fill="#d5dde3" stroke={INK} strokeWidth="2.2" strokeDasharray="1 5" strokeLinecap="round" />
          <path d="M22 40 H58 M32 33 V47 M40 31 V49 M48 33 V47" stroke={INK} strokeWidth="2.2" />
        </>
      )
      break
    case 'islet':
      g = (
        <>
          <path d="M20 44 C17 36 22 29 29 30 C33 24 42 25 45 31 C51 32 53 39 49 44 C47 51 38 53 32 50 C26 52 21 49 20 44 Z" fill="#ebd9a6" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" transform="translate(5 10) scale(0.72)" />
          {t('(1,7)', 58, 45, 13, { fontStyle: 'normal' })}
        </>
      )
      break
    case 'light':
      g = (
        <>
          <path d="M40 46 C34 34 38 22 46 14 C47 26 46 36 40 46 Z" fill={MAG} opacity=".85" />
          <circle cx="40" cy="48" r="3.5" fill={INK} />
          {t('Fl R 4s', 40, 70, 12)}
        </>
      )
      break
  }
  return (
    <svg viewBox="0 0 80 80" width={size} height={size} className="chart-symbol" role="img" aria-label="Chart symbol">
      <rect x="1" y="1" width="78" height="78" rx="6" fill="#f7fafb" stroke="#c9d6df" />
      {g}
    </svg>
  )
}

export function Flag({ flag, size = 120 }: { flag: 'diver' | 'alpha'; size?: number }) {
  return (
    <svg viewBox="0 0 120 84" width={size} height={size * 0.7} role="img" aria-label={flag === 'diver' ? 'Red diver-down flag with white diagonal stripe' : 'Blue and white Alpha flag'} className="flag">
      {flag === 'diver' ? (
        <>
          <rect x="2" y="2" width="116" height="80" fill="#d2232a" stroke={INK} />
          <path d="M2 2 L22 2 L118 70 L118 82 L98 82 L2 14 Z" fill="#fff" />
        </>
      ) : (
        <>
          <path d="M2 2 H60 V82 H2 Z" fill="#fff" stroke={INK} />
          <path d="M60 2 H118 L92 42 L118 82 H60 Z" fill="#1f4fa0" stroke={INK} />
        </>
      )}
    </svg>
  )
}
