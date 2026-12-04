"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Building2, Gamepad2, Palette } from "lucide-react";
import { Tez } from "@/components/ui";
import { CATEGORY_META, COLLECTIONS, fmtNum, type Category } from "@/lib/data";

/*
 * "Where the worlds meet": Terrastra at the hub, the three worlds around it,
 * and the bridges being built between them. The diagram and the cards share
 * one highlight; when nobody is pointing at anything, it tours the bridges.
 */

type NodeId = Category | "hub";
type Status = "Live" | "Building" | "Prototype" | "Exploring";

const W = 600;
const H = 540;
const P: Record<NodeId, [number, number]> = {
  estate: [300, 78],
  games: [118, 400],
  art: [482, 400],
  hub: [300, 292],
};
const COLOR: Record<NodeId, string> = {
  estate: CATEGORY_META.estate.color,
  games: CATEGORY_META.games.color,
  art: CATEGORY_META.art.color,
  hub: "var(--brand-2)",
};

const NODES: { id: Category; icon: React.ElementType; name: string; product: string; label: "right" | "below" }[] = [
  { id: "estate", icon: Building2, name: "Real estate", product: "TERRACITY", label: "right" },
  { id: "games", icon: Gamepad2, name: "Games", product: "Liquen Arena", label: "below" },
  { id: "art", icon: Palette, name: "Art", product: "Artists and collectors", label: "below" },
];

const BRIDGES: { id: string; a: NodeId; b: NodeId; title: string; body: string; status: Status }[] = [
  {
    id: "hub",
    a: "hub",
    b: "hub",
    title: "One wallet, every world",
    body: "Property units, game items and art trade on Terrastra from the same Tezos address. Trades settle in tez in about 15 seconds, and royalties are paid on every sale.",
    status: "Live",
  },
  {
    id: "estate-games",
    a: "estate",
    b: "games",
    title: "Play the city",
    body: "TERRACITY buildings become Liquen Arena boards and backdrops. Holding a share of a property unlocks the board of that building.",
    status: "Prototype",
  },
  {
    id: "games-art",
    a: "games",
    b: "art",
    title: "Artist-made skins",
    body: "Artists design dice, boards and avatars for Liquen Arena. The artist's royalty is paid every time the item is resold.",
    status: "Building",
  },
  {
    id: "art-estate",
    a: "art",
    b: "estate",
    title: "Art in the lobby",
    body: "Collectors show their art on lobby screens in TERRACITY buildings, with the token's provenance displayed beside it.",
    status: "Exploring",
  },
];

const STATUS_TONE: Record<Status, string> = {
  Live: "var(--mint)",
  Building: "var(--brand-2)",
  Prototype: "var(--violet)",
  Exploring: "var(--muted)",
};

const TOUR_MS = 4200;

/* ------------------------------------------------------------ geometry -- */
type Edge = { id: string; bridge: string; a: NodeId; b: NodeId; d: string; mid?: [number, number] };

function outerEdge(a: Category, b: Category, bridge: string): Edge {
  const [ax, ay] = P[a];
  const [bx, by] = P[b];
  const [hx, hy] = P.hub;
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2;
  const len = Math.hypot(mx - hx, my - hy) || 1;
  const cx = mx + ((mx - hx) / len) * 48;
  const cy = my + ((my - hy) / len) * 48;
  return {
    id: `${a}-${b}`,
    bridge,
    a,
    b,
    d: `M${ax} ${ay} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${bx} ${by}`,
    mid: [0.25 * ax + 0.5 * cx + 0.25 * bx, 0.25 * ay + 0.5 * cy + 0.25 * by],
  };
}

const EDGES: Edge[] = [
  outerEdge("estate", "games", "estate-games"),
  outerEdge("games", "art", "games-art"),
  outerEdge("art", "estate", "art-estate"),
  ...(["estate", "games", "art"] as Category[]).map((n) => ({
    id: `hub-${n}`,
    bridge: "hub",
    a: n as NodeId,
    b: "hub" as NodeId,
    d: `M${P[n][0]} ${P[n][1]} L${P.hub[0]} ${P.hub[1]}`,
  })),
];

