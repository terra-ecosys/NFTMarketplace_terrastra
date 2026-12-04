"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { fakeAddr, getCollection, getItem, hashStr, type Item } from "./data";

export type WalletProvider = string; // wallet display name, e.g. "MetaMask"

export interface Wallet {
  address: string;
  provider: WalletProvider;
  balance: number; // tez
}

export interface Toast {
  id: number;
  title: string;
  body?: string;
  tone?: "ok" | "info" | "warn";
}

export interface MyOffer {
  key: string;
  amount: number;
  expires: string;
  agoMin: number;
}

interface Persisted {
  wallet: Wallet | null;
  verified: boolean;
  cart: string[];
  owned: string[];
  listings: Record<string, number>;
  watch: string[];
  liked: string[];
  offers: MyOffer[];
  minted: { name: string; seed: number; kind: string }[];
}

const EMPTY: Persisted = { wallet: null, verified: false, cart: [], owned: [], listings: {}, watch: [], liked: [], offers: [], minted: [] };
const LS_KEY = "terrastra.v1";

interface Ctx extends Persisted {
  hydrated: boolean;
  toasts: Toast[];
  walletOpen: boolean;
  cartOpen: boolean;
  kycOpen: boolean;
  checkout: string[] | null;
  setWalletOpen(v: boolean): void;
  setCartOpen(v: boolean): void;
  setKycOpen(v: boolean): void;
  connect(p: WalletProvider, address?: string): void;
  disconnect(): void;
  setVerified(v: boolean): void;
  toggleCart(key: string): void;
  removeFromCart(key: string): void;
  clearCart(): void;
  startCheckout(keys: string[]): void;
  closeCheckout(): void;
  completePurchase(keys: string[], total: number): void;
  list(key: string, price: number): void;
  unlist(key: string): void;
  toggleWatch(slug: string): void;
  toggleLike(key: string): void;
  placeOffer(o: Omit<MyOffer, "agoMin">): void;
  addMinted(m: { name: string; seed: number; kind: string }): void;
  toast(t: Omit<Toast, "id">): void;
  dismiss(id: number): void;
  /** effective view of an item after local actions (purchases, listings) */
  view(item: Item): Item;
  /** run fn now if wallet connected, otherwise open the wallet modal */
  requireWallet(fn?: () => void): boolean;
}

const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [s, setS] = useState<Persisted>(EMPTY);
  const [hydrated, setHydrated] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [walletOpen, setWalletOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [kycOpen, setKycOpen] = useState(false);
  const [checkout, setCheckout] = useState<string[] | null>(null);
  const pending = useRef<(() => void) | null>(null);
  const tid = useRef(1);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) setS({ ...EMPTY, ...JSON.parse(raw) });
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(s));
    } catch {}
  }, [s, hydrated]);

  const toast = useCallback((t: Omit<Toast, "id">) => {
    const id = tid.current++;
    setToasts((x) => [...x, { id, ...t }]);
    setTimeout(() => setToasts((x) => x.filter((y) => y.id !== id)), 4800);
  }, []);
  const dismiss = useCallback((id: number) => setToasts((x) => x.filter((y) => y.id !== id)), []);

  const requireWallet = useCallback(
    (fn?: () => void) => {
      if (s.wallet) {
        fn?.();
        return true;
      }
      pending.current = fn ?? null;
      setWalletOpen(true);
      return false;
    },
    [s.wallet]
  );

  const connect = useCallback(
    (provider: WalletProvider, addr?: string) => {
      const address = addr ?? fakeAddr(hashStr(provider + Date.now()));
      setS((x) => ({ ...x, wallet: { address, provider, balance: 18_420.5 } }));
      setWalletOpen(false);
      toast({ title: `Connected with ${provider}`, tone: "ok" });
      const fn = pending.current;
      pending.current = null;
      if (fn) setTimeout(fn, 50);
    },
    [toast]
  );

  const value = useMemo<Ctx>(
    () => ({
      ...s,
      hydrated,
      toasts,
      walletOpen,
      cartOpen,
      kycOpen,
      checkout,
      setWalletOpen,
      setCartOpen,
      setKycOpen,
      connect,
      disconnect: () => {
        setS((x) => ({ ...x, wallet: null, verified: false }));
        toast({ title: "Wallet disconnected", tone: "info" });
      },
      setVerified: (v) => setS((x) => ({ ...x, verified: v })),
      toggleCart: (key) =>
        setS((x) => {
          const has = x.cart.includes(key);
          return { ...x, cart: has ? x.cart.filter((k) => k !== key) : [...x.cart, key] };
        }),
      removeFromCart: (key) => setS((x) => ({ ...x, cart: x.cart.filter((k) => k !== key) })),
      clearCart: () => setS((x) => ({ ...x, cart: [] })),
      startCheckout: (keys) => {
        setCartOpen(false);
        setCheckout(keys);
      },
      closeCheckout: () => setCheckout(null),
      completePurchase: (keys, total) =>
        setS((x) => {
          const listings = { ...x.listings };
          keys.forEach((k) => delete listings[k]);
          return {
            ...x,
            owned: [...new Set([...x.owned, ...keys])],
            cart: x.cart.filter((k) => !keys.includes(k)),
            listings,
            wallet: x.wallet ? { ...x.wallet, balance: +(x.wallet.balance - total).toFixed(2) } : x.wallet,
          };
        }),
      list: (key, price) => setS((x) => ({ ...x, listings: { ...x.listings, [key]: price } })),
      unlist: (key) =>
        setS((x) => {
          const listings = { ...x.listings };
          delete listings[key];
          return { ...x, listings };
        }),
      toggleWatch: (slug) =>
        setS((x) => ({ ...x, watch: x.watch.includes(slug) ? x.watch.filter((w) => w !== slug) : [...x.watch, slug] })),
      toggleLike: (key) =>
        setS((x) => ({ ...x, liked: x.liked.includes(key) ? x.liked.filter((w) => w !== key) : [...x.liked, key] })),
      placeOffer: (o) => setS((x) => ({ ...x, offers: [{ ...o, agoMin: 0 }, ...x.offers] })),
      addMinted: (m) => setS((x) => ({ ...x, minted: [m, ...x.minted] })),
      toast,
      dismiss,
      requireWallet,
      view: (item) => {
        const mine = s.owned.includes(item.key);
        if (!mine) return item;
        return { ...item, owner: s.wallet?.address ?? item.owner, price: s.listings[item.key] ?? null };
      },
    }),
    [s, hydrated, toasts, walletOpen, cartOpen, kycOpen, checkout, connect, toast, dismiss, requireWallet]
  );

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useStore outside provider");
  return c;
}

export function resolveKey(key: string) {
  const [slug, id] = key.split(":");
  const c = getCollection(slug);
  const it = getItem(slug, Number(id));
  return c && it ? { c, it } : null;
}

export function isMine(store: Ctx, item: Item) {
  return store.owned.includes(item.key);
}
