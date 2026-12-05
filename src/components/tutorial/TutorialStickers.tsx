import type { ReactNode } from "react";

/** Illustrazioni «sticker» del tutorial: solo colori del tema, così restano leggibili nei temi chiari e scuri. */
function Frame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 240 160" role="img" aria-label={label} className="h-full w-full" strokeLinecap="round" strokeLinejoin="round">
      <rect x="6" y="6" width="228" height="148" rx="26" className="fill-primary/10" />
      <circle cx="34" cy="34" r="16" className="fill-gold/25" />
      <circle cx="210" cy="128" r="22" className="fill-primary/15" />
      <Spark x={204} y={30} />
      <Spark x={30} y={126} small />
      {children}
    </svg>
  );
}

function Spark({ x, y, small }: { x: number; y: number; small?: boolean }) {
  const s = small ? 5 : 8;
  return <path d={`M${x} ${y - s}l${s / 3} ${s * 0.66} ${s * 0.66} ${s / 3}-${s * 0.66} ${s / 3}-${s / 3} ${s * 0.66}-${s / 3}-${s * 0.66}-${s * 0.66}-${s / 3} ${s * 0.66}-${s / 3}z`} className="fill-gold motion-safe:animate-pulse" />;
}

const ink = "stroke-foreground";
const card = "fill-background stroke-foreground";

function Padlock({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} strokeWidth="3">
      <path d="M-9 0v-8a9 9 0 0 1 18 0v8" fill="none" className={ink} />
      <rect x="-14" y="0" width="28" height="22" rx="5" className="fill-gold stroke-foreground" />
      <circle cx="0" cy="10" r="2.6" className="fill-foreground" />
    </g>
  );
}

function Person({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} strokeWidth="3">
      <circle cx="0" cy="-12" r="10" className={card} />
      <path d="M-17 22a17 17 0 0 1 34 0z" className="fill-primary/60 stroke-foreground" />
    </g>
  );
}

export function EncryptionSticker({ label }: { label: string }) {
  return (
    <Frame label={label}>
      <path d="M52 86h136" strokeWidth="3" strokeDasharray="2 9" className="stroke-primary" fill="none" />
      <Person x={42} y={84} />
      <Person x={198} y={84} />
      <g transform="rotate(-4 120 80)">
        <path d="M120 28l40 14v30c0 28-17 46-40 56-23-10-40-28-40-56V42z" strokeWidth="4" className="fill-primary stroke-foreground" />
        <path d="M120 40l28 10v22c0 21-12 35-28 43z" className="fill-background/25" />
        <Padlock x={120} y={68} scale={1.1} />
      </g>
    </Frame>
  );
}

export function KeysSticker({ label }: { label: string }) {
  return (
    <Frame label={label}>
      <g transform="rotate(6 160 82)" strokeWidth="3">
        <rect x="122" y="30" width="78" height="100" rx="8" className={card} />
        <path d="M134 50h54M134 64h54M134 78h34" className="stroke-foreground/50" fill="none" />
        <circle cx="176" cy="106" r="13" className="fill-primary stroke-foreground" />
        <path d="M170 106l4 4 8-9" className="stroke-primary-foreground" fill="none" />
      </g>
      <g transform="rotate(-28 84 84)" strokeWidth="4">
        <circle cx="62" cy="84" r="22" className="fill-gold stroke-foreground" />
        <circle cx="56" cy="84" r="7" className="fill-background stroke-foreground" />
        <path d="M84 78h54v12h-10v12h-12v-12h-10v10h-10v-10h-12z" className="fill-gold stroke-foreground" />
      </g>
    </Frame>
  );
}

export function AddressesSticker({ label }: { label: string }) {
  const stars = Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 6;
    return <circle key={i} cx={(120 + Math.cos(a) * 26).toFixed(1)} cy={(78 + Math.sin(a) * 26).toFixed(1)} r="2.6" className="fill-gold" />;
  });
  return (
    <Frame label={label}>
      <g strokeWidth="4">
        <circle cx="120" cy="78" r="44" className="fill-primary stroke-foreground" />
        <path d="M76 78h88M120 34c-22 26-22 62 0 88M120 34c22 26 22 62 0 88" strokeWidth="2" className="stroke-primary-foreground/40" fill="none" />
      </g>
      {stars}
      <g strokeWidth="3" className="font-mono" fontSize="13" fontWeight="700">
        <g transform="rotate(-8 50 44)">
          <rect x="18" y="32" width="60" height="26" rx="13" className={card} />
          <text x="48" y="50" textAnchor="middle" className="fill-foreground" stroke="none">.com</text>
        </g>
        <g transform="rotate(7 192 112)">
          <rect x="164" y="100" width="56" height="26" rx="13" className="fill-gold stroke-foreground" />
          <text x="192" y="118" textAnchor="middle" className="fill-gold-foreground" stroke="none">.eu</text>
        </g>
      </g>
      <g transform="translate(52 122) rotate(-6)" strokeWidth="3">
        <path d="M-24-10c8-6 16-6 24 0 8-6 16-6 24 0v8c0 10-8 14-14 14-5 0-8-4-10-8-2 4-5 8-10 8-6 0-14-4-14-14z" className={card} />
        <ellipse cx="-11" cy="0" rx="5" ry="3.5" className="fill-foreground" />
        <ellipse cx="11" cy="0" rx="5" ry="3.5" className="fill-foreground" />
      </g>
    </Frame>
  );
}

