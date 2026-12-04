"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRightLeft, ShoppingCart, Star, Tag, Zap } from "lucide-react";
import Artwork from "./Artwork";
import { OwnerChip } from "./Cards";
import { Tez } from "./ui";
import { fmtAgo, getActivity, getCollection, getItems, type ActivityKind } from "@/lib/data";

/* --------------------------------------------------------------- activity */
const KIND: Record<ActivityKind, { label: string; icon: React.ElementType; cls: string }> = {
  sale: { label: "Sale", icon: ShoppingCart, cls: "text-mint" },
  list: { label: "Listing", icon: Tag, cls: "text-fg" },
  offer: { label: "Offer", icon: Zap, cls: "text-sand" },
  transfer: { label: "Transfer", icon: ArrowRightLeft, cls: "text-muted" },
  mint: { label: "Mint", icon: Star, cls: "text-violet" },
};

export default function ActivityTable({ slug, itemId }: { slug?: string; itemId?: number }) {
  const [kinds, setKinds] = useState<ActivityKind[]>([]);
  const rows = useMemo(() => {
    let r = getActivity(slug, itemId ? 60 : 40);
    if (itemId) r = r.map((a, i) => ({ ...a, itemId, agoMin: a.agoMin * 9 + i * 30 })).slice(0, 10);
    return r.filter((a) => !kinds.length || kinds.includes(a.kind));
  }, [slug, itemId, kinds]);
  return (
    <div className="pt-5">
      {!itemId && (
        <div className="flex flex-wrap gap-2 mb-4">
          {(Object.keys(KIND) as ActivityKind[]).map((k) => {
            const on = kinds.includes(k);
            return (
              <button key={k} className="chip" data-on={on} onClick={() => setKinds(on ? kinds.filter((x) => x !== k) : [...kinds, k])}>
                {KIND[k].label}
              </button>
            );
          })}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="text-[11px] uppercase tracking-wider text-dim border-b border-line">
              <th className="text-left font-medium py-3">Event</th>
              {!itemId && <th className="text-left font-medium">Item</th>}
              <th className="text-right font-medium">Price</th>
              <th className="text-left font-medium pl-6">From</th>
              <th className="text-left font-medium">To</th>
              <th className="text-right font-medium">Time</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a, i) => {
              const K = KIND[a.kind];
              const c = getCollection(a.slug)!;
              const it = getItems(a.slug).find((x) => x.id === a.itemId);
              return (
                <tr key={i} className="border-b border-line hover:bg-card">
                  <td className="py-3">
                    <span className={`inline-flex items-center gap-2 font-medium ${K.cls}`}>
                      <K.icon className="w-4 h-4" /> {K.label}
                    </span>
                  </td>
                  {!itemId && (
                    <td>
                      <Link href={`/item/${a.slug}/${a.itemId}`} className="flex items-center gap-2.5 hover:underline underline-offset-4">
                        <span className="w-8 h-8 rounded-lg overflow-hidden">
                          {it && <Artwork w={48} style={c.style} seed={it.seed} photo={it.photo} palette={c.palette} hint={it.traits[0]?.value} className="w-full h-full" />}
                        </span>
                        {it?.name ?? `#${a.itemId}`}
                      </Link>
                    </td>
                  )}
                  <td className="text-right"><Tez v={a.price} compact={false} /></td>
                  <td className="pl-6">{a.from === "Mint" ? <span className="text-dim">Null address</span> : <OwnerChip addr={a.from} />}</td>
                  <td><OwnerChip addr={a.to} /></td>
                  <td className="text-right text-muted num">{fmtAgo(a.agoMin)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

