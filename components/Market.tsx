"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { TezMark } from "@/components/ui";
import { RANGES, fmtPrice, rangeOf, useMarkets, useSeries, type Coin, type FeedStatus, type Range } from "@/lib/market";

/* ------------------------------------------------------------- pieces -- */
export function CoinIcon({ coin, className = "w-7 h-7 text-[13px]" }: { coin: Pick<Coin, "id" | "color" | "glyph">; className?: string }) {
  return (
    <span
      aria-hidden
      className={`shrink-0 grid place-items-center rounded-full font-semibold leading-none ${className}`}
      style={{ color: coin.color, background: `color-mix(in oklab, ${coin.color} 16%, transparent)`, boxShadow: `inset 0 0 0 1px color-mix(in oklab, ${coin.color} 35%, transparent)` }}
    >
      {coin.id === "tezos" ? <TezMark className="w-[55%] h-[55%]" /> : coin.glyph}
    </span>
  );
}

/** A price that flashes green or red when it moves. */
export function LivePrice({ v, className = "" }: { v: number | undefined; className?: string }) {
  const prev = useRef(v);
  const dir = v != null && prev.current != null && v !== prev.current ? (v > prev.current ? "up" : "down") : null;
  useEffect(() => {
    prev.current = v;
  }, [v]);
  if (v == null) return <span className={`num inline-block rounded bg-card-2 text-transparent animate-pulse ${className}`}>$0.0000</span>;
  return (
    <span key={dir ? v : "s"} className={`num ${dir ? `px-flash-${dir}` : ""} ${className}`}>
      {fmtPrice(v)}
    </span>
  );
}

export function Pct({ v, className = "" }: { v: number | undefined; className?: string }) {
  if (v == null) return <span className={`num text-dim ${className}`}>—</span>;
  return (
    <span className={`num ${v >= 0 ? "text-mint" : "text-rose"} ${className}`}>
      {v >= 0 ? "▲" : "▼"} {Math.abs(v).toFixed(2)}%
    </span>
  );
}

