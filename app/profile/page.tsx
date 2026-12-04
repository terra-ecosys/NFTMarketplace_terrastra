"use client";

import Link from "next/link";
import { useState } from "react";
import { Copy, ShieldCheck, Wallet } from "lucide-react";
import Artwork from "@/components/Artwork";
import { CollectionCard, ItemCard } from "@/components/Cards";
import { Avatar, Empty, Stat, Tez } from "@/components/ui";
import { COLLECTIONS, fmtUsd, shortAddr, tezToUsd, type ArtStyle } from "@/lib/data";
import { resolveKey, useStore } from "@/lib/store";

type Tab = "collected" | "created" | "offers" | "favorites" | "watchlist";
const STYLE: Record<string, ArtStyle> = { art: "strata", game: "dice", estate: "house" };
const PAL = ["#0E1B2C", "#FF6B3D", "#F4C98B", "#3FD9A0", "#9C8CFF", "#F3F0EA"];

export default function ProfilePage() {
  const s = useStore();
  const [tab, setTab] = useState<Tab>("collected");

  if (!s.hydrated) return <div className="min-h-[60vh]" />;
  if (!s.wallet)
    return (
      <div className="mx-auto max-w-xl px-4 pt-24 text-center">
        <div className="w-16 h-16 rounded-3xl bg-brand/15 text-brand grid place-items-center mx-auto">
          <Wallet className="w-7 h-7" />
        </div>
        <h1 className="display text-4xl font-bold mt-6">Your portfolio</h1>
        <p className="text-muted mt-3">Connect a Tezos wallet to see your property interests, game items and art in one place, along with the rent your properties pay out.</p>
        <button className="btn btn-primary h-12 px-6 mt-8" onClick={() => s.setWalletOpen(true)}>
          Connect wallet
        </button>
      </div>
    );

  const owned = s.owned.map(resolveKey).filter(Boolean) as NonNullable<ReturnType<typeof resolveKey>>[];
  const value = owned.reduce((a, { c }) => a + c.floor, 0);
  const annualIncomeUsd = owned.reduce((a, { c, it }) => a + (c.estate && it.units ? it.units * c.estate.unitPriceUsd * (c.estate.targetYield / 100) : 0), 0);
  const liked = s.liked.map(resolveKey).filter(Boolean) as NonNullable<ReturnType<typeof resolveKey>>[];

  const counts: Record<Tab, number> = { collected: owned.length, created: s.minted.length, offers: s.offers.length, favorites: liked.length, watchlist: s.watch.length };

  return (
    <div>
      <div className="h-44 sm:h-56 relative overflow-hidden">
        <div className="absolute inset-0 glow-brand" />
        <div className="absolute inset-0 grid-bg" />
      </div>
      <div className="mx-auto max-w-[1480px] px-4 sm:px-6 -mt-16 relative">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="flex items-end gap-5">
            <Avatar addr={s.wallet.address} size={120} className="ring-4! ring-bg! shadow-2xl" />
            <div className="pb-2 min-w-0">
              <h1 className="display text-3xl sm:text-4xl font-bold num">{shortAddr(s.wallet.address)}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-[13px] text-muted">
                <button
                  className="inline-flex items-center gap-1 hover:text-fg num"
                  onClick={() => {
                    navigator.clipboard?.writeText(s.wallet!.address).catch(() => {});
                    s.toast({ title: "Address copied", tone: "info" });
                  }}
                >
                  {s.wallet.address.slice(0, 14)}… <Copy className="w-3 h-3" />
                </button>
                <span>via {s.wallet.provider}</span>
                {s.verified ? (
                  <span className="inline-flex items-center gap-1 text-mint"><ShieldCheck className="w-3.5 h-3.5" /> Verified investor</span>
                ) : (
                  <button className="inline-flex items-center gap-1 text-brand" onClick={() => s.setKycOpen(true)}><ShieldCheck className="w-3.5 h-3.5" /> Verify for real estate</button>
                )}
              </div>
            </div>
          </div>
          <div className="panel p-5 grid grid-cols-2 sm:grid-cols-4 gap-6">
            <Stat label="Balance"><Tez v={s.wallet.balance} /></Stat>
            <Stat label="Portfolio (floor)"><Tez v={value} /> <span className="text-[12px] text-dim num">{fmtUsd(tezToUsd(value))}</span></Stat>
            <Stat label="Est. rent per year"><span className="text-mint num">{fmtUsd(annualIncomeUsd, false)}</span></Stat>
            <Stat label="Items"><span className="num">{owned.length}</span></Stat>
          </div>
        </div>

        <div className="mt-10 flex gap-6 border-b border-line overflow-x-auto no-scrollbar">
          {(Object.keys(counts) as Tab[]).map((t) => (
            <button key={t} className="tab capitalize shrink-0" data-on={tab === t} onClick={() => setTab(t)}>
              {t} <span className="num text-dim ml-1">{counts[t]}</span>
            </button>
          ))}
        </div>

        <div className="pt-6">
          {tab === "collected" &&
            (owned.length === 0 ? (
              <Empty title="Nothing collected yet" body="Items you buy show up here, and property lots show their projected rent." action={<Link href="/explore?view=items" className="btn btn-primary">Browse items</Link>} />
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
                {owned.map(({ it }) => <ItemCard key={it.key} item={it} />)}
              </div>
            ))}
          {tab === "created" &&
            (s.minted.length === 0 ? (
              <Empty title="You haven't created anything yet" action={<Link href="/create" className="btn btn-primary">Open Studio</Link>} />
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
                {s.minted.map((m, i) => (
                  <div key={i} className="panel overflow-hidden">
                    <div className="aspect-square"><Artwork style={STYLE[m.kind] ?? "strata"} seed={m.seed} palette={PAL} className="w-full h-full" /></div>
                    <div className="p-3.5">
                      <div className="text-[12px] text-muted capitalize">{m.kind === "estate" ? "Pending review" : m.kind}</div>
                      <div className="font-semibold truncate">{m.name}</div>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          {tab === "offers" &&
            (s.offers.length === 0 ? (
              <Empty title="No offers made" body="Offers you sign on any item show up here." />
            ) : (
              <div className="panel divide-y divide-line">
                {s.offers.map((o, i) => {
                  const r = resolveKey(o.key);
                  if (!r) return null;
                  return (
                    <Link key={i} href={`/item/${r.it.slug}/${r.it.id}`} className="flex items-center gap-4 p-4 hover:bg-card-2">
                      <span className="w-12 h-12 rounded-lg overflow-hidden shrink-0">
                        <Artwork w={56} style={r.c.style} seed={r.it.seed} photo={r.it.photo} palette={r.c.palette} hint={r.it.traits[0]?.value} className="w-full h-full" />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block font-medium truncate">{r.it.name}</span>
                        <span className="text-[12px] text-dim">{r.c.name} · expires in {o.expires}</span>
                      </span>
                      <Tez v={o.amount} compact={false} className="font-semibold" />
                    </Link>
                  );
                })}
              </div>
            ))}
          {tab === "favorites" &&
            (liked.length === 0 ? (
              <Empty title="No favorites yet" body="Tap the heart on any item to save it here." />
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
                {liked.map(({ it }) => <ItemCard key={it.key} item={it} />)}
              </div>
            ))}
          {tab === "watchlist" &&
            (s.watch.length === 0 ? (
              <Empty title="Your watchlist is empty" body="Star collections on Explore to track their floor and volume." action={<Link href="/explore" className="btn btn-primary">Explore collections</Link>} />
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {COLLECTIONS.filter((c) => s.watch.includes(c.slug)).map((c) => <CollectionCard key={c.slug} c={c} />)}
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}

