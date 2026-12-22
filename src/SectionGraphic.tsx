/**
 * Owlget's section artwork is drawn as simple, reusable SVG geometry.
 * These diagrams explain the product workflows: comparing offers,
 * exchanging a counteroffer, keeping an ownership record, listing an
 * item, and sharing a shopping list. They contain no sample prices,
 * activity, people, or product photography.
 */
import type { ReactNode } from "react";

export type SectionGraphicKind = "deals" | "negotiate" | "products" | "sell" | "together" | "chat";
export type SectionGlyphKind = Exclude<SectionGraphicKind, "chat">;

const ink = "#24102e";
const lime = "#cdf463";
const coral = "#ff7a59";
const lilac = "#cdb4ff";
const sky = "#a8dcff";
const peach = "#ff9d87";
const pink = "#ffc2d9";
const stroke = { fill: "none", stroke: ink, strokeWidth: 3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

function DealScene() {
  return <g>
    {[0, 1, 2].map((i) => {
      const y = 28 + i * 48;
      return <g key={y}>
        <rect x="14" y={y} width="158" height="34" rx="8" fill="#fffaf4" stroke={ink} strokeWidth="2" />
        <rect x="24" y={y + 9} width="17" height="16" rx="3" fill={[lilac, sky, coral][i]} />
        <path d={`M53 ${y + 12}h70M53 ${y + 21}h${i === 2 ? 42 : 58}`} {...stroke} strokeWidth="2.5" />
        <path d={`M172 ${y + 17}h26`} {...stroke} strokeWidth="2" opacity=".55" />
      </g>;
    })}
    <path d="M198 45v96c0 12 9 20 21 20h18" {...stroke} />
    <path d="m229 153 10 8-10 8" {...stroke} />
    <rect x="244" y="126" width="102" height="42" rx="9" fill={lime} stroke={ink} strokeWidth="2.5" />
    <path d="M258 141h45M258 153h66" {...stroke} strokeWidth="2.5" />
    <path d="m317 91 8 8 16-18" {...stroke} stroke={coral} strokeWidth="4" />
  </g>;
}

function NegotiateScene() {
  return <g>
    <rect x="18" y="28" width="136" height="48" rx="9" fill="#fffaf4" stroke={ink} strokeWidth="2.5" />
    <rect x="206" y="120" width="136" height="48" rx="9" fill={lilac} stroke={ink} strokeWidth="2.5" />
    <path d="M33 45h70M33 59h46M221 137h74M221 151h48" {...stroke} strokeWidth="2.5" />
    <path d="M154 52h31c15 0 23 8 23 23v20c0 15-8 23-23 23h-44" {...stroke} />
    <path d="m150 110-10 8 10 8" {...stroke} />
    <path d="M206 144h-23c-15 0-23-8-23-23V94c0-15 8-23 23-23h18" {...stroke} stroke={coral} />
    <path d="m194 64 10 7-10 8" {...stroke} stroke={coral} />
    <rect x="122" y="83" width="116" height="34" rx="17" fill={lime} stroke={ink} strokeWidth="2.5" />
    <path d="M143 100h47m12 0h18" {...stroke} strokeWidth="2.5" />
  </g>;
}

function ProductsScene() {
  return <g>
    <rect x="32" y="20" width="124" height="154" rx="10" fill={lilac} stroke={ink} strokeWidth="2.5" />
    <path d="M52 48h73M52 67h49M52 88h61" {...stroke} strokeWidth="2.5" />
    <path d="M52 113h84" {...stroke} stroke={ink} strokeWidth="1.7" strokeDasharray="3 5" />
    <path d="M52 140h30" {...stroke} stroke={coral} strokeWidth="4" />
    <rect x="114" y="19" width="23" height="33" rx="4" fill={lime} stroke={ink} strokeWidth="2" />
    <path d="M183 48h119M183 96h119M183 144h119" {...stroke} strokeWidth="2" />
    <circle cx="198" cy="48" r="9" fill={lime} stroke={ink} strokeWidth="2" />
    <circle cx="241" cy="96" r="9" fill={coral} stroke={ink} strokeWidth="2" />
    <circle cx="290" cy="144" r="9" fill={sky} stroke={ink} strokeWidth="2" />
    <path d="M198 48v48h43v48h49" {...stroke} strokeWidth="2" opacity=".65" />
  </g>;
}

function SellScene() {
  return <g>
    <rect x="15" y="37" width="108" height="122" rx="10" fill={sky} stroke={ink} strokeWidth="2.5" />
    <path d="M32 65h72M32 82h54M32 114h46" {...stroke} strokeWidth="2.5" />
    <path d="M32 139h30" {...stroke} stroke={coral} strokeWidth="4" />
    <path d="M123 98h46" {...stroke} strokeWidth="3" />
    <path d="m160 89 10 9-10 9" {...stroke} />
    <rect x="178" y="26" width="125" height="143" rx="10" fill="#fffaf4" stroke={ink} strokeWidth="2.5" />
    <rect x="194" y="42" width="93" height="48" rx="5" fill={peach} stroke={ink} strokeWidth="2" />
    <path d="M194 110h74M194 126h54M194 145h34" {...stroke} strokeWidth="2.5" />
    <path d="M304 98h40" {...stroke} strokeWidth="3" />
    <path d="m334 89 10 9-10 9" {...stroke} />
    <path d="M326 119v32h-16" {...stroke} stroke={coral} strokeWidth="3" />
  </g>;
}

function TogetherScene() {
  return <g>
    <rect x="22" y="22" width="225" height="150" rx="10" fill="#fffaf4" stroke={ink} strokeWidth="2.5" />
    {[48, 86, 124].map((y, i) => <g key={y}>
      <rect x="40" y={y - 10} width="20" height="20" rx="4" fill={[lime, lilac, coral][i]} stroke={ink} strokeWidth="2" />
      <path d={`M72 ${y}h${i === 0 ? 116 : 92}`} {...stroke} strokeWidth="2.5" />
      <circle cx="224" cy={y} r="5" fill={[coral, sky, lime][i]} />
    </g>)}
    <path d="M248 98h38" {...stroke} />
    <path d="m279 89 10 9-10 9" {...stroke} />
    <rect x="297" y="54" width="48" height="88" rx="8" fill={pink} stroke={ink} strokeWidth="2.5" />
    <path d="M311 72h20M311 88h20M311 104h20M311 120h20" {...stroke} strokeWidth="2.5" />
    <path d="M286 43v108" {...stroke} stroke={coral} strokeWidth="2" strokeDasharray="4 6" />
  </g>;
}

function ChatScene() {
  return <g>
    <circle cx="170" cy="92" r="61" fill={coral} stroke={ink} strokeWidth="3" />
    <circle cx="170" cy="92" r="43" fill="none" stroke={ink} strokeWidth="2" strokeDasharray="3 6" />
    <path d="M111 92h-34M263 92h-34" {...stroke} />
    <path d="M85 84v16m-10-11v6m52-20v40m14-31v22m14-39v56m14-46v36m14-28v20m14-17v14m14-24v34" {...stroke} />
    <path d="M237 84v16m10-11v6" {...stroke} />
    <circle cx="170" cy="92" r="7" fill={lime} />
  </g>;
}

const scenes: Record<SectionGraphicKind, () => ReactNode> = {
  deals: DealScene,
  negotiate: NegotiateScene,
  products: ProductsScene,
  sell: SellScene,
  together: TogetherScene,
  chat: ChatScene,
};

export function SectionGraphic({ kind, className = "" }: { kind: SectionGraphicKind; className?: string }) {
  return <svg viewBox="0 0 360 200" className={className} aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet">
    {scenes[kind]()}
  </svg>;
}

/** Small section marks share the same custom geometry as their scenes. */
export function SectionGlyph({ kind, className = "" }: { kind: SectionGlyphKind; className?: string }) {
  const scene = {
    deals: <g><path d="M5 10h13M5 17h20M5 24h27" {...stroke} strokeWidth="2.2" /><path d="M9 32h20" {...stroke} stroke={coral} strokeWidth="3" /><circle cx="31" cy="10" r="4" fill={lime} stroke={ink} strokeWidth="2" /></g>,
    negotiate: <g><path d="M5 9h20c5 0 8 3 8 8v1M35 31H15c-5 0-8-3-8-8v-1" {...stroke} strokeWidth="2.5" /><path d="m27 6 6 5-6 5M13 18l-6 5 6 5" {...stroke} stroke={coral} strokeWidth="2.5" /><circle cx="20" cy="20" r="4" fill={lime} /></g>,
    products: <g><rect x="8" y="5" width="24" height="30" rx="4" fill="none" stroke={ink} strokeWidth="2.4" /><path d="M14 15h12M14 21h12M14 27h7" {...stroke} strokeWidth="2" /><path d="M26 5v8l-4-2-4 2V5" fill={lime} stroke={ink} strokeWidth="1.8" /></g>,
    sell: <g><path d="M6 8h19v23H6z" {...stroke} strokeWidth="2.4" /><path d="M11 14h10M11 19h8" {...stroke} strokeWidth="2" /><path d="M19 27h14M28 22l5 5-5 5" {...stroke} stroke={coral} strokeWidth="2.6" /></g>,
    together: <g><path d="M6 9h18M6 17h18M6 25h18" {...stroke} strokeWidth="2.2" /><circle cx="30" cy="9" r="3" fill={lime} stroke={ink} strokeWidth="1.5" /><circle cx="30" cy="17" r="3" fill={coral} stroke={ink} strokeWidth="1.5" /><circle cx="30" cy="25" r="3" fill={lilac} stroke={ink} strokeWidth="1.5" /><path d="M6 32h25" {...stroke} strokeWidth="2" /></g>,
  }[kind];
  return <svg viewBox="0 0 40 40" className={className} aria-hidden="true" focusable="false">{scene}</svg>;
}

/** A flat workflow drawing for the home hero. */
export function AgentJourneyGraphic({ className = "" }: { className?: string }) {
  return <svg viewBox="0 0 520 360" className={className} aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid meet">
    <path d="M58 62h404M58 180h404M58 298h404" fill="none" stroke={ink} strokeWidth="1.5" opacity=".18" />
    <g transform="translate(34 42)">
      <rect x="0" y="0" width="132" height="68" rx="8" fill="#fff8f1" stroke={ink} strokeWidth="2" />
      <rect x="12" y="14" width="28" height="40" rx="4" fill={lime} stroke={ink} strokeWidth="1.8" />
      <path d="M52 20h64M52 34h54M52 48h60" {...stroke} strokeWidth="2.2" />
      <path d="M132 34h38" {...stroke} strokeWidth="2.5" />
      <path d="m162 27 8 7-8 7" {...stroke} strokeWidth="2.5" />
      <rect x="180" y="0" width="132" height="68" rx="8" fill={lilac} stroke={ink} strokeWidth="2" />
      <path d="M196 20h99M196 34h82M196 48h91" {...stroke} strokeWidth="2.2" />
      <path d="M312 34h38" {...stroke} strokeWidth="2.5" />
      <path d="m342 27 8 7-8 7" {...stroke} strokeWidth="2.5" />
      <rect x="360" y="0" width="76" height="68" rx="8" fill={lime} stroke={ink} strokeWidth="2" />
      <path d="m379 34 10 10 26-28" {...stroke} strokeWidth="3.5" />
    </g>
    <g transform="translate(58 146)">
      <rect x="0" y="0" width="142" height="68" rx="8" fill={peach} stroke={ink} strokeWidth="2" />
      <path d="M17 22h104M17 44h70" {...stroke} strokeWidth="2.2" />
      <path d="M142 34h62" {...stroke} strokeWidth="2.5" />
      <path d="m196 27 8 7-8 7" {...stroke} strokeWidth="2.5" />
      <rect x="216" y="0" width="142" height="68" rx="8" fill="#fff8f1" stroke={ink} strokeWidth="2" />
      <path d="M232 22h104M232 44h77" {...stroke} strokeWidth="2.2" />
      <path d="M358 34h55" {...stroke} stroke={coral} strokeWidth="3" />
      <circle cx="425" cy="34" r="10" fill={lime} stroke={ink} strokeWidth="2" />
    </g>
    <g transform="translate(82 252)">
      <rect x="0" y="0" width="90" height="60" rx="8" fill={sky} stroke={ink} strokeWidth="2" />
      <path d="M14 20h62M14 40h48" {...stroke} strokeWidth="2.2" />
      <path d="M90 30h68" {...stroke} strokeWidth="2.5" />
      <path d="m150 23 8 7-8 7" {...stroke} strokeWidth="2.5" />
      <path d="M174 30h102" {...stroke} strokeWidth="2" />
      <circle cx="185" cy="30" r="7" fill={lime} stroke={ink} strokeWidth="2" />
      <circle cx="225" cy="30" r="7" fill={coral} stroke={ink} strokeWidth="2" />
      <circle cx="265" cy="30" r="7" fill={lilac} stroke={ink} strokeWidth="2" />
      <path d="M276 30h46" {...stroke} strokeWidth="2.5" />
      <path d="m314 23 8 7-8 7" {...stroke} strokeWidth="2.5" />
      <rect x="334" y="0" width="92" height="60" rx="8" fill={pink} stroke={ink} strokeWidth="2" />
      <path d="M350 20h59M350 40h48" {...stroke} strokeWidth="2.2" />
    </g>
  </svg>;
}
