// Self-designed section graphics (Omar, 2026-12-17): every section
// gets a hand-drawn SVG scene that DEPICTS its title — price
// comparison for Find deals, haggling bubbles for Negotiate, a
// warranty passport for My products, a listing card for Sell my
// stuff, a shared split list for Shop together, the voice orb for
// Chat. No product/item photos, no cut-outs, no generated artwork.
//
// Modern 2026 treatment (Omar, 2026-12-17 — the first version read
// "very classic"): glass cards with soft shadows, gradient accents,
// fine hairlines instead of thick cartoon ink outlines, layered
// depth and small floating chips — the same visual language as the
// app's own cards. Drawn in code so they stay crisp at any size and
// read the same in light and dark mode (the panel behind them is
// always a light section colour).
//
// Real product images still show where an actual searched / owned /
// listed product must be shown (offer photos from the retailer) —
// these graphics only replace decorative item pictures. Prices are
// never invented here: rows carry €/€€/€€€ relative marks only.

export type SectionGraphicKind =
  | "deals"
  | "negotiate"
  | "products"
  | "sell"
  | "together"
  | "chat";

const INK = "#171321";
const LIME = "#cdf463";
const CORAL = "#ff7a59";
const LILAC = "#cdb4ff";
const SKY = "#a8dcff";
const PEACH = "#ff9d87";
const PINK = "#ffc2d9";
const YELLOW = "#ffd166";

const euro = {
  fontFamily: "inherit",
  fontWeight: 800,
  fill: INK,
  letterSpacing: "-0.02em",
} as const;

/** Soft ambient backdrop: accent glow, a fine dot grid, one ring. */
function Backdrop({ accent }: { accent: string }) {
  return (
    <g aria-hidden>
      <circle cx="302" cy="18" r="74" fill={accent} opacity="0.32" />
      <circle cx="302" cy="18" r="44" fill={accent} opacity="0.3" />
      <circle cx="24" cy="196" r="52" fill="#ffffff" opacity="0.34" />
      <circle cx="322" cy="168" r="17" fill="none" stroke="#ffffff" strokeWidth="5" opacity="0.55" />
      <rect x="14" y="14" width="66" height="42" fill="url(#sg-dots)" opacity="0.5" />
      <path d="M306 92 h14 M313 85 v14" stroke={INK} strokeWidth="3" strokeLinecap="round" opacity="0.22" />
    </g>
  );
}

