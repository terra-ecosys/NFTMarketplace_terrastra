"use client";

// Live token prices, kept deliberately light:
// - One WebSocket to the public Coinbase Exchange feed (no API key) carries
//   every token. It is shared by all components, opened on first use, closed
//   while the tab is hidden and shortly after the last component unmounts.
// - Ticks arrive many times a second; React is notified at most once a second.
// - Chart history comes from the public candles endpoint, cached per range.
//   The live price extends the newest candle, so charts move in real time.
// If the feed cannot be reached, sample prices are shown and flagged.

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { COINS, coinById, type CoinMeta } from "./coins";
import { hashStr, mulberry32 } from "./data";

export { COINS, coinById, fmtCompactUsd, fmtPrice } from "./coins";

const WS_URL = "wss://ws-feed.exchange.coinbase.com";
const REST = "https://api.exchange.coinbase.com";
// "ticker" streams every trade. "ticker_batch" sends one update per token every
// 5 seconds and cuts traffic by about 90% if real-time is ever not needed.
const CHANNEL = "ticker";
const FLUSH_MS = 1000;
const OFFLINE_AFTER_MS = 9000;
const IDLE_CLOSE_MS = 15000;

export interface Quote {
  price: number;
  open24h: number;
  high24h: number;
  low24h: number;
  vol24h: number; // in token units
  change24h: number; // percent
}
export type Coin = CoinMeta & { q: Quote | null };
export type FeedStatus = "connecting" | "live" | "offline";
type Snapshot = { coins: Coin[]; status: FeedStatus };

/* ---------------------------------------------------------------- feed -- */
const byProduct = new Map(COINS.map((c) => [c.product, c.id]));
const quotes: Record<string, Quote> = {};
const listeners = new Set<() => void>();
let status: FeedStatus = "connecting";
let snapshot: Snapshot = { coins: COINS.map((c) => ({ ...c, q: null })), status };
const SERVER_SNAPSHOT = snapshot;

let ws: WebSocket | null = null;
let dirty = false;
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let offlineTimer: ReturnType<typeof setTimeout> | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let idleTimer: ReturnType<typeof setTimeout> | null = null;
let retries = 0;

const SAMPLE: Record<string, Quote> = Object.fromEntries(
  COINS.map((c) => [c.id, { price: c.sample, open24h: c.sample, high24h: c.sample * 1.012, low24h: c.sample * 0.988, vol24h: 0, change24h: 0 }]),
);

function publish() {
  const src = status === "offline" && !Object.keys(quotes).length ? SAMPLE : quotes;
  snapshot = { coins: COINS.map((c) => ({ ...c, q: src[c.id] ?? null })), status };
  listeners.forEach((l) => l());
}

function scheduleFlush() {
  dirty = true;
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    if (dirty) {
      dirty = false;
      publish();
    }
  }, FLUSH_MS);
}

function setStatus(s: FeedStatus) {
  if (status === s) return;
  status = s;
  publish();
}

function open() {
  if (ws || typeof window === "undefined" || document.hidden) return;
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = null;
  const sock = new WebSocket(WS_URL);
  ws = sock;
  offlineTimer ??= setTimeout(() => setStatus("offline"), OFFLINE_AFTER_MS);
  sock.onopen = () => sock.send(JSON.stringify({ type: "subscribe", product_ids: COINS.map((c) => c.product), channels: [CHANNEL] }));
  sock.onmessage = (e) => {
    const d = JSON.parse(e.data as string);
    if (d.type !== "ticker") return;
    const id = byProduct.get(d.product_id);
    if (!id) return;
    const price = +d.price;
    const open24h = +d.open_24h;
    quotes[id] = { price, open24h, high24h: +d.high_24h, low24h: +d.low_24h, vol24h: +d.volume_24h, change24h: open24h ? ((price - open24h) / open24h) * 100 : 0 };
    retries = 0;
    if (offlineTimer) clearTimeout(offlineTimer);
    offlineTimer = null;
    if (status !== "live") {
      status = "live";
      publish();
    } else scheduleFlush();
  };
  sock.onclose = () => {
    if (ws !== sock) return;
    ws = null;
    if (!listeners.size || document.hidden) return;
    retries++;
    retryTimer = setTimeout(open, Math.min(30000, 1000 * 2 ** Math.min(retries, 5)));
  };
  sock.onerror = () => sock.close();
}

function close() {
  const sock = ws;
  ws = null;
  sock?.close();
  [retryTimer, offlineTimer].forEach((t) => t && clearTimeout(t));
  retryTimer = offlineTimer = null;
}

let visBound = false;
function onVisibility() {
  if (document.hidden) close();
  else if (listeners.size) open();
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = null;
  if (!visBound) {
    document.addEventListener("visibilitychange", onVisibility);
    visBound = true;
  }
  open();
  return () => {
    listeners.delete(fn);
    if (!listeners.size) idleTimer = setTimeout(close, IDLE_CLOSE_MS);
  };
}

/** Every token with its live quote (null until the first tick arrives). */
export function useMarkets(): Snapshot {
  return useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => SERVER_SNAPSHOT,
  );
}

