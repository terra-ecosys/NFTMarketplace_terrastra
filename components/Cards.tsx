"use client";

import Link from "next/link";
import { Check, Gamepad2, Heart, Landmark, Plus, ShieldCheck } from "lucide-react";
import Artwork from "./Artwork";
import CollectionLogo from "./CollectionLogo";
import { Avatar, CatBadge, Change, Sparkline, Tez, Verified } from "./ui";
import { fmtNum, fmtUsd, getCollection, tezToUsd, type Collection, type Item } from "@/lib/data";
import { useStore } from "@/lib/store";

export function ItemCard({ item: raw, dense = false, selectable = false }: { item: Item; dense?: boolean; selectable?: boolean }) {
  const store = useStore();
  const item = store.view(raw);
  const c = getCollection(item.slug)!;
  const inCart = store.cart.includes(item.key);
  const mine = store.owned.includes(item.key);
  const liked = store.liked.includes(item.key);
  const href = `/item/${item.slug}/${item.id}`;

  return (
    <div className={`group relative panel overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-line-2 hover:shadow-[var(--shadow)] ${inCart ? "ring-2 ring-brand border-transparent" : ""}`}>
      <Link href={href} className="block relative aspect-square overflow-hidden bg-card-2">
        <Artwork style={c.style} seed={item.seed} photo={item.photo} palette={c.palette} hint={item.traits[0]?.value} className="w-full h-full transition-transform duration-500 group-hover:scale-[1.04]" />
        <div className="absolute inset-x-0 top-0 p-2.5 flex items-start justify-between">
          {c.category === "estate" ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/55 backdrop-blur px-2 h-6 text-[11px] font-medium text-white">
              <Landmark className="w-3 h-3" /> {c.estate!.targetYield}% yield
            </span>
          ) : c.category === "games" ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/55 backdrop-blur px-2 h-6 text-[11px] font-medium text-white">
              <Gamepad2 className="w-3 h-3" /> Playable
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full bg-black/55 backdrop-blur px-2 h-6 text-[11px] font-medium text-white num">#{item.rank}</span>
          )}
          <button
            onClick={(e) => {
              e.preventDefault();
              store.toggleLike(item.key);
            }}
            className="w-7 h-7 grid place-items-center rounded-full bg-black/55 backdrop-blur text-white opacity-0 group-hover:opacity-100 focus:opacity-100 data-[on=true]:opacity-100 transition-opacity"
            data-on={liked}
            aria-label="Favorite"
          >
            <Heart className={`w-3.5 h-3.5 ${liked ? "fill-brand text-brand" : ""}`} />
          </button>
        </div>
        {selectable && item.price != null && !mine && (
          <button
            onClick={(e) => {
              e.preventDefault();
              store.toggleCart(item.key);
            }}
            className={`absolute bottom-2.5 left-2.5 w-7 h-7 grid place-items-center rounded-lg border-2 transition ${inCart ? "bg-brand border-brand text-brand-ink" : "bg-black/40 border-white/70 text-transparent hover:text-white"}`}
            aria-label="Select"
          >
            <Check className="w-4 h-4" />
          </button>
        )}
      </Link>
      <div className={dense ? "p-2.5" : "p-3.5"}>
        <div className="flex items-center gap-1 text-[12px] text-muted truncate">
          <span className="truncate">{c.name}</span>
          {c.verified && <Verified className="w-3.5 h-3.5 shrink-0" />}
        </div>
        <Link href={href} className={`block font-semibold truncate ${dense ? "text-[13px]" : "text-[15px]"} mt-0.5`}>
          {item.name}
        </Link>
        <div className="mt-2.5 flex items-end justify-between gap-2">
          <div className="min-w-0">
            {item.price != null ? (
              <>
                <Tez v={item.price} className={`${dense ? "text-sm" : "text-base"} font-semibold`} />
                {!dense && <div className="text-[11px] text-dim num">{fmtUsd(tezToUsd(item.price))}</div>}
              </>
            ) : (
              <div className="text-[13px] text-muted">
                {mine ? "Owned by you" : "Not listed"}
                {!dense && item.lastSale != null && !mine && (
                  <div className="text-[11px] text-dim">
                    Last <Tez v={item.lastSale} />
                  </div>
                )}
              </div>
            )}
          </div>
          {!dense && c.category === "estate" && item.units && (
            <span className="text-[11px] text-dim num shrink-0 inline-flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" /> KYC
            </span>
          )}
        </div>
      </div>
      {item.price != null && !mine && (
        <div className="absolute inset-x-0 bottom-0 translate-y-full group-hover:translate-y-0 transition-transform duration-200 flex">
          <button
            onClick={() => store.requireWallet(() => store.startCheckout([item.key]))}
            className="flex-1 h-10 bg-brand text-brand-ink text-sm font-semibold hover:brightness-110"
          >
            Buy now
          </button>
          <button
            onClick={() => {
              store.toggleCart(item.key);
              if (!inCart) store.toast({ title: "Added to cart", body: item.name, tone: "ok" });
            }}
            className="w-12 h-10 grid place-items-center bg-brand/85 text-brand-ink border-l border-black/15 hover:brightness-110"
            aria-label={inCart ? "Remove from cart" : "Add to cart"}
          >
            {inCart ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          </button>
        </div>
      )}
    </div>
  );
}

export function CollectionCard({ c }: { c: Collection }) {
  const hero = c.spark; // used for sparkline
  return (
    <Link href={`/collection/${c.slug}`} className="group panel overflow-hidden block hover:border-line-2 transition-colors">
      <div className="relative h-36 overflow-hidden">
        <Artwork w={420} style={c.style} seed={c.spark.length * 7 + c.slug.length * 131} photo={c.cover} palette={c.palette} className="w-full h-full scale-110 group-hover:scale-[1.16] transition-transform duration-700" />
        <div className="absolute inset-0 bg-gradient-to-t from-card via-card/10 to-transparent" />
        <CatBadge cat={c.category} className="absolute top-3 left-3 bg-black/50! backdrop-blur" />
      </div>
      <div className="px-4 pb-4 -mt-7 relative">
        <div className="w-14 h-14 rounded-2xl overflow-hidden ring-4 ring-card bg-card-2">
          <CollectionLogo c={c} className="w-full h-full" />
        </div>
        <div className="mt-2 flex items-center gap-1.5">
          <span className="font-semibold truncate">{c.name}</span>
          {c.verified && <Verified />}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-[13px]">
          <div>
            <div className="text-dim text-[11px]">Floor</div>
            <Tez v={c.floor} className="font-medium" />
          </div>
          <div>
            <div className="text-dim text-[11px]">24h vol</div>
            <Tez v={c.vol1d} className="font-medium" />
          </div>
          <div className="flex items-end justify-end">
            <Sparkline data={hero} className="w-16 h-6" />
          </div>
        </div>
      </div>
    </Link>
  );
}

export function OwnerChip({ addr, label }: { addr: string; label?: string }) {
  return (
    <Link href="/profile" className="inline-flex items-center gap-2 hover:text-fg text-muted min-w-0">
      <Avatar addr={addr} size={20} />
      <span className="num text-[13px] truncate">{label ?? `${addr.slice(0, 5)}…${addr.slice(-4)}`}</span>
    </Link>
  );
}

export { Change, fmtNum };