function Check({ x, y, s = 1, color = INK }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <path
      d={`M${x - 7 * s} ${y} l${5 * s} ${5.5 * s} l${10 * s} ${-11.5 * s}`}
      fill="none"
      stroke={color}
      strokeWidth={3.6 * s}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

/** Find deals — one product, three shop prices, cheapest highlighted. */
function Deals() {
  const rows = [
    { y: 78, dot: PEACH, bar: 128, label: "€€€", best: false },
    { y: 112, dot: LILAC, bar: 100, label: "€€", best: false },
    { y: 146, dot: "#9be15d", bar: 70, label: "€", best: true },
  ];
  return (
    <g>
      <Backdrop accent={LIME} />
      <rect x="50" y="24" width="240" height="164" rx="26" fill="url(#sg-glass)" stroke="rgba(23,19,33,0.07)" filter="url(#sg-shadow)" />
      <circle cx="78" cy="50" r="7" fill="url(#sg-lime)" />
      <rect x="92" y="45" width="72" height="10" rx="5" fill={INK} opacity="0.82" />
      <g transform="translate(248 50)">
        <rect x="-26" y="-13" width="52" height="26" rx="13" fill="url(#sg-coral)" />
        <text x="0" y="6" textAnchor="middle" fontSize="15" style={{ ...euro, fill: "#ffffff" }}>−%</text>
      </g>
      {rows.map((r) => (
        <g key={r.label}>
          {r.best && <rect x="64" y={r.y - 17} width="212" height="34" rx="17" fill={LIME} opacity="0.55" />}
          <circle cx="84" cy={r.y} r="9" fill={r.dot} />
          <circle cx="84" cy={r.y} r="3.4" fill="#ffffff" opacity="0.85" />
          <rect x="102" y={r.y - 5} width="128" height="10" rx="5" fill={INK} opacity="0.09" />
          <rect x="102" y={r.y - 5} width={r.bar} height="10" rx="5" fill={r.best ? "url(#sg-lime)" : INK} opacity={r.best ? 1 : 0.38} />
          <text x="262" y={r.y + 6} textAnchor="end" fontSize="17" style={euro}>{r.label}</text>
        </g>
      ))}
      <g transform="translate(284 146)">
        <circle r="17" fill={INK} filter="url(#sg-shadow)" />
        <Check x={0} y={1} s={0.85} color={LIME} />
      </g>
      <path d="M66 168 q44 10 84 2" fill="none" stroke={CORAL} strokeWidth="3" strokeLinecap="round" strokeDasharray="0.5 8" opacity="0.65" />
    </g>
  );
}

/** Negotiate — two bubbles and a price slider settling on a deal. */
function Negotiate() {
  return (
    <g>
      <Backdrop accent={LILAC} />
      {/* Seller bubble */}
      <g filter="url(#sg-shadow)">
        <rect x="36" y="24" width="176" height="72" rx="24" fill="url(#sg-glass)" stroke="rgba(23,19,33,0.07)" />
        <path d="M66 94 l-4 18 l30 -16" fill="#ffffff" opacity="0.95" />
      </g>
      <circle cx="62" cy="48" r="6" fill={PEACH} />
      <rect x="76" y="43" width="54" height="10" rx="5" fill={INK} opacity="0.28" />
      <text x="60" y="82" fontSize="27" style={euro}>€€€</text>
      <rect x="140" y="66" width="48" height="9" rx="4.5" fill={INK} opacity="0.12" />
      {/* Price slider between the bubbles */}
      <g transform="translate(170 108)" filter="url(#sg-shadow)">
        <rect x="-62" y="-16" width="124" height="32" rx="16" fill="#ffffff" stroke="rgba(23,19,33,0.07)" />
        <rect x="-46" y="-3" width="92" height="6" rx="3" fill={INK} opacity="0.1" />
        <rect x="-46" y="-3" width="34" height="6" rx="3" fill="url(#sg-coral)" />
        <circle cx="-12" cy="0" r="11" fill="url(#sg-coral)" stroke="#ffffff" strokeWidth="3" />
        <path d="M34 -6 v10 M28 0 l6 6 l6 -6" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity="0.75" />
      </g>
      {/* Owlget bubble */}
      <g filter="url(#sg-shadow)">
        <rect x="132" y="122" width="172" height="66" rx="24" fill="url(#sg-dark)" />
        <path d="M262 186 l6 16 l-30 -14" fill={INK} />
      </g>
      <circle cx="158" cy="144" r="6" fill={LIME} />
      <rect x="172" y="139" width="46" height="10" rx="5" fill="#ffffff" opacity="0.4" />
      <text x="156" y="176" fontSize="26" style={{ ...euro, fill: LILAC }}>€€</text>
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={252 + i * 15} cy="168" r="4" fill="#ffffff" opacity={0.35 + i * 0.3} />
      ))}
      {/* Agreed chip */}
      <g transform="translate(84 172)" filter="url(#sg-shadow)">
        <rect x="-48" y="-17" width="96" height="34" rx="17" fill="url(#sg-lime)" />
        <Check x={-26} y={1} s={0.9} />
        <text x="14" y="8" textAnchor="middle" fontSize="21" style={euro}>€</text>
      </g>
    </g>
  );
}

