"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BadgeCheck, X } from "lucide-react";
import { CATEGORY_META, fmtNum, fmtUsd, hashStr, mulberry32, tezToUsd, type Category } from "@/lib/data";

/* ----------------------------------------------------------- Tez mark -- */
export function TezMark({ className = "w-[0.8em] h-[0.8em]" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-label="tez">
      <path d="M3 3.2h9.5" />
      <path d="M6.2 1.2v4.2" />
      <path d="M3.6 6.6h8.6L7.2 10.4" />
      <path d="M7.2 10.4c3.4-.6 5.6.5 5.6 2.2 0 1.6-1.6 2.4-3.3 2.4-1.4 0-2.4-.6-2.9-1.4" />
    </svg>
  );
}

export function Tez({ v, className = "", usd = false, compact = true }: { v: number | null | undefined; className?: string; usd?: boolean; compact?: boolean }) {
  if (v == null) return <span className={`text-dim ${className}`}>—</span>;
  return (
    <span className={`num inline-flex items-baseline gap-1 ${className}`}>
      <TezMark className="w-[0.78em] h-[0.78em] self-center opacity-80" />
      {v > 0 && v < 1 ? v.toLocaleString("en-US", { maximumFractionDigits: 4 }) : compact ? fmtNum(v) : v.toLocaleString("en-US", { maximumFractionDigits: 2 })}
      {usd && <span className="text-muted text-[0.85em] ml-1">{fmtUsd(tezToUsd(v))}</span>}
    </span>
  );
}

export function Change({ v, className = "" }: { v: number; className?: string }) {
  const tone = v > 0 ? "text-mint" : v < 0 ? "text-rose" : "text-muted";
  return (
    <span className={`num ${tone} ${className}`}>
      {v > 0 ? "+" : ""}
      {v.toFixed(1)}%
    </span>
  );
}

/* ------------------------------------------------------------- Avatar -- */
export function Avatar({ addr, size = 28, className = "" }: { addr: string; size?: number; className?: string }) {
  const r = mulberry32(hashStr(addr));
  const hues = [r() * 360, r() * 360];
  return (
    <span
      className={`inline-block shrink-0 rounded-full ring-1 ring-line-2 ${className}`}
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at ${30 + r() * 40}% ${20 + r() * 40}%, hsl(${hues[0]} 85% 70%), transparent 60%), conic-gradient(from ${r() * 360}deg, hsl(${hues[0]} 70% 55%), hsl(${hues[1]} 70% 45%), hsl(${hues[0]} 70% 55%))`,
      }}
    />
  );
}

export function Verified({ className = "w-4 h-4" }: { className?: string }) {
  return <BadgeCheck className={`${className} text-brand fill-brand/15`} aria-label="Verified" />;
}

export function CatBadge({ cat, className = "" }: { cat: Category; className?: string }) {
  const m = CATEGORY_META[cat];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 h-6 text-[11px] font-semibold uppercase tracking-wider ${className}`} style={{ color: m.color, background: `color-mix(in oklab, ${m.color} 14%, transparent)` }}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: m.color }} />
      {m.short}
    </span>
  );
}

