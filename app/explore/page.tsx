"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, LayoutGrid, Rows3, SlidersHorizontal, Star } from "lucide-react";
import Artwork from "@/components/Artwork";
import CollectionLogo from "@/components/CollectionLogo";
import { ItemCard } from "@/components/Cards";
import { CatBadge, Change, Empty, Sparkline, Tez, Verified } from "@/components/ui";
import { allItems, CATEGORY_META, COLLECTIONS, fmtNum, getCollection, timeframeMult, type Category, type Collection } from "@/lib/data";
import { useStore } from "@/lib/store";

type SortKey = "vol" | "floor" | "chg" | "offer" | "sales" | "owners" | "supply";

export default function ExplorePage() {
  return (
    <Suspense>
      <Explore />
    </Suspense>
  );
}

function Explore() {
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const cat = (params.get("cat") as Category | null) ?? "all";
  const view = params.get("view") === "items" ? "items" : "collections";
  const set = (k: string, v: string | null) => {
    const p = new URLSearchParams(params.toString());
    if (v == null) p.delete(k);
    else p.set(k, v);
    router.replace(`${path}?${p.toString()}`, { scroll: false });
  };
  const meta = cat !== "all" ? CATEGORY_META[cat] : null;

  return (
    <div className="mx-auto max-w-[1480px] px-4 sm:px-6 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <div className="label mb-2">Explore</div>
          <h1 className="display text-4xl sm:text-5xl font-bold">{meta ? meta.label : "Everything on Terrastra"}</h1>
          <p className="text-muted mt-2 max-w-2xl text-sm">{meta ? meta.blurb : "Property interests, game assets and art, priced in tez and settled on Tezos."}</p>
        </div>
        <div className="flex rounded-full border border-line p-1">
          {(["collections", "items"] as const).map((v) => (
            <button key={v} onClick={() => set("view", v === "items" ? "items" : null)} className={`px-4 h-8 rounded-full text-sm font-medium capitalize ${view === v ? "bg-fg text-bg" : "text-muted hover:text-fg"}`}>
              {v}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-8 flex gap-1.5 overflow-x-auto no-scrollbar border-b border-line">
        {(["all", "estate", "games", "art"] as const).map((k) => (
          <button key={k} className="tab px-3 shrink-0" data-on={cat === k} onClick={() => set("cat", k === "all" ? null : k)}>
            {k === "all" ? "All" : CATEGORY_META[k].label}
          </button>
        ))}
      </div>
      {view === "collections" ? <CollectionsTable cat={cat} /> : <ItemsGrid cat={cat} />}
    </div>
  );
}

/* ---------------------------------------------------------- Collections */
function CollectionsTable({ cat }: { cat: Category | "all" }) {
  const store = useStore();
  const [tf, setTf] = useState("1d");
  const [sort, setSort] = useState<{ k: SortKey; dir: 1 | -1 }>({ k: "vol", dir: -1 });
  const [verified, setVerified] = useState(false);
  const [watchOnly, setWatchOnly] = useState(false);
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");

  const rows = useMemo(() => {
    const m = timeframeMult[tf];
    const val = (c: Collection): number =>
      ({ vol: c.vol1d * m, floor: c.floor, chg: c.floorChange, offer: c.topOffer, sales: c.sales1d * m, owners: c.owners, supply: c.supply })[sort.k];
    return COLLECTIONS.filter((c) => (cat === "all" || c.category === cat) && (!verified || c.verified) && (!watchOnly || store.watch.includes(c.slug)))
      .filter((c) => (!min || c.floor >= +min) && (!max || c.floor <= +max))
      .sort((a, b) => (val(a) - val(b)) * sort.dir);
  }, [cat, tf, sort, verified, watchOnly, min, max, store.watch]);

  const H = ({ k, children, className = "" }: { k: SortKey; children: React.ReactNode; className?: string }) => (
    <button onClick={() => setSort((s) => ({ k, dir: s.k === k ? (s.dir === 1 ? -1 : 1) : -1 }))} className={`inline-flex items-center gap-1 justify-end hover:text-fg ${sort.k === k ? "text-fg" : ""} ${className}`}>
      {children}
      {sort.k === k && (sort.dir === -1 ? <ArrowDown className="w-3 h-3" /> : <ArrowUp className="w-3 h-3" />)}
    </button>
  );

  const m = timeframeMult[tf];
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 py-4">
        <div className="flex rounded-full border border-line p-0.5">
          {["1h", "1d", "7d", "30d"].map((t) => (
            <button key={t} onClick={() => setTf(t)} className={`px-3 h-7 rounded-full text-[12px] font-medium num ${tf === t ? "bg-card-2 text-fg" : "text-muted hover:text-fg"}`}>
              {t}
            </button>
          ))}
        </div>
        <button className="chip" data-on={verified} onClick={() => setVerified(!verified)}>
          <Verified className="w-3.5 h-3.5" /> Verified only
        </button>
        <button className="chip" data-on={watchOnly} onClick={() => setWatchOnly(!watchOnly)}>
          <Star className="w-3.5 h-3.5" /> Watchlist
        </button>
        <div className="flex items-center gap-1.5 ml-auto">
          <span className="text-[12px] text-dim">Floor</span>
          <input className="input h-8 w-20 text-[13px] rounded-full" placeholder="Min" inputMode="decimal" value={min} onChange={(e) => setMin(e.target.value.replace(/[^\d.]/g, ""))} />
          <span className="text-dim">–</span>
          <input className="input h-8 w-20 text-[13px] rounded-full" placeholder="Max" inputMode="decimal" value={max} onChange={(e) => setMax(e.target.value.replace(/[^\d.]/g, ""))} />
        </div>
      </div>
      {rows.length === 0 ? (
        <Empty title="No collections match" body={watchOnly ? "Star a collection to add it to your watchlist." : "Try widening the floor range."} />
      ) : (
        <div className="overflow-x-auto -mx-4 sm:mx-0">
          <table className="w-full min-w-[960px] text-sm">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-dim border-b border-line">
                <th className="w-10" />
                <th className="text-left font-medium py-3 pl-1">Collection</th>
                <th className="text-right font-medium"><H k="floor">Floor</H></th>
                <th className="text-right font-medium"><H k="chg">{tf} change</H></th>
                <th className="text-right font-medium"><H k="offer">Top offer</H></th>
                <th className="text-right font-medium"><H k="vol">Volume</H></th>
                <th className="text-right font-medium"><H k="sales">Sales</H></th>
                <th className="text-right font-medium"><H k="owners">Owners</H></th>
                <th className="text-right font-medium"><H k="supply">Supply</H></th>
                <th className="text-right font-medium pr-3">Last 7d</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c, i) => {
                const watched = store.watch.includes(c.slug);
                return (
                  <tr key={c.slug} className="group border-b border-line hover:bg-card transition-colors">
                    <td className="pl-3">
                      <button onClick={() => store.toggleWatch(c.slug)} aria-label="Watch" className={watched ? "text-sand" : "text-dim hover:text-fg"}>
                        <Star className={`w-4 h-4 ${watched ? "fill-sand" : ""}`} />
                      </button>
                    </td>
                    <td className="py-3 pl-1">
                      <Link href={`/collection/${c.slug}`} className="flex items-center gap-3">
                        <span className="num text-dim w-5">{i + 1}</span>
                        <span className="w-11 h-11 rounded-xl overflow-hidden shrink-0">
                          <CollectionLogo c={c} className="w-full h-full" />
                        </span>
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5 font-semibold">
                            {c.name} {c.verified && <Verified className="w-4 h-4" />}
                            {c.badge === "new" && <span className="rounded bg-brand/15 text-brand text-[10px] font-bold px-1.5 py-0.5 uppercase">New</span>}
                          </span>
                          <span className="flex items-center gap-2 mt-0.5">
                            <CatBadge cat={c.category} className="h-5! px-2! text-[10px]!" />
                            <span className="text-[12px] text-dim">{c.estate ? `${c.estate.targetYield}% target yield` : c.creator}</span>
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className="text-right"><Tez v={c.floor} className="font-medium" /></td>
                    <td className="text-right"><Change v={c.floorChange * (tf === "1h" ? 0.2 : tf === "7d" ? 2.1 : tf === "30d" ? 3.4 : 1)} /></td>
                    <td className="text-right"><Tez v={c.topOffer} /></td>
                    <td className="text-right"><Tez v={c.vol1d * m} className="font-medium" /></td>
                    <td className="text-right num">{fmtNum(Math.round(c.sales1d * m))}</td>
                    <td className="text-right num">{fmtNum(c.owners)}</td>
                    <td className="text-right num">{fmtNum(c.supply)}</td>
                    <td className="pr-3"><Sparkline data={c.spark} className="w-24 h-8 ml-auto" /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- Items */
function ItemsGrid({ cat }: { cat: Category | "all" }) {
  const store = useStore();
  const [buyNow, setBuyNow] = useState(true);
  const [sort, setSort] = useState("rec");
  const [dense, setDense] = useState(false);
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [cols, setCols] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(true);
  const pool = COLLECTIONS.filter((c) => cat === "all" || c.category === cat);

  const items = useMemo(() => {
    let r = allItems()
      .map((x) => store.view(x))
      .filter((x) => cat === "all" || getCollection(x.slug)!.category === cat)
      .filter((x) => cols.length === 0 || cols.includes(x.slug))
      .filter((x) => !buyNow || x.price != null)
      .filter((x) => (!min || (x.price ?? 0) >= +min) && (!max || (x.price ?? Infinity) <= +max));
    if (sort === "rec") r = r.sort((a, b) => (a.seed % 997) - (b.seed % 997));
    if (sort === "low") r = r.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    if (sort === "high") r = r.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    if (sort === "rare") r = r.sort((a, b) => a.rank / getCollection(a.slug)!.supply - b.rank / getCollection(b.slug)!.supply);
    if (sort === "liked") r = r.sort((a, b) => b.likes - a.likes);
    return r.slice(0, 120);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cat, cols, buyNow, min, max, sort, store.owned, store.listings]);

  return (
    <div className="pt-4">
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <button className="btn btn-soft h-9" onClick={() => setShowFilters(!showFilters)}>
          <SlidersHorizontal className="w-4 h-4" /> Filters
        </button>
        <span className="text-sm text-muted num">{items.length} results</span>
        <div className="ml-auto flex items-center gap-2">
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="input h-9 w-auto pr-8 rounded-full">
            <option value="rec">Recommended</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
            <option value="rare">Rarity</option>
            <option value="liked">Most favorited</option>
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
      </div>
      <div className={`grid gap-6 ${showFilters ? "lg:grid-cols-[240px_1fr]" : ""}`}>
        {showFilters && (
          <aside className="space-y-6 lg:sticky lg:top-24 self-start">
            <div>
              <div className="label mb-2">Status</div>
              <button className="chip" data-on={buyNow} onClick={() => setBuyNow(!buyNow)}>
                Buy now
              </button>
            </div>
            <div>
              <div className="label mb-2">Price (tez)</div>
              <div className="flex items-center gap-2">
                <input className="input h-9" placeholder="Min" inputMode="decimal" value={min} onChange={(e) => setMin(e.target.value.replace(/[^\d.]/g, ""))} />
                <span className="text-dim">to</span>
                <input className="input h-9" placeholder="Max" inputMode="decimal" value={max} onChange={(e) => setMax(e.target.value.replace(/[^\d.]/g, ""))} />
              </div>
            </div>
            <div>
              <div className="label mb-2">Collections</div>
              <div className="space-y-1 max-h-80 overflow-y-auto pr-1">
                {pool.map((c) => {
                  const on = cols.includes(c.slug);
                  return (
                    <label key={c.slug} className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-card cursor-pointer text-sm">
                      <input type="checkbox" checked={on} onChange={() => setCols(on ? cols.filter((x) => x !== c.slug) : [...cols, c.slug])} className="accent-[var(--brand)]" />
                      <span className="w-6 h-6 rounded-md overflow-hidden shrink-0">
                        <CollectionLogo c={c} className="w-full h-full" />
                      </span>
                      <span className="truncate">{c.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </aside>
        )}
        {items.length === 0 ? (
          <Empty title="Nothing here yet" body="Try removing a filter." />
        ) : (
          <div className={`grid gap-3 sm:gap-4 ${dense ? "grid-cols-2 sm:grid-cols-4 xl:grid-cols-6" : "grid-cols-2 md:grid-cols-3 xl:grid-cols-4"}`}>
            {items.map((it) => (
              <ItemCard key={it.key} item={it} dense={dense} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
