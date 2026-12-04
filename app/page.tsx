"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight, ShieldCheck, Timer } from "lucide-react";
import Artwork from "@/components/Artwork";
import CollectionLogo from "@/components/CollectionLogo";
import { ItemCard } from "@/components/Cards";
import { HeroChart, TokenTicker } from "@/components/Market";
import SheenHeadline from "@/components/home/SheenHeadline";
import Nexus from "@/components/home/Nexus";
import Staircase, { stairTiles } from "@/components/home/Staircase";
import { CatBadge, Change, Countdown, Sparkline, Tez, Verified } from "@/components/ui";
import { CATEGORY_META, COLLECTIONS, DROPS, WORLD_PHOTOS, fmtNum, fmtUsd, getCollection, getItems, tezToUsd, timeframeMult, type Category } from "@/lib/data";

export default function Home() {
  return (
    <>
      <Hero />
      <Worlds />
      <Trending />
      <PropertySpotlight />
      <Playable />
      <Gallery />
      <DropsRail />
      <Nexus />
      <Closing />
    </>
  );
}

/* ------------------------------------------------------------- First view */
function Hero() {
  return (
    <section className="relative overflow-hidden fv-bg">
      <div aria-hidden className="absolute inset-0 fv-lines pointer-events-none" />
      <TokenTicker />
      <div className="relative mx-auto max-w-[1480px] px-4 sm:px-6 pt-8 sm:pt-9 pb-14 grid lg:grid-cols-2 gap-12 xl:gap-16 items-center">
        <div className="min-w-0 rise">
          <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-muted">
            <span className="h-px w-8 bg-gradient-to-r from-transparent to-brand-2" />
            Real estate <span className="text-brand-2">×</span> Art <span className="text-brand-2">×</span> Games
          </div>
          <div className="mt-4">
            <SheenHeadline />
          </div>
          <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-muted">
            The Tezos marketplace of the Terraloom ecosystem: TERRACITY property interests, Liquen Arena items and art with royalties enforced on every sale.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/explore" className="btn btn-primary h-12 px-6 text-[15px]">
              Explore the market <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/create" className="btn btn-ghost h-12 px-6 text-[15px] backdrop-blur">
              Start creating
            </Link>
          </div>
          <div className="mt-7">
            <HeroChart />
          </div>
        </div>
        <div className="min-w-0 lg:pl-4">
          <Staircase />
        </div>
      </div>
      <div aria-hidden className="beam absolute left-0 right-0 bottom-0" />
    </section>
  );
}

/* ------------------------------------------------------------------ Worlds */
const WORLDS: { cat: Category; title: string; sub: string; slug: string }[] = [
  { cat: "estate", title: "The City", sub: "Fractional property with rent paid on-chain", slug: "cascade-house" },
  { cat: "games", title: "The Arena", sub: "Skins, boards and passes you use in Liquen Arena", slug: "grandmaster-sets" },
  { cat: "art", title: "The Gallery", sub: "Editions and 1/1s with enforced royalties", slug: "flowfield-atlas" },
];