/* ------------------------------------------------------------- Charts -- */
export function Sparkline({ data, className = "w-24 h-8", tone }: { data: number[]; className?: string; tone?: "up" | "down" }) {
  const min = Math.min(...data), max = Math.max(...data);
  const up = tone ? tone === "up" : data[data.length - 1] >= data[0];
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${30 - ((v - min) / (max - min || 1)) * 26 - 2}`).join(" ");
  const color = up ? "var(--mint)" : "var(--rose)";
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className={className}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

export function AreaChart({ data, height = 220, labels }: { data: number[]; height?: number; labels?: (i: number) => string }) {
  const [hover, setHover] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const min = Math.min(...data) * 0.96, max = Math.max(...data) * 1.02;
  const W = 600, H = height;
  const x = (i: number) => (i / (data.length - 1)) * W;
  const y = (v: number) => H - ((v - min) / (max - min || 1)) * (H - 20) - 6;
  const line = data.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const id = useMemo(() => "ac" + hashStr(data.join(",")), [data]);
  const up = data[data.length - 1] >= data[0];
  const color = up ? "var(--mint)" : "var(--rose)";
  return (
    <div
      ref={ref}
      className="relative w-full select-none"
      style={{ height }}
      onMouseLeave={() => setHover(null)}
      onMouseMove={(e) => {
        const b = ref.current!.getBoundingClientRect();
        const i = Math.round(((e.clientX - b.left) / b.width) * (data.length - 1));
        setHover(Math.max(0, Math.min(data.length - 1, i)));
      }}
    >
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.28" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((g) => (
          <line key={g} x1="0" x2={W} y1={H * g} y2={H * g} stroke="var(--line)" vectorEffect="non-scaling-stroke" strokeDasharray="3 5" />
        ))}
        <path d={`${line} L${W} ${H} L0 ${H}Z`} fill={`url(#${id})`} />
        <path d={line} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        {hover != null && <line x1={x(hover)} x2={x(hover)} y1="0" y2={H} stroke="var(--line-2)" vectorEffect="non-scaling-stroke" />}
      </svg>
      {hover != null && (
        <>
          <span className="absolute w-2.5 h-2.5 -ml-[5px] -mt-[5px] rounded-full ring-4 ring-bg" style={{ left: `${(hover / (data.length - 1)) * 100}%`, top: y(data[hover]), background: color }} />
          <div className="absolute top-0 -translate-x-1/2 rounded-lg bg-fg text-bg px-2 py-1 text-xs pointer-events-none whitespace-nowrap" style={{ left: `clamp(40px, ${(hover / (data.length - 1)) * 100}%, calc(100% - 40px))` }}>
            <Tez v={data[hover]} compact={false} className="font-semibold" /> {labels && <span className="opacity-60 ml-1">{labels(hover)}</span>}
          </div>
        </>
      )}
    </div>
  );
}

export function Bars({ data, height = 120 }: { data: number[]; height?: number }) {
  const max = Math.max(...data);
  return (
    <div className="flex items-end gap-[3px] w-full" style={{ height }}>
      {data.map((v, i) => (
        <div key={i} className="flex-1 rounded-t-[3px] bg-violet/70 hover:bg-violet transition-colors" style={{ height: `${(v / max) * 100}%` }} title={fmtNum(v)} />
      ))}
    </div>
  );
}

/* ---------------------------------------------------------- Countdown -- */
export function useCountdown(startSec: number) {
  const [left, setLeft] = useState(startSec);
  useEffect(() => {
    if (startSec <= 0) return;
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [startSec]);
  const d = Math.floor(left / 86400), h = Math.floor((left % 86400) / 3600), m = Math.floor((left % 3600) / 60), s = left % 60;
  return { left, d, h, m, s };
}

export function Countdown({ sec, className = "" }: { sec: number; className?: string }) {
  const { d, h, m, s } = useCountdown(sec);
  const p = (n: number) => String(n).padStart(2, "0");
  return (
    <span className={`num ${className}`}>
      {d > 0 && `${d}d `}
      {p(h)}:{p(m)}:{p(s)}
    </span>
  );
}

/* -------------------------------------------------------------- Modal -- */
export function Modal({ open, onClose, children, title, wide = false }: { open: boolean; onClose: () => void; children: React.ReactNode; title?: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", k);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-6" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className={`rise relative w-full ${wide ? "sm:max-w-2xl" : "sm:max-w-md"} max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-line-2 bg-card shadow-2xl`}>
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 pt-5 pb-3 bg-card">
          <div className="display text-xl font-semibold">{title}</div>
          <button onClick={onClose} className="w-9 h-9 grid place-items-center rounded-full hover:bg-card-2 text-muted" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-6 pb-6">{children}</div>
      </div>
    </div>
  );
}

export function Stat({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <div className="label mb-1">{label}</div>
      <div className="text-[15px] font-semibold">{children}</div>
    </div>
  );
}

export function Empty({ title, body, action }: { title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="panel grid place-items-center text-center px-6 py-16">
      <div className="w-12 h-12 rounded-2xl bg-card-2 grid place-items-center mb-4">
        <TezMark className="w-6 h-6 text-dim" />
      </div>
      <div className="display text-xl font-semibold">{title}</div>
      {body && <p className="text-muted text-sm mt-1 max-w-sm">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