export function SecureLinkSticker({ label }: { label: string }) {
  return (
    <Frame label={label}>
      <g transform="rotate(-5 104 86)" strokeWidth="4">
        <rect x="40" y="46" width="128" height="84" rx="10" className={card} />
        <path d="M42 52l62 44 62-44" className={ink} fill="none" />
        <path d="M42 126l46-38M166 126l-46-38" strokeWidth="3" className="stroke-foreground/40" fill="none" />
        <circle cx="104" cy="96" r="15" className="fill-primary stroke-foreground" />
        <Padlock x={104} y={88} scale={0.55} />
      </g>
      <g transform="translate(184 62) rotate(10)" strokeWidth="3.5">
        <path d="M-18-30h36M-18 30h36" className={ink} fill="none" />
        <path d="M-14-30c0 16 10 22 14 30-4 8-14 14-14 30h28c0-16-10-22-14-30 4-8 14-14 14-30z" className={card} />
        <path d="M-8-22h16c-1 8-5 12-8 16-3-4-7-8-8-16z" className="fill-gold" />
        <path d="M-9 26c2-8 6-10 9-12 3 2 7 4 9 12z" className="fill-gold motion-safe:animate-pulse" />
      </g>
    </Frame>
  );
}

export function ChatSticker({ label }: { label: string }) {
  return (
    <Frame label={label}>
      <g transform="rotate(-4 96 70)" strokeWidth="4">
        <path d="M40 32h112a12 12 0 0 1 12 12v44a12 12 0 0 1-12 12H84l-24 20v-20H40a12 12 0 0 1-12-12V44a12 12 0 0 1 12-12z" className="fill-primary stroke-foreground" />
        <path d="M48 56h62M48 74h40" strokeWidth="5" className="stroke-primary-foreground/70" fill="none" />
        <Padlock x={138} y={58} scale={0.8} />
      </g>
      <g transform="rotate(5 170 108)" strokeWidth="4">
        <path d="M128 84h70a10 10 0 0 1 10 10v26a10 10 0 0 1-10 10h-8v14l-18-14h-44a10 10 0 0 1-10-10V94a10 10 0 0 1 10-10z" className={card} />
        <circle cx="140" cy="107" r="3.5" className="fill-foreground motion-safe:animate-pulse" />
        <circle cx="154" cy="107" r="3.5" className="fill-foreground/70" />
        <circle cx="168" cy="107" r="3.5" className="fill-foreground/40" />
      </g>
      <g transform="translate(196 50)" strokeWidth="3.5">
        <circle r="20" className="fill-gold stroke-foreground" />
        <path d="M0-11v11l8 5" className={ink} fill="none" />
        <path d="M-5-26h10" className={ink} fill="none" />
      </g>
    </Frame>
  );
}

export function SettingsSticker({ label }: { label: string }) {
  const teeth = Array.from({ length: 8 }, (_, i) => (
    <rect key={i} x="-6" y="-37" width="12" height="14" rx="3" transform={`rotate(${i * 45})`} className="fill-primary stroke-foreground" />
  ));
  return (
    <Frame label={label}>
      <g transform="rotate(-3 120 80)" strokeWidth="4">
        <rect x="34" y="28" width="172" height="106" rx="14" className={card} />
        <path d="M34 50h172" strokeWidth="3" className="stroke-foreground/40" fill="none" />
        <circle cx="48" cy="39" r="3" className="fill-foreground/50" stroke="none" />
        <circle cx="59" cy="39" r="3" className="fill-foreground/50" stroke="none" />
      </g>
      <g transform="translate(84 92)" strokeWidth="3.5">
        {teeth}
        <circle r="26" className="fill-primary stroke-foreground" />
        <circle r="9" className="fill-background stroke-foreground" />
      </g>
      <g strokeWidth="3.5">
        <rect x="132" y="64" width="54" height="26" rx="13" className="fill-gold stroke-foreground" />
        <circle cx="173" cy="77" r="9" className="fill-background stroke-foreground" />
        <path d="M141 73a6 6 0 1 0 7 8 7 7 0 0 1-7-8z" className="fill-gold-foreground" stroke="none" />
      </g>
      <g strokeWidth="3" className="font-mono" fontSize="12" fontWeight="700">
        <rect x="132" y="100" width="54" height="24" rx="6" className="fill-primary stroke-foreground" />
        <text x="159" y="117" textAnchor="middle" className="fill-primary-foreground" stroke="none">EU ★</text>
      </g>
    </Frame>
  );
}
