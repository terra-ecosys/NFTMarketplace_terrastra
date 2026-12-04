"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { ChartPlot, CoinIcon, FeedBadge, LivePrice, Pct, RangeTabs, fmtTime } from "@/components/Market";
import { fmtCompactUsd, fmtPrice, rangeOf, useMarkets, useSeries, type Coin, type Range } from "@/lib/market";

// Remember the chosen range while moving between tokens.
let lastRange: Range = "1D";

export default function MarketsView({ coinId }: { coinId: string }) {
  const { coins, status } = useMarkets();
  const coin = coins.find((c) => c.id === coinId) ?? coins[0];
  const [range, setRangeState] = useState<Range>(lastRange);
  const setRange = (r: Range) => {
    lastRange = r;
    setRangeState(r);
  };
  const { pts } = useSeries(coin.id, range, coin.q?.price);
  const [hover, setHover] = useState<[number, number] | null>(null);

  const ys = pts.map((p) => p[1]);
  const open = ys[0];
  const last = ys[ys.length - 1] ?? coin.q?.price;
  const hi = ys.length ? Math.max(...ys) : undefined;
  const lo = ys.length ? Math.min(...ys) : undefined;
  const chg = open && last ? ((last - open) / open) * 100 : undefined;
  const q = coin.q;

  return (
    <div className="relative">
      <div aria-hidden className="absolute inset-x-0 top-0 h-[560px] fv-bg pointer-events-none [mask-image:linear-gradient(#000_40%,transparent)]" />
      <div aria-hidden className="absolute inset-x-0 top-0 h-[420px] fv-lines pointer-events-none" />
      <div className="relative mx-auto max-w-[1480px] px-4 sm:px-6 pt-8 pb-20">
        <Link href="/" className="inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-fg">
          <ArrowLeft className="w-4 h-4" /> Home
        </Link>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="label mb-3">Markets</div>
            <h1 className="display text-3xl sm:text-[42px] font-semibold tracking-tight leading-[1.05]">
              Network <em className="font-serif-i text-brand-2">prices</em>
            </h1>
          </div>
          <FeedBadge status={status} className="h-6 px-2.5" />
        </div>

        <div className="mt-8 grid lg:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start">
          {/* ------------------------------------------------ selected chart -- */}
          <section className="rounded-2xl border border-line bg-card/70 backdrop-blur-md p-5 sm:p-7 shadow-[var(--shadow)] min-w-0" aria-label={`${coin.name} chart`}>
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div className="flex items-center gap-4 min-w-0">
                <CoinIcon coin={coin} className="w-12 h-12 text-[22px]" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="display text-[22px] font-semibold tracking-tight">{coin.name}</h2>
                    <span className="text-[12px] font-semibold tracking-wider text-dim">{coin.symbol}/USD</span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    {hover ? <span className="num text-[34px] font-semibold tracking-tight">{fmtPrice(hover[1])}</span> : <LivePrice v={q?.price} className="text-[34px] font-semibold tracking-tight" />}
                    {hover ? <span className="num text-[13px] text-muted">{fmtTime(hover[0], range, true)}</span> : <Pct v={q?.change24h} className="text-[14px]" />}
                    {!hover && <span className="text-[12px] text-dim">24h</span>}
                  </div>
                </div>
              </div>
              <RangeTabs range={range} onRange={setRange} />
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3 text-[12px]">
              <Stat k="24h high" v={q ? fmtPrice(q.high24h) : "—"} />
              <Stat k="24h low" v={q ? fmtPrice(q.low24h) : "—"} />
              <Stat k="24h volume" v={q && q.vol24h ? fmtCompactUsd(q.vol24h * q.price) : "—"} />
            </div>

            <div className="mt-6 hidden sm:block">
              <ChartPlot big pts={pts} range={range} height={420} onHover={setHover} label={`${coin.name} price, ${rangeOf(range).title.toLowerCase()}`} />
            </div>
            <div className="mt-6 sm:hidden">
              <ChartPlot pts={pts} range={range} height={260} onHover={setHover} label={`${coin.name} price, ${rangeOf(range).title.toLowerCase()}`} />
            </div>

            <div className="mt-5 pt-5 border-t border-line grid grid-cols-2 sm:grid-cols-4 gap-4 text-[12px]">
              <Stat k={`Open · ${rangeOf(range).title.toLowerCase()}`} v={open ? fmtPrice(open) : "—"} plain />
              <Stat k="High" v={hi ? fmtPrice(hi) : "—"} plain />
              <Stat k="Low" v={lo ? fmtPrice(lo) : "—"} plain />
              <div>
                <div className="text-dim">Change</div>
                <Pct v={chg} className="text-[15px] font-semibold" />
              </div>
            </div>
          </section>

          {/* ------------------------------------------------- all networks -- */}
          <aside className="rounded-2xl border border-line bg-card/70 backdrop-blur-md shadow-[var(--shadow)] overflow-hidden lg:sticky lg:top-20">
            <div className="flex items-center justify-between px-5 h-12 border-b border-line">
              <span className="text-[13px] font-semibold">All networks</span>
              <span className="text-[11px] text-dim">Price · 24h</span>
            </div>
            <ul>
              {coins.map((c) => (
                <li key={c.id}>
                  <NetworkRow c={c} on={c.id === coin.id} />
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </div>
  );
}

function Stat({ k, v, plain }: { k: string; v: string; plain?: boolean }) {
  return (
    <div className={plain ? "" : "rounded-xl bg-card-2/60 px-3 py-2.5"}>
      <div className="text-dim">{k}</div>
      <div className="num text-[15px] font-semibold text-fg mt-0.5">{v}</div>
    </div>
  );
}

function NetworkRow({ c, on }: { c: Coin; on: boolean }) {
  const q = c.q;
  // Where the live price sits in today's range: 24h low on the left, 24h high
  // on the right. The bar fills from the left, with light flowing left to right.
  const pos = q ? (q.high24h > q.low24h ? Math.min(1, Math.max(0, (q.price - q.low24h) / (q.high24h - q.low24h))) : 0.5) : 0;
  return (
    <Link
      href={`/markets/${c.id}`}
      scroll={false}
      aria-current={on ? "page" : undefined}
      className={`mk-row group relative flex items-center gap-3 px-5 py-3.5 border-b border-line last:border-b-0 transition-colors ${on ? "bg-brand/10" : "hover:bg-card-2/70"}`}
    >
      {on && <span aria-hidden className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-gradient-to-b from-brand to-brand-2" />}
      <CoinIcon coin={c} className="w-9 h-9 text-[16px]" />
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-semibold text-[14px] truncate">{c.name}</span>
          <LivePrice v={q?.price} className="text-[14px] font-semibold" />
        </div>
        <div className="mt-0.5 flex items-baseline justify-between gap-2 text-[12px]">
          <span className="text-dim tracking-wide">{c.symbol}</span>
          <Pct v={q?.change24h} />
        </div>
        <div className="mt-2 relative h-1 rounded-full bg-card-2" title={q ? `24h range: low ${fmtPrice(q.low24h)} (left) to high ${fmtPrice(q.high24h)} (right)` : undefined}>
          <span className="mk-fill absolute inset-y-0 left-0 rounded-full overflow-hidden" style={{ width: `${pos * 100}%`, ["--c" as string]: c.color }} />
          <span className="mk-knob absolute top-1/2 w-2 h-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card" style={{ left: `${pos * 100}%`, background: c.color }} />
        </div>
      </div>
    </Link>
  );
}
