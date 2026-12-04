"use client";

import { useEffect, useId, useRef, useState } from "react";
import { mulberry32, photoUrl, type ArtStyle } from "@/lib/data";

type Props = {
  /** Photo id from lib/photos.ts. Without one, generated artwork is shown. */
  photo?: string;
  style: ArtStyle;
  seed: number;
  palette: string[];
  hint?: string; // usually the first trait value
  className?: string;
  /** Requested image width in CSS px (x2 is fetched for sharp screens). */
  w?: number;
  /** Load immediately instead of lazily (above-the-fold images). */
  eager?: boolean;
};

/**
 * Token media. Shows the token's own photo; if there is none (a user's new
 * mint) or it cannot load (offline, blocked), shows the generated SVG.
 */
export default function Artwork({ w = 360, eager, photo, ...p }: Props) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  // An image can fail before hydration, when onError is not yet attached.
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, []);
  if (failed || !photo) return <GenArt {...p} />;
  const px = Math.min(1600, Math.round(w * 2));
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={photoUrl(photo, px)}
      alt=""
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      onError={() => setFailed(true)}
      className={`${p.className ?? ""} object-cover bg-card-2`}
    />
  );
}

const f = (n: number) => +n.toFixed(2);

// Newer styles reuse the closest generator.
const GEN_ALIAS: Partial<Record<ArtStyle, ArtStyle>> = { villa: "house", avatar: "pass", sculpt: "solar", photo: "bauhaus" };