/** My products — a digital passport card with warranty cover. */
function Products() {
  return (
    <g>
      <Backdrop accent={SKY} />
      {/* Receipt tucked behind */}
      <g transform="rotate(6 252 104)" filter="url(#sg-shadow)">
        <rect x="206" y="40" width="92" height="128" rx="18" fill="#ffffff" stroke="rgba(23,19,33,0.07)" />
        <rect x="222" y="60" width="60" height="9" rx="4.5" fill={INK} opacity="0.3" />
        <rect x="222" y="80" width="44" height="9" rx="4.5" fill={INK} opacity="0.16" />
        <rect x="222" y="100" width="54" height="9" rx="4.5" fill={INK} opacity="0.16" />
        <path d="M222 128 h60" stroke={INK} strokeWidth="2.5" strokeDasharray="1 7" strokeLinecap="round" opacity="0.3" />
        <text x="252" y="156" textAnchor="middle" fontSize="20" style={euro}>€</text>
      </g>
      {/* Passport card */}
      <g filter="url(#sg-shadow)">
        <rect x="42" y="28" width="196" height="156" rx="26" fill="url(#sg-dark)" />
      </g>
      <circle cx="214" cy="52" r="34" fill={SKY} opacity="0.22" />
      <rect x="62" y="48" width="34" height="25" rx="7" fill="url(#sg-gold)" />
      <path d="M62 60 h34 M79 48 v25" stroke={INK} strokeWidth="2" opacity="0.35" />
      <rect x="108" y="52" width="62" height="10" rx="5" fill="#ffffff" opacity="0.85" />
      <rect x="108" y="68" width="40" height="8" rx="4" fill="#ffffff" opacity="0.38" />
      {/* Warranty shield */}
      <g transform="translate(196 92)">
        <circle r="25" fill="url(#sg-sky)" />
        <path d="M0 -13 l11 4.5 v8 c0 9 -5 15 -11 19 c-6 -4 -11 -10 -11 -19 v-8 Z" fill="#ffffff" opacity="0.92" />
        <Check x={0} y={2} s={0.72} />
      </g>
      <rect x="62" y="96" width="84" height="10" rx="5" fill="#ffffff" opacity="0.32" />
      <rect x="62" y="114" width="58" height="10" rx="5" fill="#ffffff" opacity="0.2" />
      {/* Warranty progress */}
      <rect x="62" y="146" width="156" height="10" rx="5" fill="#ffffff" opacity="0.16" />
      <rect x="62" y="146" width="112" height="10" rx="5" fill="url(#sg-lime)" />
      <circle cx="174" cy="151" r="9" fill={LIME} stroke={INK} strokeWidth="3" />
      {/* Calendar chip */}
      <g transform="translate(66 188)" filter="url(#sg-shadow)">
        <rect x="-34" y="-15" width="68" height="30" rx="15" fill="#ffffff" stroke="rgba(23,19,33,0.07)" />
        <circle cx="-16" cy="0" r="6" fill={YELLOW} />
        <rect x="-4" y="-4" width="26" height="8" rx="4" fill={INK} opacity="0.55" />
      </g>
    </g>
  );
}

/** Sell my stuff — a live listing card with its price tag and views. */
function Sell() {
  return (
    <g>
      <Backdrop accent={PEACH} />
      <g filter="url(#sg-shadow)">
        <rect x="52" y="22" width="212" height="166" rx="26" fill="url(#sg-glass)" stroke="rgba(23,19,33,0.07)" />
      </g>
      {/* Listing photo slot, drawn abstractly — gradient sky, sun, hills */}
      <clipPath id="sg-sell-photo">
        <rect x="68" y="38" width="180" height="82" rx="18" />
      </clipPath>
      <g clipPath="url(#sg-sell-photo)">
        <rect x="68" y="38" width="180" height="82" fill="url(#sg-sky)" />
        <circle cx="214" cy="62" r="17" fill={YELLOW} />
        <circle cx="214" cy="62" r="26" fill={YELLOW} opacity="0.3" />
        <path d="M68 120 q42 -44 84 -22 q40 20 96 -14 v36 Z" fill="url(#sg-lime)" opacity="0.9" />
        <path d="M68 120 q56 -26 104 -10 q44 14 76 -4 v14 Z" fill={INK} opacity="0.16" />
      </g>
      {/* Price tag chip */}
      <g transform="translate(252 44) rotate(8)" filter="url(#sg-shadow)">
        <rect x="-30" y="-17" width="60" height="34" rx="17" fill="url(#sg-coral)" />
        <circle cx="-16" cy="0" r="4.5" fill="#ffffff" />
        <text x="9" y="8" textAnchor="middle" fontSize="21" style={{ ...euro, fill: "#ffffff" }}>€</text>
      </g>
      <rect x="68" y="136" width="96" height="11" rx="5.5" fill={INK} opacity="0.82" />
      <rect x="68" y="156" width="62" height="9" rx="4.5" fill={INK} opacity="0.28" />
      {/* Views sparkline */}
      <g transform="translate(196 168)">
        {[10, 16, 13, 22, 30].map((h, i) => (
          <rect key={i} x={i * 11} y={-h} width="7" height={h} rx="3.5" fill={i === 4 ? "url(#sg-lime)" : INK} opacity={i === 4 ? 1 : 0.3} />
        ))}
      </g>
      {/* Sold check */}
      <g transform="translate(272 172)" filter="url(#sg-shadow)">
        <circle r="20" fill="url(#sg-lime)" />
        <Check x={0} y={1} />
      </g>
      {/* Buyer message chip */}
      <g transform="translate(52 160)" filter="url(#sg-shadow)">
        <rect x="-26" y="-18" width="52" height="36" rx="18" fill="url(#sg-lilac)" />
        {[-12, 0, 12].map((dx) => (
          <circle key={dx} cx={dx} cy="0" r="3.6" fill={INK} opacity="0.75" />
        ))}
      </g>
    </g>
  );
}