export function FeedBadge({ status, className = "" }: { status: FeedStatus; className?: string }) {
  const tone = status === "live" ? "bg-mint/12 text-mint" : "bg-card-2 text-dim";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2 h-5 text-[10px] font-semibold uppercase tracking-wider ${tone} ${className}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${status === "live" ? "bg-mint live-dot" : "bg-dim"}`} />
      {status === "live" ? "Live · Coinbase" : status === "offline" ? "Sample data" : "Connecting"}
    </span>
  );
}

/* ------------------------------------------------------------- Ticker -- */
// Three copies of the list scroll right to left; the loop is seamless because
// the track moves exactly one copy's width. Hover or focus pauses it.
export function TokenTicker() {
  const { coins, status } = useMarkets();
  return (
    <div className="relative border-b border-line bg-bg/60 backdrop-blur-md">
      <div className="mx-auto max-w-[1480px] flex items-center h-11">
        <div className="shrink-0 flex items-center gap-2 pl-4 sm:pl-6 pr-4 h-full border-r border-line text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
          <span className={`w-1.5 h-1.5 rounded-full ${status === "live" ? "bg-mint live-dot" : "bg-dim"}`} />
          {status === "live" ? "Live" : status === "offline" ? "Sample" : "…"}
        </div>
        <nav aria-label="Token prices" className="tk flex-1 min-w-0 h-full overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]">
          <div className="tk-track flex w-max h-full">
            {[0, 1, 2].map((k) => (
              <div key={k} className="tk-copy flex items-center h-full" aria-hidden={k > 0 || undefined}>
                {coins.map((c) => (
                  <Link
                    key={c.id}
                    href={`/markets/${c.id}`}
                    tabIndex={k > 0 ? -1 : undefined}
                    title={`${c.name}: open the chart`}
                    className="tk-item flex items-center gap-2 mx-1 px-3 h-8 rounded-full text-[13px] text-muted whitespace-nowrap outline-none"
                  >
                    <CoinIcon coin={c} className="w-5 h-5 text-[10px]" />
                    <span className="font-semibold tracking-wide text-fg">{c.symbol}</span>
                    <LivePrice v={c.q?.price} />
                    <Pct v={c.q?.change24h} className="text-[12px]" />
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- Chart -- */
export function RangeTabs({ range, onRange, className = "" }: { range: Range; onRange: (r: Range) => void; className?: string }) {
  return (
    <div className={`flex rounded-full border border-line p-0.5 ${className}`} role="group" aria-label="Chart range">
      {RANGES.map((r) => (
        <button
          key={r.k}
          onClick={() => onRange(r.k)}
          aria-pressed={range === r.k}
          title={r.title}
          className={`px-3 h-7 rounded-full text-[11.5px] font-semibold num ${range === r.k ? "bg-brand text-brand-ink" : "text-muted hover:text-fg"}`}
        >
          {r.label}
        </button>
      ))}
    </div>
  );
}

export function fmtTime(t: number, range: Range, long = false) {
  const d = new Date(t);
  if (range === "1H" || range === "1D") return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }) + (long ? " · " + d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "");
  if (range === "1M") return d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + (long ? " · " + d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }) : "");
  if (long) return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  return d.toLocaleDateString("en-US", { month: "short" }) + " '" + String(d.getFullYear()).slice(2);
}

/** SVG price chart with a hover crosshair. Calls onHover with the point under the cursor. */
export function ChartPlot({ pts, range, height, big = false, onHover, label }: { pts: [number, number][]; range: Range; height: number; big?: boolean; onHover?: (p: [number, number] | null) => void; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [hover, setHover] = useState<number | null>(null);
  const PADR = big ? 70 : 58;
  const PADB = 24;
  const H = height;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const geo = useMemo(() => {
    if (!w || pts.length < 2) return null;
    const ys = pts.map((p) => p[1]);
    let min = Math.min(...ys);
    let max = Math.max(...ys);
    const padY = (max - min || max * 0.01) * 0.12;
    min -= padY;
    max += padY;
    const t0 = pts[0][0];
    const t1 = pts[pts.length - 1][0];
    const iw = w - PADR;
    const ih = H - PADB;
    const X = (t: number) => ((t - t0) / (t1 - t0 || 1)) * iw;
    const Y = (v: number) => 8 + (1 - (v - min) / (max - min || 1)) * (ih - 14);
    const line = pts.map((p, i) => `${i ? "L" : "M"}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join("");
    const area = `${line} L${iw} ${ih} L0 ${ih} Z`;
    const nY = big ? 6 : 4;
    const ticksY = Array.from({ length: nY }, (_, k) => min + ((max - min) * (k + 0.5)) / nY);
    const fx = big ? [0, 0.2, 0.4, 0.6, 0.8, 0.97] : [0, 0.34, 0.66, 0.95];
    const ticksX = fx.map((f) => t0 + (t1 - t0) * f);
    return { X, Y, line, area, ticksY, ticksX, iw, ih };
  }, [pts, w, H, PADR, big]);

  const shown = hover != null ? pts[Math.min(hover, pts.length - 1)] : null;
  const last = pts[pts.length - 1];

  return (
    <div ref={box} className="relative select-none" style={{ height: H }}>
      {!geo ? (
        <div className="absolute inset-0 rounded-xl bg-card-2/50 animate-pulse" />
      ) : (
        <svg
          width={w}
          height={H}
          className="block touch-none"
          role="img"
          aria-label={label}
          onPointerMove={(e) => {
            const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
            let lo = 0;
            let hi = pts.length - 1;
            while (hi - lo > 1) {
              const mid = (lo + hi) >> 1;
              if (geo.X(pts[mid][0]) < x) lo = mid;
              else hi = mid;
            }
            const i = Math.abs(geo.X(pts[lo][0]) - x) < Math.abs(geo.X(pts[hi][0]) - x) ? lo : hi;
            setHover(i);
            onHover?.(pts[i]);
          }}
          onPointerLeave={() => {
            setHover(null);
            onHover?.(null);
          }}
        >
          <defs>
            <linearGradient id={`pc-fill-${big ? "b" : "s"}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--brand)" stopOpacity={big ? 0.32 : 0.38} />
              <stop offset="1" stopColor="var(--brand)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`pc-line-${big ? "b" : "s"}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="var(--brand-deep)" />
              <stop offset="0.6" stopColor="var(--brand)" />
              <stop offset="1" stopColor="var(--brand-2)" />
            </linearGradient>
          </defs>
          {geo.ticksY.map((v) => (
            <g key={v}>
              <line x1={0} x2={geo.iw} y1={geo.Y(v)} y2={geo.Y(v)} stroke="var(--line)" strokeDasharray="2 4" />
              <text x={geo.iw + 8} y={geo.Y(v) + 3.5} fontSize={big ? 11.5 : 10.5} fill="var(--dim)" className="num">
                {fmtPrice(v)}
              </text>
            </g>
          ))}
          {geo.ticksX.map((t, i) => (
            <text key={t} x={geo.X(t)} y={H - 6} fontSize={big ? 11.5 : 10.5} fill="var(--dim)" textAnchor={i ? "middle" : "start"} className="num">
              {fmtTime(t, range)}
            </text>
          ))}
          <path d={geo.area} fill={`url(#pc-fill-${big ? "b" : "s"})`} />
          <path d={geo.line} fill="none" stroke={`url(#pc-line-${big ? "b" : "s"})`} strokeWidth={big ? 2.2 : 2} strokeLinejoin="round" style={{ filter: "drop-shadow(0 0 6px color-mix(in oklab, var(--brand) 70%, transparent))" }} />
          {shown ? (
            <g>
              <line x1={geo.X(shown[0])} x2={geo.X(shown[0])} y1={0} y2={geo.ih} stroke="var(--line-2)" />
              <line x1={0} x2={geo.iw} y1={geo.Y(shown[1])} y2={geo.Y(shown[1])} stroke="var(--line-2)" strokeDasharray="3 3" />
              <circle cx={geo.X(shown[0])} cy={geo.Y(shown[1])} r={4.5} fill="var(--bg)" stroke="var(--brand-2)" strokeWidth="2" />
            </g>
          ) : (
            <g>
              <line x1={0} x2={geo.iw} y1={geo.Y(last[1])} y2={geo.Y(last[1])} stroke="var(--brand-2)" strokeOpacity=".35" strokeDasharray="2 3" />
              <circle cx={geo.X(last[0])} cy={geo.Y(last[1])} r={7} fill="var(--brand-2)" opacity=".25" className="live-dot" />
              <circle cx={geo.X(last[0])} cy={geo.Y(last[1])} r={3} fill="var(--brand-2)" />
            </g>
          )}
          {big && (
            <g transform={`translate(${geo.iw + 2} ${Math.max(10, Math.min(geo.ih - 10, geo.Y((shown ?? last)[1])))})`}>
              <rect x={0} y={-10} width={PADR - 4} height={20} rx={6} fill={shown ? "var(--card-2)" : "var(--brand)"} />
              <text x={(PADR - 4) / 2} y={4} fontSize="11" textAnchor="middle" fill={shown ? "var(--fg)" : "var(--brand-ink)"} className="num" fontWeight={600}>
                {fmtPrice((shown ?? last)[1])}
              </text>
            </g>
          )}
        </svg>
      )}
    </div>
  );
}