function GenArt({ style: raw, seed, palette, hint, className }: Omit<Props, "w" | "eager" | "photo">) {
  const style = GEN_ALIAS[raw] ?? raw;
  const uid = useId().replace(/[:«»]/g, "");
  const r = mulberry32(seed);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  let body: React.ReactNode = null;
  let defs: React.ReactNode = null;

  switch (style) {
    /* --------------------------------------------------------- ART */
    case "strata": {
      const pal = rotate(palette, Math.floor(r() * palette.length));
      const n = 7 + Math.floor(r() * 8);
      const bands = Array.from({ length: n }, (_, i) => {
        const y0 = (400 / n) * i - 10;
        const amp = 8 + r() * 34;
        const ph = r() * Math.PI * 2;
        const freq = 1 + r() * 2.2;
        let d = `M0 ${f(y0)}`;
        for (let x = 0; x <= 400; x += 20) d += ` L${x} ${f(y0 + Math.sin((x / 400) * Math.PI * freq + ph) * amp)}`;
        d += " L400 420 L0 420Z";
        return <path key={i} d={d} fill={pal[i % pal.length]} />;
      });
      body = (
        <>
          <rect width="400" height="400" fill={pal[0]} />
          {bands}
          <circle cx={f(80 + r() * 240)} cy={f(60 + r() * 120)} r={f(18 + r() * 30)} fill={pal[pal.length - 1]} opacity="0.9" />
        </>
      );
      break;
    }
    case "bauhaus": {
      const [paper, ...inks] = palette;
      const cells: React.ReactNode[] = [];
      for (let y = 0; y < 4; y++)
        for (let x = 0; x < 4; x++) {
          const X = x * 100, Y = y * 100;
          const bg = r() < 0.6 ? paper : pick(inks);
          let fg = pick(inks);
          if (fg === bg) fg = paper;
          const k = Math.floor(r() * 6);
          const rot = Math.floor(r() * 4) * 90;
          let shape: React.ReactNode;
          if (k === 0) shape = <circle cx={50} cy={50} r={38} fill={fg} />;
          else if (k === 1) shape = <path d="M0 100 A100 100 0 0 1 100 0 L100 100Z" fill={fg} />;
          else if (k === 2) shape = <path d="M0 50 A50 50 0 0 1 100 50Z" fill={fg} />;
          else if (k === 3) shape = <path d="M0 100 L50 10 L100 100Z" fill={fg} />;
          else if (k === 4) shape = <rect x={22} y={22} width={56} height={56} fill={fg} />;
          else shape = <g fill={fg}><rect x={0} y={0} width={50} height={50} /><rect x={50} y={50} width={50} height={50} /></g>;
          cells.push(
            <g key={`${x}${y}`} transform={`translate(${X} ${Y})`}>
              <rect width="100" height="100" fill={bg} />
              <g transform={`rotate(${rot} 50 50)`}>{shape}</g>
            </g>
          );
        }
      body = <>{cells}</>;
      break;
    }
    case "solar": {
      const [bg, a, b, c, paper] = palette;
      const cx = 200, cy = 170 + r() * 60;
      const rings = 5 + Math.floor(r() * 7);
      defs = (
        <linearGradient id={`sky${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={bg} />
          <stop offset="1" stopColor={c} />
        </linearGradient>
      );
      body = (
        <>
          <rect width="400" height="400" fill={`url(#sky${uid})`} />
          {Array.from({ length: rings }, (_, i) => (
            <circle key={i} cx={cx} cy={cy} r={f(150 - i * (130 / rings))} fill={[a, b, paper, c][i % 4]} opacity={f(0.55 + (i / rings) * 0.45)} />
          ))}
          <rect y={f(cy + 20 + r() * 40)} width="400" height="400" fill={bg} />
          {Array.from({ length: 9 }, (_, i) => (
            <rect key={i} x={f(40 + r() * 300)} y={f(cy + 40 + i * 14)} width={f(20 + r() * 120)} height="2" fill={b} opacity={f(0.25 + r() * 0.5)} />
          ))}
        </>
      );
      break;
    }
    case "flow": {
      const [bg, ...inks] = palette;
      const k1 = 0.006 + r() * 0.01, k2 = 0.006 + r() * 0.01, twist = r() * 6;
      const lines = Array.from({ length: 70 }, (_, i) => {
        let x = r() * 400, y = r() * 400;
        let d = `M${f(x)} ${f(y)}`;
        for (let s = 0; s < 40; s++) {
          const ang = Math.sin(x * k1 + twist) * 2 + Math.cos(y * k2 - twist) * 2;
          x += Math.cos(ang) * 7;
          y += Math.sin(ang) * 7;
          d += ` L${f(x)} ${f(y)}`;
        }
        return <path key={i} d={d} stroke={inks[i % inks.length]} strokeWidth={f(0.8 + r() * 2.4)} fill="none" strokeLinecap="round" opacity={f(0.5 + r() * 0.5)} />;
      });
      body = (
        <>
          <rect width="400" height="400" fill={bg} />
          {lines}
        </>
      );
      break;
    }

    /* ------------------------------------------------------- GAMES */
    case "dice": {
      const mats: Record<string, [string, string, string]> = {
        Obsidian: ["#1B1A22", "#3B3850", "#F3F0EA"],
        Jade: ["#1F6B54", "#3FD9A0", "#F3F0EA"],
        Ember: ["#B8391C", "#FF8A5B", "#1A0E0A"],
        Frost: ["#BFD9E6", "#F3F8FB", "#22313F"],
        Gold: ["#B5832F", "#F4C98B", "#2A1B12"],
      };
      const [base, light, pip] = mats[hint ?? ""] ?? pick(Object.values(mats));
      const bg = palette[0];
      defs = (
        <>
          <radialGradient id={`glow${uid}`} cx="0.5" cy="0.45" r="0.6">
            <stop offset="0" stopColor={palette[1]} stopOpacity="0.45" />
            <stop offset="1" stopColor={bg} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`die${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={light} />
            <stop offset="1" stopColor={base} />
          </linearGradient>
        </>
      );
      const die = (cx: number, cy: number, size: number, rot: number, v: number, key: string) => {
        const p = PIPS[v];
        return (
          <g key={key} transform={`translate(${cx} ${cy}) rotate(${rot})`}>
            <rect x={-size / 2 + 6} y={-size / 2 + 10} width={size} height={size} rx={size * 0.2} fill="#000" opacity="0.35" />
            <rect x={-size / 2} y={-size / 2} width={size} height={size} rx={size * 0.2} fill={`url(#die${uid})`} />
            <rect x={-size / 2 + 4} y={-size / 2 + 4} width={size - 8} height={size * 0.4} rx={size * 0.16} fill="#fff" opacity="0.08" />
            {p.map(([px, py], j) => (
              <circle key={j} cx={f(px * size * 0.28)} cy={f(py * size * 0.28)} r={f(size * 0.075)} fill={pip} />
            ))}
          </g>
        );
      };
      body = (
        <>
          <rect width="400" height="400" fill={bg} />
          <rect width="400" height="400" fill={`url(#glow${uid})`} />
          {Array.from({ length: 6 }, (_, i) => (
            <line key={i} x1="0" y1={300 + i * 18} x2="400" y2={300 + i * 18} stroke={palette[1]} strokeOpacity={0.08 + i * 0.02} />
          ))}
          {die(150, 210, 130, -14 + r() * 8, 1 + Math.floor(r() * 6), "a")}
          {die(262, 168, 104, 10 + r() * 14, 1 + Math.floor(r() * 6), "b")}
        </>
      );
      break;
    }
    case "board": {
      const [frame, wood, light, dark, felt] = palette;
      const tri = (x: number, top: boolean, c: string, k: number) => (
        <path key={k} d={top ? `M${x} 70 L${x + 26} 70 L${x + 13} 185Z` : `M${x} 330 L${x + 26} 330 L${x + 13} 215Z`} fill={c} />
      );
      const pts: React.ReactNode[] = [];
      for (let i = 0; i < 12; i++) {
        const x = 52 + i * 26 + (i >= 6 ? 20 : 0);
        pts.push(tri(x, true, i % 2 ? light : dark, i));
        pts.push(tri(x, false, i % 2 ? dark : light, i + 20));
      }
      const checkers = Array.from({ length: 10 }, (_, i) => {
        const col = Math.floor(r() * 12);
        const x = 52 + col * 26 + (col >= 6 ? 20 : 0) + 13;
        const top = r() < 0.5;
        const y = top ? 84 + (i % 3) * 22 : 316 - (i % 3) * 22;
        return <circle key={i} cx={x} cy={y} r="11" fill={i % 2 ? "#F3F0EA" : "#151515"} stroke={wood} strokeWidth="2" />;
      });
      body = (
        <>
          <rect width="400" height="400" fill={frame} />
          <rect x="30" y="50" width="340" height="300" rx="10" fill={wood} />
          <rect x="44" y="64" width="146" height="272" rx="4" fill={felt} />
          <rect x="210" y="64" width="146" height="272" rx="4" fill={felt} />
          {pts}
          {checkers}
          <rect x="184" y="180" width="32" height="32" rx="7" fill="#F3F0EA" />
          <text x="200" y="202" textAnchor="middle" fontSize="13" fontWeight="700" fill="#151515" fontFamily="ui-monospace, monospace">64</text>
        </>
      );
      break;
    }
    case "chess": {
      const [bg, accent, paper, glowC] = palette;
      const glyphs: Record<string, string> = { Pawn: "♟", Knight: "♞", Bishop: "♝", Rook: "♜", Queen: "♛", King: "♚" };
      const g = glyphs[hint ?? ""] ?? pick(Object.values(glyphs));
      const light = r() < 0.5;
      defs = (
        <>
          <linearGradient id={`piece${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={light ? paper : glowC} />
            <stop offset="1" stopColor={light ? accent : bg} />
          </linearGradient>
          <radialGradient id={`halo${uid}`} cx="0.5" cy="0.42" r="0.5">
            <stop offset="0" stopColor={accent} stopOpacity="0.5" />
            <stop offset="1" stopColor={bg} stopOpacity="0" />
          </radialGradient>
        </>
      );
      const floor: React.ReactNode[] = [];
      for (let row = 0; row < 5; row++)
        for (let col = 0; col < 10; col++) {
          const y0 = 290 + row * 22, y1 = y0 + 22;
          const sx = (y: number) => (x: number) => 200 + (x - 200) * (0.6 + (y - 290) / 200);
          const s0 = sx(y0), s1 = sx(y1);
          const x0 = col * 40, x1 = x0 + 40;
          floor.push(
            <path key={`${row}${col}`} d={`M${f(s0(x0))} ${y0} L${f(s0(x1))} ${y0} L${f(s1(x1))} ${y1} L${f(s1(x0))} ${y1}Z`} fill={(row + col) % 2 ? paper : accent} opacity={(row + col) % 2 ? 0.1 : 0.22} />
          );
        }
      body = (
        <>
          <rect width="400" height="400" fill={bg} />
          <rect width="400" height="400" fill={`url(#halo${uid})`} />
          {floor}
          <ellipse cx="200" cy="300" rx="80" ry="14" fill="#000" opacity="0.45" />
          <text x="200" y="300" textAnchor="middle" fontSize="230" fill={`url(#piece${uid})`} stroke={accent} strokeOpacity="0.6" strokeWidth="1.5" fontFamily="'DejaVu Sans','Segoe UI Symbol','Noto Sans Symbols 2',serif">{g}</text>
        </>
      );
      break;
    }
    case "pass": {
      const tierColors: Record<string, [string, string]> = {
        Bronze: ["#7A4A2A", "#E8A87C"],
        Silver: ["#5D6670", "#DCE3EA"],
        Gold: ["#8A6420", "#F4C98B"],
        Founder: ["#3B2A8A", "#9C8CFF"],
      };
      const [c0, c1] = tierColors[hint ?? ""] ?? [palette[0], palette[1]];
      defs = (
        <>
          <linearGradient id={`card${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={c1} />
            <stop offset="1" stopColor={c0} />
          </linearGradient>
          <linearGradient id={`holo${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#9C8CFF" />
            <stop offset="0.5" stopColor="#3FD9A0" />
            <stop offset="1" stopColor="#FF6B3D" />
          </linearGradient>
        </>
      );
      body = (
        <>
          <rect width="400" height="400" fill="#0F1115" />
          <g transform={`rotate(${f(-8 + r() * 4)} 200 200)`}>
            <rect x="70" y="50" width="260" height="300" rx="22" fill={`url(#card${uid})`} />
            {Array.from({ length: 7 }, (_, i) => (
              <rect key={i} x="70" y={70 + i * 40} width="260" height="10" fill={`url(#holo${uid})`} opacity="0.16" />
            ))}
            <text x="96" y="104" fontSize="16" fontWeight="700" fill="#0F1115" opacity="0.75" fontFamily="ui-monospace, monospace" letterSpacing="2">LIQUEN ARENA</text>
            <text x="92" y="230" fontSize="110" fontWeight="800" fill="#0F1115" fontFamily="system-ui, sans-serif">S01</text>
            <rect x="96" y="272" width="130" height="30" rx="15" fill="#0F1115" />
            <text x="161" y="292" textAnchor="middle" fontSize="13" fontWeight="700" fill={c1} fontFamily="ui-monospace, monospace" letterSpacing="1.5">{(hint ?? "PASS").toUpperCase()}</text>
            <circle cx="296" cy="96" r="14" fill="none" stroke="#0F1115" strokeOpacity="0.6" strokeWidth="3" />
          </g>
        </>
      );
      break;
    }

    /* ------------------------------------------------------ ESTATE */
    default: {
      body = <Estate kind={style} seed={seed} palette={palette} uid={uid} />;
    }
  }

  return (
    <svg viewBox="0 0 400 400" className={className} preserveAspectRatio="xMidYMid slice" role="img" aria-hidden="true">
      <defs>
        {defs}
        <filter id={`grain${uid}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.09 0" />
        </filter>
      </defs>
      {body}
      <rect width="400" height="400" filter={`url(#grain${uid})`} />
    </svg>
  );
}

const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

function rotate<T>(a: T[], k: number) {
  return [...a.slice(k), ...a.slice(0, k)];
}

/* Architectural elevations — one generator, four building types. */
function Estate({ kind, seed, palette, uid }: { kind: ArtStyle; seed: number; palette: string[]; uid: string }) {
  // Own PRNG per render: a shared stateful generator would advance across
  // React Strict Mode double-renders and break hydration.
  const r = mulberry32(seed);
  const [sand, accent, ink, glass, paper] = palette;
  const hours = [
    { top: "#F7C59F", bot: "#FBE7D3", sun: "#FF9F68", lit: 0.1 },   // dawn
    { top: "#8EC5E8", bot: "#E3F1F8", sun: "#FFF1C1", lit: 0 },     // day
    { top: "#F08A5D", bot: "#F9D29D", sun: "#FFE3A3", lit: 0.35 },  // dusk
    { top: "#0E1B33", bot: "#2B3E63", sun: "#F3F0EA", lit: 0.7 },   // night
  ];
  const h = hours[Math.floor(r() * hours.length)];
  const night = h.lit > 0.5;
  const win = (x: number, y: number, w: number, hh: number, k: string) => (
    <rect key={k} x={f(x)} y={f(y)} width={f(w)} height={f(hh)} fill={r() < h.lit ? "#FFD27A" : glass} opacity={night ? 0.95 : 0.85} />
  );
  const sky = (
    <>
      <linearGradient id={`esky${uid}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={h.top} />
        <stop offset="1" stopColor={h.bot} />
      </linearGradient>
      <rect width="400" height="400" fill={`url(#esky${uid})`} />
      <circle cx={f(60 + r() * 280)} cy={f(60 + r() * 60)} r={night ? 16 : 26} fill={h.sun} opacity="0.95" />
    </>
  );
  const ground = <rect y="330" width="400" height="70" fill={night ? "#141B26" : sand} />;
  const parts: React.ReactNode[] = [];

  // distant skyline silhouettes
  for (let i = 0; i < 9; i++) {
    const w = 30 + r() * 40, hh = 40 + r() * 110;
    parts.push(<rect key={`bg${i}`} x={f(i * 46 - 10)} y={f(330 - hh)} width={f(w)} height={f(hh)} fill={ink} opacity={night ? 0.55 : 0.16} />);
  }

  if (kind === "house") {
    parts.push(<rect key="m1" x="60" y="220" width="200" height="110" fill={paper} />);
    parts.push(<rect key="m2" x="200" y="170" width="140" height="160" fill={paper} />);
    parts.push(<rect key="roof1" x="50" y="210" width="220" height="12" fill={ink} />);
    parts.push(<rect key="roof2" x="190" y="160" width="160" height="12" fill={ink} />);
    parts.push(win(80, 240, 160, 70, "g1"));
    parts.push(win(218, 186, 104, 60, "g2"));
    parts.push(win(218, 260, 48, 70, "g3"));
    parts.push(<rect key="acc" x="276" y="260" width="46" height="70" fill={accent} />);
    parts.push(<rect key="pool" x="40" y="342" width="190" height="20" rx="4" fill="#5EC4D6" opacity="0.85" />);
    parts.push(<path key="cact" d="M360 330 v-46 m0 18 h-10 v-12 m10 22 h8 v-16" stroke="#4E7A4A" strokeWidth="7" strokeLinecap="round" fill="none" />);
  } else if (kind === "lofts") {
    const lf = 3 + Math.floor(r() * 3);
    const ltop = 330 - lf * 40 - 20;
    parts.push(<rect key="b" x="30" y={ltop} width="340" height={330 - ltop} fill={accent} />);
    parts.push(<rect key="c" x="24" y={ltop - 8} width="352" height="12" fill={ink} />);
    for (let row = 0; row < lf; row++)
      for (let col = 0; col < 8; col++) parts.push(win(46 + col * 41, ltop + 16 + row * 40, 26, 26, `w${row}${col}`));
    parts.push(<text key="t" x="200" y={ltop - 13} textAnchor="middle" fontSize="12" fontWeight="700" letterSpacing="4" fill={ink} fontFamily="ui-monospace, monospace">HARBORLINE</text>);
    parts.push(<rect key="water" y="345" width="400" height="55" fill="#3E6B82" />);
    for (let i = 0; i < 6; i++) parts.push(<rect key={`wv${i}`} x={f(r() * 360)} y={f(352 + r() * 40)} width={f(20 + r() * 40)} height="2" fill="#fff" opacity="0.35" />);
  } else if (kind === "mixed") {
    const floors = 4 + Math.floor(r() * 4);
    const top = 280 - floors * 30 - 6;
    parts.push(<rect key="b" x="70" y={top} width="260" height={330 - top} fill={paper} />);
    parts.push(<rect key="side" x="330" y={top + 40} width="40" height={290 - top} fill={glass} opacity="0.8" />);
    if (r() < 0.5) parts.push(<rect key="crown" x="150" y={top - 22} width="100" height="22" fill={ink} />);
    for (let row = 0; row < floors; row++)
      for (let col = 0; col < 6; col++) parts.push(win(84 + col * 41, top + 14 + row * 30, 30, 18, `w${row}${col}`));
    parts.push(<rect key="base" x="70" y="280" width="260" height="50" fill={ink} />);
    for (let i = 0; i < 4; i++) {
      parts.push(<rect key={`sf${i}`} x={80 + i * 63} y="290" width="54" height="40" fill={glass} opacity="0.9" />);
      parts.push(<path key={`aw${i}`} d={`M${76 + i * 63} 284 h62 l-6 10 h-50z`} fill={i % 2 ? accent : sand} />);
    }
  } else {
    // "tower" — mediterranean courtyard house + tower
    parts.push(<rect key="b" x="70" y="200" width="260" height="130" fill={paper} />);
    parts.push(<rect key="tw" x="230" y="120" width="70" height="210" fill={paper} />);
    parts.push(<path key="r1" d="M60 204 L200 160 L340 204Z" fill={accent} />);
    parts.push(<path key="r2" d="M222 124 L265 92 L308 124Z" fill={accent} />);
    for (let i = 0; i < 4; i++) parts.push(<path key={`ar${i}`} d={`M${90 + i * 34} 330 v-44 a12 12 0 0 1 24 0 v44z`} fill={glass} opacity="0.9" />);
    parts.push(win(246, 150, 38, 30, "tw1"));
    parts.push(win(246, 200, 38, 30, "tw2"));
    parts.push(<circle key="tree" cx="40" cy="290" r="34" fill="#6E8B5B" />);
    parts.push(<rect key="trunk" x="37" y="300" width="6" height="30" fill="#4A3A2A" />);
  }

  return (
    <>
      {sky}
      {parts.slice(0, 9)}
      {ground}
      {parts.slice(9)}
    </>
  );
}
