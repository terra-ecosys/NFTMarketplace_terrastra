"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { LogOut, Menu, Moon, Search, ShieldCheck, ShoppingBag, Sun, User, Wallet, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { allItems, COLLECTIONS, getCollection, shortAddr } from "@/lib/data";
import { useMarkets } from "@/lib/market";
import { LivePrice, Pct } from "./Market";
import Artwork from "./Artwork";
import CollectionLogo from "./CollectionLogo";
import { Avatar, CatBadge, Tez, TezMark, Verified } from "./ui";

const NAV = [
  { href: "/explore", label: "Explore" },
  { href: "/explore?cat=estate", label: "Real Estate" },
  { href: "/explore?cat=games", label: "Games" },
  { href: "/explore?cat=art", label: "Art" },
  { href: "/drops", label: "Drops" },
  { href: "/create", label: "Create" },
];

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 shrink-0" aria-label="Terrastra home">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/terrastra-mark.png" alt="" width={144} height={160} className="h-10 w-auto" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/terrastra-wordmark.png" alt="Terrastra" width={577} height={64} className="hidden min-[400px]:block h-[18px] w-auto" />
    </Link>
  );
}

function XtzPill() {
  const { coins, status } = useMarkets();
  const x = coins[0];
  return (
    <Link
      href="/markets/tezos"
      className="hidden lg:flex items-center gap-1.5 text-[13px] text-muted num px-3 h-9 rounded-full border border-line hover:border-line-2 hover:text-fg transition-colors"
      title={status === "live" ? "Live XTZ price from Coinbase. Open markets" : "XTZ price. Open markets"}
    >
      <TezMark className="w-3.5 h-3.5 text-brand" /> <LivePrice v={x.q?.price} />
      <Pct v={x.q?.change24h} className="text-[12px]" />
    </Link>
  );
}

function ThemeToggle() {
  const [light, setLight] = useState(false);
  useEffect(() => setLight(document.documentElement.dataset.theme === "light"), []);
  return (
    <button
      className="w-10 h-10 grid place-items-center rounded-full hover:bg-card-2 text-muted hover:text-fg"
      aria-label="Toggle theme"
      onClick={() => {
        const next = light ? "dark" : "light";
        document.documentElement.dataset.theme = next;
        try {
          localStorage.setItem("terrastra.theme", next);
        } catch {}
        setLight(!light);
      }}
    >
      {light ? <Moon className="w-[18px] h-[18px]" /> : <Sun className="w-[18px] h-[18px]" />}
    </button>
  );
}