/** Shop together — one shared list, two shoppers, the bill split. */
function Together() {
  const rows = [
    { y: 66, done: true },
    { y: 102, done: true },
    { y: 138, done: false },
  ];
  return (
    <g>
      <Backdrop accent={PINK} />
      <g filter="url(#sg-shadow)">
        <rect x="106" y="20" width="128" height="158" rx="24" fill="url(#sg-glass)" stroke="rgba(23,19,33,0.07)" />
      </g>
      <rect x="144" y="10" width="52" height="22" rx="11" fill="url(#sg-gold)" filter="url(#sg-shadow)" />
      {rows.map((r) => (
        <g key={r.y}>
          <rect x="124" y={r.y - 12} width="24" height="24" rx="8" fill={r.done ? "url(#sg-lime)" : "#ffffff"} stroke="rgba(23,19,33,0.14)" />
          {r.done && <Check x={136} y={r.y + 1} s={0.72} />}
          <rect x="158" y={r.y - 5} width={r.done ? 52 : 40} height="10" rx="5" fill={INK} opacity={r.done ? 0.3 : 0.62} />
        </g>
      ))}
      {/* Two shoppers, abstract avatar orbs */}
      <g transform="translate(72 96)" filter="url(#sg-shadow)">
        <circle r="34" fill="url(#sg-coral)" stroke="#ffffff" strokeWidth="4" />
        <circle cy="-9" r="11" fill="#ffffff" opacity="0.95" />
        <path d="M-19 26 q4 -22 19 -22 q15 0 19 22 Z" fill="#ffffff" opacity="0.95" />
      </g>
      <g transform="translate(268 96)" filter="url(#sg-shadow)">
        <circle r="34" fill="url(#sg-lilac)" stroke="#ffffff" strokeWidth="4" />
        <circle cy="-9" r="11" fill="#ffffff" opacity="0.95" />
        <path d="M-19 26 q4 -22 19 -22 q15 0 19 22 Z" fill="#ffffff" opacity="0.95" />
      </g>
      <path d="M100 66 q10 -8 20 -4 M220 62 q10 -4 20 4" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" strokeDasharray="0.5 8" opacity="0.45" />
      {/* Split bar */}
      <g transform="translate(170 192)" filter="url(#sg-shadow)">
        <rect x="-78" y="-13" width="156" height="26" rx="13" fill="#ffffff" stroke="rgba(23,19,33,0.07)" />
        <path d="M-78 0 a13 13 0 0 1 13 -13 h65 v26 h-65 a13 13 0 0 1 -13 -13 Z" fill="url(#sg-lime)" />
        <path d="M0 -13 h65 a13 13 0 0 1 0 26 h-65 Z" fill={PINK} />
        <circle r="15" fill={INK} stroke="#ffffff" strokeWidth="3" />
        <text y="6" textAnchor="middle" fontSize="16" style={{ ...euro, fill: "#ffffff" }}>€</text>
      </g>
    </g>
  );
}

