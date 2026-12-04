"use client";

import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Building2, ChevronDown, Copy, Gamepad2, Globe, LayoutGrid, Rows3, Search, ShieldCheck, ShoppingCart, Star, Zap } from "lucide-react";
import Artwork from "@/components/Artwork";
import CollectionLogo from "@/components/CollectionLogo";
import { ItemCard } from "@/components/Cards";
import ActivityTable from "@/components/ActivityTable";
import { AreaChart, Avatar, Bars, CatBadge, Empty, Stat, Tez, Verified } from "@/components/ui";
import { fmtNum, fmtUsd, getCollection, getItems, priceHistory, shortAddr, volumeHistory } from "@/lib/data";
import { useStore } from "@/lib/store";

type Tab = "items" | "activity" | "analytics" | "about";

export default function CollectionPage() {
  const { slug } = useParams<{ slug: string }>();
  const c = getCollection(slug);
  const store = useStore();
  const [tab, setTab] = useState<Tab>("items");
  if (!c) notFound();
  const watched = store.watch.includes(c.slug);

  return (
    <div>
      {/* banner */}
      <div className="relative h-56 sm:h-72 overflow-hidden">
        <Artwork w={800} style={c.style} seed={c.slug.length * 131 + 9} photo={c.cover} palette={c.palette} className="absolute inset-0 w-full h-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/40 to-transparent" />
      </div>
      <div className="mx-auto max-w-[1480px] px-4 sm:px-6 -mt-24 relative">
        <div className="flex flex-col lg:flex-row lg:items-end gap-6 justify-between">
          <div className="flex items-end gap-5">
            <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl overflow-hidden ring-4 ring-bg shadow-2xl shrink-0">
              <CollectionLogo c={c} className="w-full h-full" />
            </div>
            <div className="pb-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <CatBadge cat={c.category} />
                {c.badge === "new" && <span className="rounded-full bg-brand text-brand-ink text-[11px] font-bold px-2 h-6 grid place-items-center">NEW</span>}
              </div>
              <h1 className="display text-3xl sm:text-5xl font-bold flex items-center gap-2">
                {c.name} {c.verified && <Verified className="w-7 h-7" />}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Avatar addr={c.creatorAddr} size={18} /> by <span className="text-fg font-medium">{c.creator}</span>
                </span>
                <button
                  className="inline-flex items-center gap-1 num hover:text-fg"
                  onClick={() => {
                    navigator.clipboard?.writeText(c.contract).catch(() => {});
                    store.toast({ title: "Contract address copied", body: c.contract, tone: "info" });
                  }}
                >
                  {shortAddr(c.contract)} <Copy className="w-3 h-3" />
                </button>
                <span>FA2 · Tezos</span>
                <span>Royalty {c.royalty}%</span>
              </div>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => store.toggleWatch(c.slug)} className="btn btn-ghost">
              <Star className={`w-4 h-4 ${watched ? "fill-sand text-sand" : ""}`} /> {watched ? "Watching" : "Watch"}
            </button>
            <button
              className="btn btn-primary"
              onClick={() =>
                store.requireWallet(() => {
                  const cheapest = getItems(c.slug).map(store.view).filter((x) => x.price != null && !store.owned.includes(x.key)).sort((a, b) => a.price! - b.price!)[0];
                  if (cheapest) store.startCheckout([cheapest.key]);
                })
              }
            >
              <Zap className="w-4 h-4" /> Buy floor
            </button>
          </div>
        </div>

        {/* stats band */}
        <div className="mt-8 panel p-5 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-5">
          <Stat label="Floor"><Tez v={c.floor} /></Stat>
          <Stat label="Top offer"><Tez v={c.topOffer} /></Stat>
          <Stat label="24h volume"><Tez v={c.vol1d} /></Stat>
          <Stat label="Total volume"><Tez v={c.volTotal} /></Stat>
          <Stat label="Items"><span className="num">{fmtNum(c.supply)}</span></Stat>
          <Stat label="Owners"><span className="num">{fmtNum(c.owners)}</span> <span className="text-dim text-[12px] num">{Math.round((c.owners / c.supply) * 100)}%</span></Stat>
          <Stat label="Listed"><span className="num">{c.listedPct}%</span></Stat>
          <Stat label="24h sales"><span className="num">{c.sales1d}</span></Stat>
        </div>

        {c.estate && <EstatePanel slug={c.slug} />}
        {c.game && (
          <div className="mt-4 panel p-5 flex flex-col sm:flex-row sm:items-center gap-4" style={{ borderColor: "color-mix(in oklab, var(--violet) 35%, transparent)" }}>
            <span className="w-11 h-11 rounded-2xl bg-violet/15 text-violet grid place-items-center shrink-0">
              <Gamepad2 className="w-5 h-5" />
            </span>
            <div className="flex-1">
              <div className="font-semibold">Playable in Liquen Arena · {c.game.game}</div>
              <div className="text-sm text-muted">{c.game.utility}</div>
            </div>
          </div>
        )}

        <div className="mt-8 flex gap-6 border-b border-line overflow-x-auto no-scrollbar">
          {(["items", "activity", "analytics", "about"] as Tab[]).map((t) => (
            <button key={t} className="tab capitalize shrink-0" data-on={tab === t} onClick={() => setTab(t)}>
              {t}
            </button>
          ))}
        </div>

        {tab === "items" && <Items slug={c.slug} />}
        {tab === "activity" && <ActivityTable slug={c.slug} />}
        {tab === "analytics" && <Analytics slug={c.slug} />}
        {tab === "about" && <About slug={c.slug} />}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ estate panel */
function EstatePanel({ slug }: { slug: string }) {
  const c = getCollection(slug)!;
  const e = c.estate!;
  return (
    <div className="mt-4 grid lg:grid-cols-[1.4fr_1fr] gap-4">
      <div className="panel p-5" style={{ borderColor: "color-mix(in oklab, var(--sand) 35%, transparent)" }}>
        <div className="flex items-center gap-2 text-sand text-sm font-semibold">
          <Building2 className="w-4 h-4" /> Property interest · {e.type}
        </div>
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-5">
          <Stat label="Valuation">{fmtUsd(e.valuationUsd)}</Stat>
          <Stat label="Target yield"><span className="text-mint">{e.targetYield}%</span></Stat>
          <Stat label="Unit price">${e.unitPriceUsd}</Stat>
          <Stat label="Occupancy">{e.occupancy}%</Stat>
          <Stat label="Location">{e.location}</Stat>
          <Stat label="Minimum">{fmtUsd(e.minInvestUsd)}</Stat>
          <Stat label="Distributions"><span className="text-[13px]">{e.distributions}</span></Stat>
          <Stat label="Total units"><span className="num">{fmtNum(e.totalUnits)}</span></Stat>
        </div>
        <div className="mt-5">
          <div className="flex justify-between text-[12px] text-dim mb-1.5">
            <span>Subscribed</span>
            <span className="num">{e.fundedPct}% of {fmtUsd(e.valuationUsd)}</span>
          </div>
          <div className="h-2 rounded-full bg-card-2 overflow-hidden">
            <div className="h-full rounded-full bg-sand" style={{ width: `${e.fundedPct}%` }} />
          </div>
        </div>
      </div>
      <div className="panel p-5">
        <div className="flex items-center gap-2 text-mint text-sm font-semibold">
          <ShieldCheck className="w-4 h-4" /> Compliance and structure
        </div>
        <ul className="mt-3 space-y-2.5 text-sm">
          {[
            ["Issuer", e.spv],
            ["Token", "FA2 membership interest"],
            ["Transfer rule", "Only verified (KYC) addresses can hold"],
            ["Settlement", "Final in ~15 seconds on Tezos"],
            ["Documents", "Operating agreement, appraisal, title"],
          ].map(([k, v]) => (
            <li key={k} className="flex justify-between gap-4">
              <span className="text-muted">{k}</span>
              <span className="text-right">{v}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ items */
function Items({ slug }: { slug: string }) {
  const c = getCollection(slug)!;
  const store = useStore();
  const base = getItems(slug);
  const [q, setQ] = useState("");
  const [buyNow, setBuyNow] = useState(false);
  const [sort, setSort] = useState("low");
  const [dense, setDense] = useState(false);
  const [traits, setTraits] = useState<Record<string, string[]>>({});
  const [openT, setOpenT] = useState<string | null>(Object.keys(c.traitSpec)[0]);
  const [sweep, setSweep] = useState(0);

  const counts = useMemo(() => {
    const m: Record<string, Record<string, number>> = {};
    base.forEach((it) => it.traits.forEach((t) => ((m[t.type] ??= {}), (m[t.type][t.value] = (m[t.type][t.value] ?? 0) + 1))));
    return m;
  }, [base]);

  const items = useMemo(() => {
    let r = base.map(store.view).filter((x) => (!buyNow || x.price != null) && (!q || x.name.toLowerCase().includes(q.toLowerCase()) || String(x.id).includes(q)));
    for (const [type, vals] of Object.entries(traits)) if (vals.length) r = r.filter((x) => vals.includes(x.traits.find((t) => t.type === type)?.value ?? ""));
    if (sort === "low") r.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    if (sort === "high") r.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    if (sort === "rare") r.sort((a, b) => a.rank - b.rank);
    if (sort === "id") r.sort((a, b) => a.id - b.id);
    return r;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, buyNow, q, traits, sort, store.owned, store.listings]);

  const sweepable = items.filter((x) => x.price != null && !store.owned.includes(x.key)).sort((a, b) => a.price! - b.price!);
  const sweepSel = sweepable.slice(0, sweep);
  const sweepTotal = sweepSel.reduce((a, x) => a + x.price!, 0);
  const activeCount = Object.values(traits).flat().length;

  return (
    <div className="pt-5 grid lg:grid-cols-[250px_1fr] gap-6">
      <aside className="space-y-5 lg:sticky lg:top-24 self-start">
        <div>
          <div className="label mb-2">Status</div>
          <div className="flex gap-2">
            <button className="chip" data-on={!buyNow} onClick={() => setBuyNow(false)}>All</button>
            <button className="chip" data-on={buyNow} onClick={() => setBuyNow(true)}>Buy now</button>
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="label">Traits</div>
            {activeCount > 0 && (
              <button onClick={() => setTraits({})} className="text-[12px] text-brand">
                Clear {activeCount}
              </button>
            )}
          </div>
          <div className="space-y-1">
            {Object.entries(c.traitSpec).map(([type, values]) => (
              <div key={type} className="rounded-xl border border-line">
                <button onClick={() => setOpenT(openT === type ? null : type)} className="w-full flex items-center justify-between px-3 h-10 text-sm font-medium">
                  {type}
                  <span className="flex items-center gap-2 text-dim">
                    <span className="num text-[12px]">{values.length}</span>
                    <ChevronDown className={`w-4 h-4 transition-transform ${openT === type ? "rotate-180" : ""}`} />
                  </span>
                </button>
                {openT === type && (
                  <div className="px-2 pb-2 space-y-0.5">
                    {values.map((v) => {
                      const on = traits[type]?.includes(v) ?? false;
                      return (
                        <label key={v} className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-card cursor-pointer text-sm">
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() => setTraits((t) => ({ ...t, [type]: on ? (t[type] ?? []).filter((x) => x !== v) : [...(t[type] ?? []), v] }))}
                            className="accent-[var(--brand)]"
                          />
                          <span className="flex-1">{v}</span>
                          <span className="num text-[12px] text-dim">{counts[type]?.[v] ?? 0}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dim" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or token ID" className="input pl-9 rounded-full" />
          </div>
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="input w-auto rounded-full">
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
            <option value="rare">Rarity</option>
            <option value="id">Token ID</option>
          </select>
          <div className="flex rounded-full border border-line p-0.5">
            <button onClick={() => setDense(false)} className={`w-8 h-8 grid place-items-center rounded-full ${!dense ? "bg-card-2" : "text-muted"}`} aria-label="Large grid">
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button onClick={() => setDense(true)} className={`w-8 h-8 grid place-items-center rounded-full ${dense ? "bg-card-2" : "text-muted"}`} aria-label="Dense grid">
              <Rows3 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* sweep bar */}
        <div className="panel p-3 mb-4 flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-2 text-sm font-medium">
            <ShoppingCart className="w-4 h-4 text-brand" /> Sweep
          </span>
          <input type="range" min={0} max={Math.min(sweepable.length, 20)} value={sweep} onChange={(e) => setSweep(+e.target.value)} className="flex-1 min-w-[140px] accent-[var(--brand)]" />
          <span className="num text-sm w-8 text-center">{sweep}</span>
          <span className="text-sm text-muted">
            Total <Tez v={+sweepTotal.toFixed(2)} className="text-fg font-medium" />
          </span>
          <button className="btn btn-primary h-9" disabled={sweep === 0} onClick={() => store.requireWallet(() => store.startCheckout(sweepSel.map((x) => x.key)))}>
            Buy {sweep || ""} cheapest
          </button>
        </div>

        <div className="text-[13px] text-muted mb-3 num">{items.length} items</div>
        {items.length === 0 ? (
          <Empty title="No items match these traits" body="Try removing a trait filter." />
        ) : (
          <div className={`grid gap-3 sm:gap-4 ${dense ? "grid-cols-2 sm:grid-cols-4 xl:grid-cols-6" : "grid-cols-2 md:grid-cols-3 xl:grid-cols-4"}`}>
            {items.map((it) => (
              <div key={it.key} className={sweepSel.some((s) => s.key === it.key) ? "ring-2 ring-brand rounded-2xl" : ""}>
                <ItemCard item={it} dense={dense} selectable />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- analytics */
function Analytics({ slug }: { slug: string }) {
  const c = getCollection(slug)!;
  const [range, setRange] = useState(60);
  const prices = useMemo(() => priceHistory(c.slug.length * 77, c.floor, 90).slice(-range), [c, range]);
  const vols = useMemo(() => volumeHistory(c.slug.length * 13, c.vol1d, 30), [c]);
  const items = getItems(slug).filter((x) => x.price != null);
  const buckets = useMemo(() => {
    const prices = items.map((x) => x.price!);
    const lo = Math.min(...prices), hi = Math.max(...prices);
    const n = 10;
    const b = Array.from({ length: n }, () => 0);
    prices.forEach((p) => b[Math.min(n - 1, Math.floor(((p - lo) / (hi - lo || 1)) * n))]++);
    return { b, lo, hi };
  }, [items]);
  return (
    <div className="pt-5 grid lg:grid-cols-2 gap-4">
      <div className="panel p-5 lg:col-span-2">
        <div className="flex items-center justify-between">
          <div>
            <div className="label">Floor price</div>
            <Tez v={prices[prices.length - 1]} compact={false} className="text-2xl font-semibold mt-1" />
          </div>
          <div className="flex rounded-full border border-line p-0.5">
            {[[7, "7d"], [30, "30d"], [60, "60d"], [90, "90d"]].map(([n, l]) => (
              <button key={l} onClick={() => setRange(n as number)} className={`px-3 h-7 rounded-full text-[12px] num ${range === n ? "bg-card-2 text-fg" : "text-muted"}`}>
                {l}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-6">
          <AreaChart data={prices} height={260} labels={(i) => `${prices.length - 1 - i}d ago`} />
        </div>
      </div>
      <div className="panel p-5">
        <div className="label">Daily volume, last 30 days</div>
        <div className="mt-1 text-2xl font-semibold"><Tez v={vols.reduce((a, b) => a + b, 0)} /></div>
        <div className="mt-6"><Bars data={vols} height={160} /></div>
      </div>
      <div className="panel p-5">
        <div className="label">Listing distribution</div>
        <div className="mt-1 text-sm text-muted">{items.length} active listings in the sample</div>
        <div className="mt-6 flex items-end gap-1.5 h-[160px]">
          {buckets.b.map((v, i) => (
            <div key={i} className="flex-1 rounded-t bg-brand/70 hover:bg-brand" style={{ height: `${(v / Math.max(...buckets.b)) * 100 || 2}%` }} title={`${v} listings`} />
          ))}
        </div>
        <div className="flex justify-between text-[11px] text-dim mt-2 num">
          <Tez v={buckets.lo} /> <Tez v={buckets.hi} />
        </div>
      </div>
    </div>
  );
}

function About({ slug }: { slug: string }) {
  const c = getCollection(slug)!;
  return (
    <div className="pt-5 grid lg:grid-cols-[1.5fr_1fr] gap-6">
      <div className="panel p-6">
        <div className="display text-2xl font-semibold">About {c.name}</div>
        <p className="text-muted mt-3 leading-relaxed">{c.description}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <span className="chip"><Globe className="w-3.5 h-3.5" /> Website</span>
          <span className="chip">TZIP-21 metadata</span>
          <span className="chip">IPFS pinned</span>
        </div>
      </div>
      <div className="panel p-6 space-y-3 text-sm">
        {[
          ["Contract", shortAddr(c.contract)],
          ["Standard", "FA2 (TZIP-12)"],
          ["Metadata", "TZIP-21"],
          ["Creator", c.creator],
          ["Creator earnings", `${c.royalty}%`],
          ["Marketplace fee", "1.5%"],
          ["Chain", "Tezos mainnet"],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between">
            <span className="text-muted">{k}</span>
            <span className="num">{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