const pct = ([x, y]: [number, number]) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` });

/* ----------------------------------------------------------- component -- */
export default function Nexus() {
  const root = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);
  const [still, setStill] = useState(false);
  const [hoverBridge, setHoverBridge] = useState<string | null>(null);
  const [hoverNode, setHoverNode] = useState<Category | null>(null);
  const [tour, setTour] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setStill(mq.matches);
    const onChange = () => setStill(mq.matches);
    mq.addEventListener("change", onChange);
    const el = root.current;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { threshold: 0.2 });
    if (el) io.observe(el);
    return () => {
      mq.removeEventListener("change", onChange);
      io.disconnect();
    };
  }, []);

  const paused = !seen || still || hoverBridge != null || hoverNode != null;
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setTour((i) => (i + 1) % BRIDGES.length), TOUR_MS);
    return () => clearInterval(t);
  }, [paused, tour]);

  const active = hoverNode ? null : (hoverBridge ?? (seen ? BRIDGES[tour].id : null));
  const edgeOn = (e: Edge) => (hoverNode ? e.a === hoverNode || e.b === hoverNode : active === e.bridge);
  const bridgeOn = (b: (typeof BRIDGES)[number]) => (hoverNode ? b.a === hoverNode || b.b === hoverNode || b.id === "hub" : active === b.id);
  const nodeOn = (n: NodeId) => {
    if (hoverNode) return n === hoverNode || n === "hub";
    const b = BRIDGES.find((x) => x.id === active);
    if (!b) return true;
    return b.id === "hub" || n === b.a || n === b.b || n === "hub";
  };

  const totals = { cols: COLLECTIONS.length, vol: COLLECTIONS.reduce((a, c) => a + c.vol1d, 0) };

  return (
    <section
      ref={root}
      data-seen={seen}
      className="nx mt-28 relative border-y border-line bg-bg-2 overflow-hidden"
    >
      <div aria-hidden className="absolute inset-0 fv-lines opacity-50" />

      <div className="relative mx-auto max-w-[1480px] px-4 sm:px-6 py-20">
        <div className="max-w-2xl">
          <div className="label mb-3 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-2 live-dot" /> The ecosystem · taking shape
          </div>
          <h2 className="display text-3xl sm:text-[42px] font-semibold tracking-tight leading-[1.05]">
            Where property, play and art <em className="font-serif-i text-brand-2">meet</em>
          </h2>
          <p className="mt-4 text-muted leading-relaxed">
            Terrastra sits at the centre. Every world trades here, and the lines between the worlds are where new things are being built. Point at a world or a connection to follow it.
          </p>
        </div>

        <div className="mt-12 grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] gap-10 xl:gap-16 items-center">
          {/* ---------------------------------------------------- diagram -- */}
          <div className="relative w-full max-w-[640px] mx-auto" style={{ aspectRatio: `${W} / ${H}` }} onPointerLeave={() => setHoverNode(null)}>
            <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 w-full h-full overflow-visible" aria-hidden>
              <defs>
                <filter id="nx-glow" x="-200%" y="-200%" width="500%" height="500%">
                  <feGaussianBlur stdDeviation="3" result="b" />
                  <feMerge>
                    <feMergeNode in="b" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
                {EDGES.map((e) => (
                  <linearGradient key={e.id} id={`nx-g-${e.id}`} gradientUnits="userSpaceOnUse" x1={P[e.a][0]} y1={P[e.a][1]} x2={P[e.b][0]} y2={P[e.b][1]}>
                    <stop offset="0" style={{ stopColor: COLOR[e.a] }} />
                    <stop offset="1" style={{ stopColor: COLOR[e.b] }} />
                  </linearGradient>
                ))}
              </defs>

              {/* orbits */}
              <circle cx={P.hub[0]} cy={P.hub[1]} r={214} fill="none" stroke="var(--line-2)" strokeDasharray="1 7" className="nx-orbit" />
              <circle cx={P.hub[0]} cy={P.hub[1]} r={118} fill="none" stroke="var(--line-2)" strokeDasharray="14 10 2 10" className="nx-orbit nx-orbit-rev" />

              {EDGES.map((e) => {
                const on = edgeOn(e);
                return (
                  <g key={e.id} className="nx-edge" data-on={on} style={{ ["--c" as string]: COLOR[e.a] }}>
                    <path id={`nx-p-${e.id}`} d={e.d} fill="none" stroke={`url(#nx-g-${e.id})`} strokeWidth={on ? 2.2 : 1.3} pathLength={1} className="nx-draw" />
                    <path d={e.d} fill="none" stroke={`url(#nx-g-${e.id})`} strokeWidth={on ? 3 : 0} strokeLinecap="round" pathLength={100} className="nx-flow" />
                  </g>
                );
              })}

              {/* particles travel both ways along every connection */}
              {seen && !still &&
                EDGES.flatMap((e, i) =>
                  [0, 1].map((rev) => {
                    const from = rev ? e.b : e.a;
                    const dur = e.mid ? 4.2 : 2.8;
                    return (
                      <g key={`${e.id}-${rev}`} className="nx-particle" data-on={edgeOn(e)} filter="url(#nx-glow)">
                        <circle r={6} style={{ fill: COLOR[from] }} opacity={0.18} />
                        <circle r={2.4} style={{ fill: COLOR[from] }} />
                        <animateMotion dur={`${dur}s`} begin={`${(i * 0.7 + rev * dur * 0.5).toFixed(2)}s`} repeatCount="indefinite" keyPoints={rev ? "1;0" : "0;1"} keyTimes="0;1" calcMode="linear">
                          <mpath href={`#nx-p-${e.id}`} />
                        </animateMotion>
                      </g>
                    );
                  }),
                )}
            </svg>

            {/* bridge labels on the outer arcs */}
            {EDGES.filter((e) => e.mid).map((e) => {
              const b = BRIDGES.find((x) => x.id === e.bridge)!;
              return (
                <button
                  key={e.id}
                  type="button"
                  className="nx-pill hidden sm:inline-flex absolute -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-full border px-3 h-7 text-[11.5px] font-medium backdrop-blur-md whitespace-nowrap"
                  data-on={edgeOn(e)}
                  style={{ ...pct(e.mid!), ["--c" as string]: COLOR[e.a] }}
                  onPointerEnter={() => setHoverBridge(b.id)}
                  onPointerLeave={() => setHoverBridge(null)}
                  onFocus={() => setHoverBridge(b.id)}
                  onBlur={() => setHoverBridge(null)}
                >
                  <span className="w-1.5 h-1.5 rounded-full" style={{ background: STATUS_TONE[b.status] }} />
                  {b.title}
                </button>
              );
            })}

            {/* hub */}
            <div className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center" style={pct(P.hub)}>
              <div className="relative w-24 h-24 sm:w-[132px] sm:h-[132px]">
                <span aria-hidden className="nx-ping absolute inset-0 rounded-full border border-brand-2/50" />
                <span aria-hidden className="nx-ping nx-ping-2 absolute inset-0 rounded-full border border-brand/40" />
                <span aria-hidden className="nx-ring absolute -inset-[2px] rounded-full" style={{ ["--c" as string]: "var(--brand-2)" }} />
                <span className="absolute inset-0 rounded-full bg-card grid place-items-center shadow-[0_0_60px_-10px_color-mix(in_oklab,var(--brand)_70%,transparent)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/brand/terrastra-mark.png" alt="" width={144} height={160} className="w-10 sm:w-14 h-auto drop-shadow-[0_0_18px_rgba(47,134,255,0.55)]" />
                </span>
              </div>
              <div className="absolute top-full mt-2 sm:mt-3 text-center whitespace-nowrap">
                <div className="display text-[13px] sm:text-[15px] font-semibold">Terrastra</div>
                <div className="hidden sm:block text-[11.5px] text-muted num">
                  {totals.cols} collections · <Tez v={totals.vol} /> 24h
                </div>
              </div>
            </div>

            {/* worlds */}
            {NODES.map((n) => {
              const cols = COLLECTIONS.filter((c) => c.category === n.id);
              const vol = cols.reduce((a, c) => a + c.vol1d, 0);
              const Icon = n.icon;
              const on = nodeOn(n.id);
              return (
                <Link
                  key={n.id}
                  href={`/explore?cat=${n.id}`}
                  className="nx-node group absolute -translate-x-1/2 -translate-y-1/2 outline-none"
                  data-on={on}
                  data-hot={hoverNode === n.id}
                  style={{ ...pct(P[n.id]), ["--c" as string]: COLOR[n.id] }}
                  onPointerEnter={() => setHoverNode(n.id)}
                  onPointerLeave={() => setHoverNode(null)}
                  onFocus={() => setHoverNode(n.id)}
                  onBlur={() => setHoverNode(null)}
                  aria-label={`${n.name}: ${n.product}, ${cols.length} collections`}
                >
                  <span className="relative block w-16 h-16 sm:w-[84px] sm:h-[84px]">
                    <span aria-hidden className="nx-ring absolute -inset-[2px] rounded-full" />
                    <span className="nx-orb absolute inset-0 rounded-full bg-card grid place-items-center">
                      <Icon className="w-6 h-6 sm:w-8 sm:h-8" style={{ color: COLOR[n.id] }} strokeWidth={1.6} />
                    </span>
                  </span>
                  <span
                    className={`absolute whitespace-nowrap ${n.label === "right" ? "left-full top-1/2 -translate-y-1/2 ml-3 sm:ml-4 text-left" : "top-full left-1/2 -translate-x-1/2 mt-2 sm:mt-3 text-center"}`}
                  >
                    <span className="block text-[10px] sm:text-[11px] uppercase tracking-[0.16em]" style={{ color: COLOR[n.id] }}>
                      {n.name}
                    </span>
                    <span className="block display text-[13px] sm:text-[15px] font-semibold text-fg">{n.product}</span>
                    <span className="block text-[10.5px] sm:text-[11.5px] text-muted num">
                      {cols.length} collections<span className="hidden sm:inline"> · <Tez v={vol} /></span>
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>

          {/* ------------------------------------------------------ bridges -- */}
          <ol className="grid gap-3" onPointerLeave={() => setHoverBridge(null)}>
            {BRIDGES.map((b, i) => {
              const on = bridgeOn(b);
              const touring = !paused && active === b.id;
              const c1 = COLOR[b.a];
              const c2 = COLOR[b.b];
              return (
                <li key={b.id}>
                  <button
                    type="button"
                    className="nx-card w-full text-left rounded-2xl p-5 relative overflow-hidden"
                    data-on={on}
                    style={{ ["--c1" as string]: c1, ["--c2" as string]: c2 }}
                    onPointerEnter={() => setHoverBridge(b.id)}
                    onFocus={() => setHoverBridge(b.id)}
                    onBlur={() => setHoverBridge(null)}
                    onClick={() => setTour(i)}
                  >
                    <span className="flex items-center gap-3">
                      <Link2 a={b.a} b={b.b} />
                      <span
                        className="ml-auto inline-flex items-center gap-1.5 rounded-full px-2.5 h-6 text-[10.5px] font-semibold uppercase tracking-wider"
                        style={{ color: STATUS_TONE[b.status], background: `color-mix(in oklab, ${STATUS_TONE[b.status]} 14%, transparent)` }}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${b.status === "Live" ? "live-dot" : ""}`} style={{ background: STATUS_TONE[b.status] }} />
                        {b.status}
                      </span>
                    </span>
                    <span className="block mt-3 display text-[19px] font-semibold tracking-tight">{b.title}</span>
                    <span className="block mt-1.5 text-[13.5px] leading-relaxed text-muted">{b.body}</span>
                    {touring && <span key={tour} aria-hidden className="nx-progress absolute left-0 bottom-0 h-[2px] w-full" style={{ animationDuration: `${TOUR_MS}ms` }} />}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

/** "Estate ─ Games" chip: two world dots joined by a gradient line. */
function Link2({ a, b }: { a: NodeId; b: NodeId }) {
  const name = (n: NodeId) => (n === "hub" ? "Terrastra" : CATEGORY_META[n].short);
  if (a === "hub")
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-dim">
        {(["estate", "games", "art"] as Category[]).map((n) => (
          <span key={n} className="w-2 h-2 rounded-full" style={{ background: COLOR[n] }} />
        ))}
        <span className="ml-1">
          All worlds<span className="hidden sm:inline"> · {fmtNum(COLLECTIONS.length)} collections</span>
        </span>
      </span>
    );
  return (
    <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-dim">
      <span className="w-2 h-2 rounded-full" style={{ background: COLOR[a] }} />
      {name(a)}
      <span className="w-8 h-px" style={{ background: `linear-gradient(90deg, ${COLOR[a]}, ${COLOR[b]})` }} />
      <span className="w-2 h-2 rounded-full" style={{ background: COLOR[b] }} />
      {name(b)}
    </span>
  );
}