function Worlds() {
  return (
    <section className="mx-auto max-w-[1480px] px-4 sm:px-6 mt-24">
      <Head kicker="Three worlds, one wallet" title={<>Everything you own, <em className="font-serif-i text-brand-2">in one place</em></>} />
      <div className="flex flex-col md:flex-row gap-3 md:h-[440px]">
        {WORLDS.map((w) => {
          const cols = COLLECTIONS.filter((c) => c.category === w.cat);
          const vol = cols.reduce((a, c) => a + c.vol1d, 0);
          const c = getCollection(w.slug)!;
          return (
            <Link
              key={w.cat}
              href={`/explore?cat=${w.cat}`}
              className="group relative overflow-hidden rounded-2xl border border-line h-[280px] md:h-auto md:flex-1 md:hover:flex-[1.9] transition-[flex-grow] duration-700 ease-[cubic-bezier(.2,.8,.2,1)]"
            >
              <Artwork w={900} style={c.style} seed={c.slug.length * 131 + 9} photo={WORLD_PHOTOS[w.cat]} palette={c.palette} className="reveal-img absolute inset-0 w-full h-full" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/10" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                <div className="text-[11px] uppercase tracking-[0.2em] text-white/60">{CATEGORY_META[w.cat].label}</div>
                <div className="font-serif-i text-5xl mt-1">{w.title}</div>
                <p className="mt-2 text-sm text-white/70 max-w-xs">{w.sub}</p>
                <div className="mt-4 flex items-center gap-4 text-[12px] text-white/70">
                  <span>{cols.length} collections</span>
                  <span className="w-1 h-1 rounded-full bg-white/40" />
                  <span>
                    <Tez v={vol} className="text-white" /> 24h
                  </span>
                  <ArrowUpRight className="w-4 h-4 ml-auto text-white/60 group-hover:text-white group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Trending */
function Trending() {
  const [tab, setTab] = useState<"trending" | "top">("trending");
  const [cat, setCat] = useState<Category | "all">("all");
  const [tf, setTf] = useState("1d");
  const rows = useMemo(() => {
    const m = timeframeMult[tf];
    let r = COLLECTIONS.filter((c) => cat === "all" || c.category === cat).map((c) => ({ c, vol: c.vol1d * m, chg: c.floorChange * (tf === "1h" ? 0.2 : tf === "7d" ? 2.1 : tf === "30d" ? 3.4 : 1) }));
    r = tab === "top" ? r.sort((a, b) => b.vol - a.vol) : r.sort((a, b) => b.chg * Math.log(b.c.sales1d + 2) - a.chg * Math.log(a.c.sales1d + 2));
    return r.slice(0, 8);
  }, [tab, cat, tf]);

  return (
    <section className="mx-auto max-w-[1480px] px-4 sm:px-6 mt-28">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <div className="label mb-3">Market</div>
          <div className="flex items-baseline gap-6">
            {(["trending", "top"] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)} className={`display text-3xl sm:text-4xl font-semibold tracking-tight transition-colors ${tab === t ? "text-fg" : "text-dim hover:text-muted"}`}>
                {t === "trending" ? "Trending" : "Top"}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(["all", "estate", "games", "art"] as const).map((k) => (
            <button key={k} className="chip" data-on={cat === k} onClick={() => setCat(k)}>
              {k === "all" ? "All" : CATEGORY_META[k].short}
            </button>
          ))}
          <div className="flex rounded-full border border-line p-0.5">
            {["1h", "1d", "7d", "30d"].map((t) => (
              <button key={t} onClick={() => setTf(t)} className={`px-3 h-7 rounded-full text-[12px] font-medium num ${tf === t ? "bg-brand text-brand-ink" : "text-muted hover:text-fg"}`}>
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-card/40 overflow-hidden">
        <div className="hidden sm:grid grid-cols-[40px_1fr_130px_130px_110px_96px] gap-4 px-5 h-11 items-center text-[11px] uppercase tracking-wider text-dim border-b border-line">
          <span>#</span>
          <span>Collection</span>
          <span className="text-right">Floor</span>
          <span className="text-right">Volume</span>
          <span className="text-right">Owners</span>
          <span className="text-right">7d</span>
        </div>
        {rows.map(({ c, vol, chg }, k) => (
          <Link
            key={c.slug}
            href={`/collection/${c.slug}`}
            className="group grid grid-cols-[28px_1fr_auto] sm:grid-cols-[40px_1fr_130px_130px_110px_96px] gap-4 px-4 sm:px-5 h-[76px] items-center border-b border-line last:border-0 hover:bg-card-2/60 transition-colors"
          >
            <span className="num text-dim">{String(k + 1).padStart(2, "0")}</span>
            <span className="flex items-center gap-3.5 min-w-0">
              <span className="w-12 h-12 rounded-xl overflow-hidden shrink-0">
                <CollectionLogo c={c} className="reveal-img w-full h-full" />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 font-semibold truncate">
                  <span className="truncate">{c.name}</span> {c.verified && <Verified className="w-4 h-4 shrink-0" />}
                </span>
                <span className="flex items-center gap-2 text-[12px] text-dim">
                  <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: CATEGORY_META[c.category].color }} />
                  <span className="truncate">{c.estate ? `${c.estate.targetYield}% yield · ${c.estate.location}` : c.game ? `Playable · ${c.game.game}` : c.creator}</span>
                </span>
              </span>
            </span>
            <span className="text-right">
              <Tez v={c.floor} className="font-medium" />
              <Change v={chg} className="block text-[12px]" />
            </span>
            <span className="hidden sm:block text-right">
              <Tez v={vol} className="font-medium" />
              <span className="block text-[12px] text-dim num">{fmtUsd(tezToUsd(vol))}</span>
            </span>
            <span className="hidden sm:block text-right num text-muted">{fmtNum(c.owners)}</span>
            <span className="hidden sm:flex justify-end">
              <Sparkline data={c.spark} className="w-24 h-8" />
            </span>
          </Link>
        ))}
      </div>
      <div className="mt-4 flex justify-end">
        <Link href="/explore" className="text-sm text-muted hover:text-fg inline-flex items-center gap-1.5">
          All collections <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </section>
  );
}

/* ------------------------------------------------------ Property spotlight */
function PropertySpotlight() {
  const props = COLLECTIONS.filter((c) => c.category === "estate");
  const [sel, setSel] = useState(props[1].slug);
  const c = props.find((p) => p.slug === sel)!;
  const e = c.estate!;
  return (
    <section className="mt-28 relative border-y border-line bg-bg-2 overflow-hidden">
      <div aria-hidden className="absolute inset-0 glow-brand opacity-70 pointer-events-none" />
      <div className="relative mx-auto max-w-[1480px] px-4 sm:px-6 py-16">
        <Head kicker="Real estate · with TERRACITY" title={<>Own a share of the <em className="font-serif-i text-brand-2">skyline</em></>} href="/explore?cat=estate" cta="All properties" />
        <div className="grid lg:grid-cols-[1.35fr_1fr] gap-6">
          <Link href={`/collection/${c.slug}`} className="group relative rounded-2xl overflow-hidden border border-line min-h-[340px] lg:min-h-[460px]">
            <Artwork key={c.slug} w={1000} style={c.style} seed={c.slug.length * 131 + 9} photo={c.cover} palette={c.palette} className="absolute inset-0 w-full h-full group-hover:scale-[1.03] transition-transform duration-1000" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
            <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-black/55 backdrop-blur px-3 h-8 text-[12px] text-white">
              <ShieldCheck className="w-3.5 h-3.5 text-mint" /> SPV verified · KYC-gated transfers
            </span>
            <div className="absolute inset-x-0 bottom-0 p-6 text-white">
              <div className="text-[12px] text-white/60">
                {e.type} · {e.location}
              </div>
              <div className="font-serif-i text-5xl sm:text-6xl mt-1">{c.name}</div>
            </div>
          </Link>
          <div className="flex flex-col gap-4">
            <div className="rounded-2xl border border-line bg-card/70 backdrop-blur p-6">
              <div className="grid grid-cols-2 gap-5">
                <Fact k="Target yield" v={<span className="text-mint">{e.targetYield}%</span>} />
                <Fact k="Valuation" v={fmtUsd(e.valuationUsd)} />
                <Fact k="Minimum" v={fmtUsd(e.minInvestUsd)} />
                <Fact k="Occupancy" v={`${e.occupancy}%`} />
              </div>
              <div className="mt-6">
                <div className="flex justify-between text-[12px] text-muted mb-2">
                  <span>Subscribed</span>
                  <span className="num">{e.fundedPct}%</span>
                </div>
                <div className="h-2 rounded-full bg-card-2 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-brand-deep via-brand to-brand-2" style={{ width: `${e.fundedPct}%` }} />
                </div>
              </div>
              <div className="mt-6 flex items-center justify-between gap-3">
                <div>
                  <div className="label">Floor per lot</div>
                  <Tez v={c.floor} usd className="text-xl font-semibold mt-1" />
                </div>
                <Link href={`/collection/${c.slug}`} className="btn btn-primary">
                  View lots <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 flex-1">
              {props.map((p) => (
                <button
                  key={p.slug}
                  onClick={() => setSel(p.slug)}
                  aria-pressed={p.slug === sel}
                  className={`group relative rounded-xl overflow-hidden border text-left min-h-[92px] last:odd:col-span-2 transition-colors ${p.slug === sel ? "border-brand" : "border-line hover:border-line-2"}`}
                >
                  <Artwork w={300} style={p.style} seed={p.slug.length * 997} photo={getItems(p.slug)[0].photo} palette={p.palette} className={`absolute inset-0 w-full h-full ${p.slug === sel ? "" : "reveal-img"}`} />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/85 to-black/10" />
                  <span className="absolute left-3 bottom-2.5 right-3 text-white">
                    <span className="block text-[13px] font-semibold truncate">{p.name}</span>
                    <span className="block text-[11px] text-white/70">
                      {p.estate!.targetYield}% · {p.estate!.location.split(",")[0]}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Fact({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div>
      <div className="label">{k}</div>
      <div className="num text-2xl font-semibold mt-1">{v}</div>
    </div>
  );
}

/** First listed tokens of each collection, skipping any already on the stair. */
function homePicks(spec: [string, number][]) {
  const onStair = new Set(stairTiles().map((t) => t.it.key));
  return spec.flatMap(([slug, n]) =>
    getItems(slug)
      .filter((x) => x.price != null && !onStair.has(x.key))
      .slice(0, n),
  );
}

/* ---------------------------------------------------------------- Playable */
function Playable() {
  const items = useMemo(() => homePicks([["arena-avatars", 2], ["liquen-dice-forge", 2], ["grandmaster-sets", 2], ["arena-boards", 1], ["arena-season-01", 1]]), []);
  return (
    <section className="mx-auto max-w-[1480px] px-4 sm:px-6 mt-28 grid lg:grid-cols-[minmax(0,340px)_1fr] gap-10 items-start">
      <div className="lg:sticky lg:top-24">
        <div className="label mb-3">Games · with Liquen Arena</div>
        <h2 className="display text-3xl sm:text-4xl font-semibold tracking-tight leading-tight">
          Bought here,
          <span className="font-script text-5xl sm:text-6xl font-normal text-violet block -mt-1 pr-4">played there.</span>
        </h2>
        <p className="text-muted mt-4 text-sm leading-relaxed">
          Avatars, dice, boards, chess sets and season passes are tokens in your wallet. Liquen Arena reads them when you sign in with the same Tezos address, so a purchase shows up in your next match.
        </p>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {items.map((it) => (
          <ItemCard key={it.key} item={it} dense />
        ))}
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- Gallery */
function Gallery() {
  const items = useMemo(() => homePicks([["glass-bodies", 1], ["concrete-light", 1], ["solar-liturgy", 1], ["bauhaus-tez", 1], ["flowfield-atlas", 1]]), []);
  const [lead, ...rest] = items;
  const lc = getCollection(lead.slug)!;
  return (
    <section className="mx-auto max-w-[1480px] px-4 sm:px-6 mt-28">
      <Head kicker="Art · TZIP-21 provenance" title={<>Fresh on the <em className="font-serif-i text-brand-2">wall</em></>} href="/explore?cat=art" cta="All art" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Link href={`/item/${lead.slug}/${lead.id}`} className="group relative col-span-2 row-span-2 rounded-2xl overflow-hidden border border-line min-h-[360px]">
          <Artwork w={900} style={lc.style} seed={lead.seed} photo={lead.photo} palette={lc.palette} className="absolute inset-0 w-full h-full group-hover:scale-[1.03] transition-transform duration-1000" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6 flex items-end justify-between gap-4 text-white">
            <div className="min-w-0">
              <div className="text-[12px] text-white/70 flex items-center gap-1.5">
                {lc.name} {lc.verified && <Verified className="w-4 h-4" />}
              </div>
              <div className="font-serif-i text-4xl truncate">{lead.name}</div>
              <div className="text-[12px] text-white/60 mt-1">
                by {lc.creator} · {lc.royalty}% royalty
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[11px] uppercase tracking-wider text-white/60">Price</div>
              <Tez v={lead.price} className="text-xl font-semibold" />
            </div>
          </div>
        </Link>
        {rest.slice(0, 4).map((it) => (
          <ItemCard key={it.key} item={it} dense />
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------- Drops */
function DropsRail() {
  return (
    <section className="mx-auto max-w-[1480px] px-4 sm:px-6 mt-28">
      <Head kicker="Launchpad" title="Drops" href="/drops" cta="All drops" />
      <div className="flex gap-4 overflow-x-auto no-scrollbar snap-x -mx-4 px-4 sm:mx-0 sm:px-0 pb-2">
        {DROPS.map((d) => {
          const live = d.startsInSec <= 0;
          return (
            <Link key={d.name} href="/drops" className="group snap-start shrink-0 w-[290px] sm:w-[330px] rounded-2xl overflow-hidden border border-line bg-card hover:border-line-2 transition-colors">
              <div className="relative aspect-[4/3] overflow-hidden">
                <Artwork w={340} style={d.style} seed={d.name.length * 7919} photo={d.photo} palette={d.palette} className="reveal-img w-full h-full" />
                <span className={`absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full px-2.5 h-7 text-[12px] font-medium backdrop-blur ${live ? "bg-brand text-brand-ink" : "bg-black/55 text-white"}`}>
                  {live ? (
                    <>
                      <span className="w-1.5 h-1.5 rounded-full bg-white live-dot" /> Minting now
                    </>
                  ) : (
                    <>
                      <Timer className="w-3.5 h-3.5" /> <Countdown sec={d.startsInSec} />
                    </>
                  )}
                </span>
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-semibold truncate">{d.name}</div>
                  <CatBadge cat={d.category} />
                </div>
                <div className="text-[13px] text-dim">by {d.creator}</div>
                <div className="mt-3 flex justify-between text-[13px]">
                  <span className="text-muted">
                    Price <Tez v={d.price} className="text-fg font-medium ml-1" />
                  </span>
                  <span className="text-muted num">{live ? `${fmtNum(d.minted)} / ${fmtNum(d.supply)}` : `${fmtNum(d.supply)} items`}</span>
                </div>
                {live && (
                  <div className="mt-2 h-1 rounded-full bg-card-2 overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-brand to-brand-2" style={{ width: `${(d.minted / d.supply) * 100}%` }} />
                  </div>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- Closing */
function Closing() {
  return (
    <section className="mx-auto max-w-[1480px] px-4 sm:px-6 mt-28">
      <div className="relative overflow-hidden rounded-3xl border border-line-2 fv-bg">
        <div aria-hidden className="absolute inset-0 fv-lines opacity-70" />
        <div className="relative grid md:grid-cols-[auto_1fr] gap-8 items-center p-8 sm:p-12">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/terrastra-mark.png" alt="" width={144} height={160} className="w-24 sm:w-32 h-auto drop-shadow-[0_0_40px_rgba(47,134,255,0.45)]" />
          <div>
            <h2 className="font-serif-i text-4xl sm:text-6xl leading-[1.05]">
              <span className="sheen pr-2">One address.</span> <span className="sheen pr-2">Three worlds.</span>
            </h2>
            <p className="mt-4 text-muted max-w-2xl">
              The same Tezos wallet works in TERRACITY, Liquen Arena and Terrastra. Fees are a fraction of a cent, trades settle in about 15 seconds, and royalties are paid on every sale.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/create" className="btn btn-primary h-11 px-5">
                Mint on Terrastra
              </Link>
              <Link href="/create?type=estate" className="btn btn-ghost h-11 px-5">
                Tokenize a property
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ shared */
function Head({ kicker, title, href, cta = "View all" }: { kicker: string; title: React.ReactNode; href?: string; cta?: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
      <div>
        <div className="label mb-3">{kicker}</div>
        <h2 className="display text-3xl sm:text-[42px] font-semibold tracking-tight leading-[1.05]">{title}</h2>
      </div>
      {href && (
        <Link href={href} className="text-sm text-muted hover:text-fg inline-flex items-center gap-1.5">
          {cta} <ArrowRight className="w-4 h-4" />
        </Link>
      )}
    </div>
  );
}