/** Chat — the Owlget orb answering, voice waveform in the bubble. */
function Chat() {
  const bars = [14, 26, 38, 24, 44, 30, 18, 34, 22, 12];
  return (
    <g>
      <Backdrop accent={YELLOW} />
      <g filter="url(#sg-shadow)">
        <rect x="86" y="26" width="208" height="98" rx="30" fill="url(#sg-glass)" stroke="rgba(23,19,33,0.07)" />
        <path d="M128 122 l-8 24 l40 -22" fill="#ffffff" opacity="0.95" />
      </g>
      {bars.map((h, i) => (
        <rect
          key={i}
          x={112 + i * 15}
          y={75 - h / 2}
          width="8"
          height={h}
          rx="4"
          fill={i % 3 === 1 ? "url(#sg-coral)" : i % 3 === 2 ? "url(#sg-lilac)" : INK}
          opacity={i % 3 === 0 ? 0.72 : 1}
        />
      ))}
      <g transform="translate(262 104)">
        <rect x="-24" y="-14" width="48" height="28" rx="14" fill="url(#sg-lime)" />
        <text y="7" textAnchor="middle" fontSize="18" style={euro}>€</text>
      </g>
      {/* Owl orb */}
      <g transform="translate(84 156)" filter="url(#sg-shadow)">
        <circle r="44" fill="url(#sg-orb)" />
        <ellipse cx="-15" cy="-20" rx="17" ry="11" fill="#ffffff" opacity="0.38" transform="rotate(-24 -15 -20)" />
        <circle cx="-14" cy="-4" r="7.5" fill="#ffffff" />
        <circle cx="14" cy="-4" r="7.5" fill="#ffffff" />
        <circle cx="-14" cy="-4" r="3.4" fill={INK} />
        <circle cx="14" cy="-4" r="3.4" fill={INK} />
        <path d="M-7 9 h14 l-7 10 Z" fill={LIME} />
      </g>
      {/* Send chip */}
      <g transform="translate(262 162)" filter="url(#sg-shadow)">
        <circle r="24" fill={INK} />
        <path d="M0 10 v-18 M-8 -2 l8 -8 l8 8" fill="none" stroke={LIME} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={168 + i * 18} cy="162" r="5" fill={INK} opacity={0.25 + i * 0.28} />
      ))}
    </g>
  );
}

const SCENES: Record<SectionGraphicKind, () => React.JSX.Element> = {
  deals: Deals,
  negotiate: Negotiate,
  products: Products,
  sell: Sell,
  together: Together,
  chat: Chat,
};

export function SectionGraphic({
  kind,
  className = "",
}: {
  kind: SectionGraphicKind;
  className?: string;
}) {
  const Scene = SCENES[kind];
  return (
    <svg
      viewBox="0 0 340 210"
      className={className}
      role="img"
      aria-hidden
      focusable="false"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id="sg-glass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.97" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0.82" />
        </linearGradient>
        <linearGradient id="sg-dark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#33204a" />
          <stop offset="1" stopColor={INK} />
        </linearGradient>
        <linearGradient id="sg-lime" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#dcff7a" />
          <stop offset="1" stopColor="#a8e63e" />
        </linearGradient>
        <linearGradient id="sg-coral" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffa07f" />
          <stop offset="1" stopColor="#ff6a4d" />
        </linearGradient>
        <linearGradient id="sg-lilac" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ddc9ff" />
          <stop offset="1" stopColor="#b794ff" />
        </linearGradient>
        <linearGradient id="sg-sky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c4e9ff" />
          <stop offset="1" stopColor="#7cc7ff" />
        </linearGradient>
        <linearGradient id="sg-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe29a" />
          <stop offset="1" stopColor="#ffc44d" />
        </linearGradient>
        <radialGradient id="sg-orb" cx="0.32" cy="0.28" r="0.95">
          <stop offset="0" stopColor="#ffb59d" />
          <stop offset="0.45" stopColor={CORAL} />
          <stop offset="1" stopColor="#7c5cd6" />
        </radialGradient>
        <pattern id="sg-dots" width="11" height="11" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.8" fill={INK} opacity="0.28" />
        </pattern>
        <filter id="sg-shadow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="7" stdDeviation="8" floodColor={INK} floodOpacity="0.16" />
        </filter>
      </defs>
      <Scene />
    </svg>
  );
}