/* -------------------------------------------------------------- history -- */
export type Range = "1H" | "1D" | "1M" | "1Y";
export const RANGES: { k: Range; label: string; title: string; gran: number; span: number; ttl: number }[] = [
  { k: "1H", label: "1H", title: "Past hour", gran: 60, span: 3600e3, ttl: 60e3 },
  { k: "1D", label: "1D", title: "Past day", gran: 300, span: 86400e3, ttl: 5 * 60e3 },
  { k: "1M", label: "1M", title: "Past month", gran: 21600, span: 30 * 86400e3, ttl: 30 * 60e3 },
  { k: "1Y", label: "1Y", title: "Past year", gran: 86400, span: 365 * 86400e3, ttl: 6 * 3600e3 },
];
export const rangeOf = (k: Range) => RANGES.find((r) => r.k === k)!;

type Pt = [number, number];
const memo = new Map<string, { at: number; pts: Pt[] }>();
const inflight = new Map<string, Promise<Pt[]>>();

function readCache(key: string, ttl: number): Pt[] | null {
  const m = memo.get(key);
  if (m && Date.now() - m.at < ttl) return m.pts;
  try {
    const raw = sessionStorage.getItem("terrastra.h." + key);
    if (!raw) return null;
    const v = JSON.parse(raw) as { at: number; pts: Pt[] };
    if (Date.now() - v.at >= ttl) return null;
    memo.set(key, v);
    return v.pts;
  } catch {
    return null;
  }
}

async function fetchHistory(coin: CoinMeta, r: (typeof RANGES)[number]): Promise<Pt[]> {
  const end = Date.now();
  const step = r.gran * 1000;
  const chunk = 300 * step; // Coinbase returns at most 300 candles per request
  const reqs: Promise<number[][]>[] = [];
  for (let to = end; to > end - r.span; to -= chunk) {
    const from = Math.max(end - r.span, to - chunk);
    const url = `${REST}/products/${coin.product}/candles?granularity=${r.gran}&start=${new Date(from).toISOString()}&end=${new Date(to).toISOString()}`;
    reqs.push(fetch(url).then((res) => (res.ok ? res.json() : Promise.reject(res.status))));
  }
  const seen = new Set<number>();
  const pts: Pt[] = [];
  for (const rows of await Promise.all(reqs))
    for (const [t, , , , close] of rows)
      if (!seen.has(t)) {
        seen.add(t);
        pts.push([t * 1000, close]);
      }
  if (pts.length < 2) throw new Error("empty");
  return pts.sort((a, b) => a[0] - b[0]);
}

function sampleHistory(coin: CoinMeta, r: (typeof RANGES)[number]): Pt[] {
  const n = Math.min(300, Math.round(r.span / (r.gran * 1000)));
  const rnd = mulberry32(hashStr(coin.id + r.k));
  const vol = coin.id === "tether" ? 0.0006 : 0.01;
  const end = Date.now();
  const out: Pt[] = [];
  let v = coin.sample;
  for (let i = n - 1; i >= 0; i--) {
    out[i] = [end - (r.span * (n - 1 - i)) / (n - 1), v];
    v *= 1 + (rnd() - 0.5) * vol;
  }
  return out;
}

/**
 * Price history for one token over the given range, with the live price
 * written into the newest candle. Empty until loaded (also on the server).
 */
export function useSeries(coinId: string, range: Range, price: number | undefined) {
  const coin = coinById(coinId) ?? COINS[0];
  const r = rangeOf(range);
  const key = `${coin.id}:${range}`;
  const [state, setState] = useState<{ key: string; pts: Pt[]; live: boolean }>({ key: "", pts: [], live: false });

  useEffect(() => {
    let off = false;
    const cached = readCache(key, r.ttl);
    if (cached) {
      setState({ key, pts: cached, live: true });
      return;
    }
    let p = inflight.get(key);
    if (!p) {
      p = fetchHistory(coin, r).finally(() => inflight.delete(key));
      inflight.set(key, p);
    }
    p.then((pts) => {
      const v = { at: Date.now(), pts };
      memo.set(key, v);
      try {
        sessionStorage.setItem("terrastra.h." + key, JSON.stringify(v));
      } catch {
        /* storage full or blocked */
      }
      if (!off) setState({ key, pts, live: true });
    }).catch(() => {
      if (!off) setState({ key, pts: sampleHistory(coin, r), live: false });
    });
    return () => {
      off = true;
    };
  }, [key, coin, r]);

  const loading = state.key !== key;
  const pts = useMemo(() => {
    if (loading || !state.pts.length || price == null || !state.live) return loading ? [] : state.pts;
    const step = r.gran * 1000;
    const now = Date.now();
    const bucket = Math.floor(now / step) * step;
    const out = state.pts.filter((p) => p[0] >= now - r.span - step);
    const last = out[out.length - 1];
    if (bucket > last[0]) out.push([bucket, price]);
    else out[out.length - 1] = [last[0], price];
    return out;
  }, [state, price, loading, r]);

  return { pts, live: state.live, loading };
}