/* ------------------------------------------------------ Home: compact -- */
export function HeroChart({ coinId = "tezos" }: { coinId?: string }) {
  const { coins, status } = useMarkets();
  const coin = coins.find((c) => c.id === coinId) ?? coins[0];
  const [range, setRange] = useState<Range>("1D");
  const { pts, live } = useSeries(coin.id, range, coin.q?.price);
  const [hover, setHover] = useState<[number, number] | null>(null);
  const first = pts[0]?.[1];
  const last = pts[pts.length - 1]?.[1] ?? coin.q?.price;
  const chg = first && last ? ((last - first) / first) * 100 : undefined;

  return (
    <div className="relative rounded-2xl border border-line bg-card/55 backdrop-blur-md p-4 sm:p-5 shadow-[var(--shadow)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[12px] text-muted">
            <CoinIcon coin={coin} className="w-5 h-5 text-[10px]" />
            <span className="font-semibold text-fg tracking-wide">{coin.symbol}/USD</span>
            <FeedBadge status={live ? "live" : status === "connecting" && !pts.length ? "connecting" : status} />
          </div>
          <div className="mt-1 flex items-baseline gap-3">
            {hover ? <span className="num text-[26px] font-semibold tracking-tight">{fmtPrice(hover[1])}</span> : <LivePrice v={last} className="text-[26px] font-semibold tracking-tight" />}
            {hover ? <span className="num text-[12px] text-muted">{fmtTime(hover[0], range, true)}</span> : <Pct v={chg} className="text-[13px]" />}
            {!hover && <span className="text-[12px] text-dim">{rangeOf(range).title.toLowerCase()}</span>}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <RangeTabs range={range} onRange={setRange} />
        </div>
      </div>
      <div className="mt-3">
        <ChartPlot pts={pts} range={range} height={150} onHover={setHover} label={`${coin.name} price, ${rangeOf(range).title.toLowerCase()}`} />
      </div>
      <Link href={`/markets/${coin.id}`} className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] text-muted hover:text-fg">
        All networks and full chart <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </div>
  );
}