function SearchBox({ onNavigate }: { onNavigate?: () => void }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  const router = useRouter();
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "/" && !(e.target as HTMLElement).closest("input,textarea")) {
        e.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);
  const res = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return { cols: COLLECTIONS.filter((c) => c.badge === "hot"), items: [] as ReturnType<typeof allItems> };
    return {
      cols: COLLECTIONS.filter((c) => (c.name + c.creator + (c.estate?.location ?? "")).toLowerCase().includes(s)).slice(0, 5),
      items: allItems().filter((i) => i.name.toLowerCase().includes(s) || i.traits.some((t) => t.value.toLowerCase() === s)).slice(0, 5),
    };
  }, [q]);
  const go = (href: string) => {
    setOpen(false);
    setQ("");
    ref.current?.blur();
    onNavigate?.();
    router.push(href);
  };
  return (
    <div className="relative w-full">
      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-dim" />
      <input
        ref={ref}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            if (res.cols[0]) go(`/collection/${res.cols[0].slug}`);
            else if (res.items[0]) go(`/item/${res.items[0].slug}/${res.items[0].id}`);
          }
        }}
        placeholder="Search properties, game items, artists…"
        className="w-full h-10 rounded-full bg-card-2 border border-transparent focus:border-line-2 pl-10 pr-10 text-sm outline-none placeholder:text-dim"
      />
      <kbd className="hidden md:grid absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 place-items-center rounded border border-line-2 text-[11px] text-dim">/</kbd>
      {open && (res.cols.length > 0 || res.items.length > 0) && (
        <div className="rise absolute left-0 right-0 top-12 z-50 panel shadow-2xl p-2 max-h-[70vh] overflow-auto">
          {res.cols.length > 0 && <div className="label px-2 pt-1 pb-2">{q ? "Collections" : "Trending now"}</div>}
          {res.cols.map((c) => (
            <button key={c.slug} onMouseDown={() => go(`/collection/${c.slug}`)} className="w-full flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-card-2 text-left">
              <span className="w-9 h-9 rounded-lg overflow-hidden shrink-0">
                <CollectionLogo c={c} className="w-full h-full" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 text-sm font-medium truncate">
                  {c.name} {c.verified && <Verified className="w-3.5 h-3.5" />}
                </span>
                <span className="text-[12px] text-dim">{c.estate?.location ?? c.creator}</span>
              </span>
              <CatBadge cat={c.category} />
            </button>
          ))}
          {res.items.length > 0 && <div className="label px-2 pt-3 pb-2">Items</div>}
          {res.items.map((it) => {
            const c = getCollection(it.slug)!;
            return (
              <button key={it.key} onMouseDown={() => go(`/item/${it.slug}/${it.id}`)} className="w-full flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-card-2 text-left">
                <span className="w-9 h-9 rounded-lg overflow-hidden shrink-0">
                  <Artwork w={48} style={c.style} seed={it.seed} photo={it.photo} palette={c.palette} hint={it.traits[0]?.value} className="w-full h-full" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium truncate">{it.name}</span>
                  <span className="text-[12px] text-dim">{c.name}</span>
                </span>
                <Tez v={it.price} className="text-sm" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function Header() {
  const store = useStore();
  const path = usePathname();
  const [menu, setMenu] = useState(false);
  const [acct, setAcct] = useState(false);
  useEffect(() => {
    setMenu(false);
    setAcct(false);
  }, [path]);

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-bg/80 backdrop-blur-xl">
      <div className="mx-auto max-w-[1480px] px-4 sm:px-6 h-16 flex items-center gap-4 lg:gap-6">
        <Logo />
        <nav className="hidden xl:flex items-center gap-1 text-sm">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={`px-3 h-9 grid place-items-center rounded-full hover:bg-card-2 ${path === n.href.split("?")[0] && !n.href.includes("?") ? "text-fg" : "text-muted hover:text-fg"}`}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="hidden md:block flex-1 max-w-xl">
          <SearchBox />
        </div>
        <div className="flex-1 md:hidden" />
        <XtzPill />
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <button onClick={() => store.setCartOpen(true)} className="relative w-10 h-10 grid place-items-center rounded-full hover:bg-card-2 text-muted hover:text-fg" aria-label="Cart">
            <ShoppingBag className="w-[18px] h-[18px]" />
            {store.cart.length > 0 && <span className="absolute top-1 right-1 min-w-4 h-4 px-1 rounded-full bg-brand text-brand-ink text-[10px] font-bold grid place-items-center">{store.cart.length}</span>}
          </button>
          {store.wallet ? (
            <div className="relative">
              <button onClick={() => setAcct(!acct)} className="flex items-center gap-2 h-10 pl-1 pr-3 rounded-full border border-line-2 hover:bg-card-2">
                <Avatar addr={store.wallet.address} size={30} />
                <span className="hidden sm:flex flex-col items-start leading-tight">
                  <span className="num text-[12px]">{shortAddr(store.wallet.address)}</span>
                  <Tez v={store.wallet.balance} className="text-[11px] text-muted" />
                </span>
              </button>
              {acct && (
                <div className="rise absolute right-0 top-12 w-64 panel shadow-2xl p-2 z-50">
                  <div className="px-3 py-2">
                    <div className="text-[12px] text-dim">Connected with {store.wallet.provider}</div>
                    <div className="num text-sm mt-0.5">{shortAddr(store.wallet.address)}</div>
                    <div className={`mt-2 inline-flex items-center gap-1 text-[12px] ${store.verified ? "text-mint" : "text-muted"}`}>
                      <ShieldCheck className="w-3.5 h-3.5" /> {store.verified ? "Verified investor" : "Not verified"}
                    </div>
                  </div>
                  <div className="h-px bg-line my-1" />
                  <Link href="/profile" className="flex items-center gap-2 px-3 h-10 rounded-lg hover:bg-card-2 text-sm">
                    <User className="w-4 h-4" /> Profile
                  </Link>
                  {!store.verified && (
                    <button onClick={() => store.setKycOpen(true)} className="w-full flex items-center gap-2 px-3 h-10 rounded-lg hover:bg-card-2 text-sm">
                      <ShieldCheck className="w-4 h-4" /> Verify for real estate
                    </button>
                  )}
                  <button onClick={store.disconnect} className="w-full flex items-center gap-2 px-3 h-10 rounded-lg hover:bg-card-2 text-sm text-rose">
                    <LogOut className="w-4 h-4" /> Disconnect
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button onClick={() => store.setWalletOpen(true)} aria-label="Connect Wallet" className="btn btn-primary ml-1">
              <Wallet className="w-4 h-4" /> <span className="hidden sm:inline">Connect Wallet</span>
            </button>
          )}
          <button onClick={() => setMenu(!menu)} className="xl:hidden w-10 h-10 grid place-items-center rounded-full hover:bg-card-2" aria-label="Menu">
            {menu ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>
      {menu && (
        <div className="xl:hidden border-t border-line px-4 sm:px-6 py-4 space-y-3 bg-bg">
          <div className="md:hidden">
            <SearchBox onNavigate={() => setMenu(false)} />
          </div>
          <nav className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="panel px-4 h-12 flex items-center text-sm font-medium">
                {n.label}
              </Link>
            ))}
            <Link href="/profile" className="panel px-4 h-12 flex items-center text-sm font-medium">
              Profile
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
