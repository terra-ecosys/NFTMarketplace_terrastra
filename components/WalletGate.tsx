"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useStore } from "@/lib/store";
import { WALLETS, connectWallet, type WalletInfo, type WalletId } from "@/lib/wallets";

/*
 * Connect Wallet modal: a wide rectangle with the Terrastra logo in the top
 * left and one icon button per wallet. Choosing a wallet calls
 * connectWallet() in lib/wallets.ts, which is where the real connection goes.
 */
export default function WalletGate() {
  const s = useStore();
  const open = s.walletOpen;
  const [busy, setBusy] = useState<WalletId | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const attempt = useRef(0);

  const close = () => {
    attempt.current++; // ignore a connection that finishes after closing
    setBusy(null);
    s.setWalletOpen(false);
  };
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    panel.current?.querySelector<HTMLElement>(".wg-tile")?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key !== "Tab" || !panel.current) return;
      // keep keyboard focus inside the modal
      const f = [...panel.current.querySelectorAll<HTMLElement>("button:not([disabled])")];
      if (!f.length) return;
      const i = f.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) {
        e.preventDefault();
        f[f.length - 1].focus();
      } else if (!e.shiftKey && i === f.length - 1) {
        e.preventDefault();
        f[0].focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      before?.focus?.({ preventScroll: true });
    };
  }, [open]);

  const pick = async (w: WalletInfo) => {
    if (busy) return;
    const n = ++attempt.current;
    setBusy(w.id);
    try {
      const { address } = await connectWallet(w.id);
      if (n !== attempt.current) return;
      s.connect(w.name, address);
    } catch {
      // cancelled or rejected in the wallet: let the user choose again
    } finally {
      if (n === attempt.current) setBusy(null);
    }
  };

  if (!open) return null;
  const busyName = busy ? WALLETS.find((w) => w.id === busy)?.name : null;

  return (
    <div className="wg fixed inset-0 z-[80] grid place-items-center p-4">
      <div aria-hidden className="wg-veil absolute inset-0" onClick={close} />
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby="wg-title" aria-busy={!!busy} className="wg-panel relative w-full max-w-[780px]">
        <span aria-hidden className="wg-corner wg-tl" />
        <span aria-hidden className="wg-corner wg-tr" />
        <span aria-hidden className="wg-corner wg-bl" />
        <span aria-hidden className="wg-corner wg-br" />
        <div className="wg-body relative overflow-hidden">
          <div aria-hidden className="wg-grid absolute inset-0 pointer-events-none" />
          <div aria-hidden className="wg-sweep absolute inset-0 pointer-events-none" />

          <div className="relative flex items-center justify-between gap-4 h-16 px-5 sm:px-7 border-b border-line">
            <div className="flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/terrastra-mark.png" alt="" width={144} height={160} className="h-9 w-auto drop-shadow-[0_0_14px_rgba(47,134,255,0.45)]" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/terrastra-wordmark.png" alt="Terrastra" width={577} height={64} className="h-[15px] w-auto" />
            </div>
            <h2 id="wg-title" className="sr-only">Connect a wallet</h2>
            <button onClick={close} aria-label="Close" className="wg-close grid place-items-center w-9 h-9 border border-line-2 text-muted hover:text-fg">
              <X className="w-[18px] h-[18px]" />
            </button>
          </div>

          <ul className="wg-list relative flex flex-wrap justify-center gap-3 p-5 sm:p-7">
            {WALLETS.map((w, i) => (
              <li key={w.id} className="basis-[calc(33.333%-0.5rem)] sm:basis-0 sm:flex-1 min-w-0">
                <button
                  className="wg-tile group relative w-full flex flex-col items-center justify-center gap-3 h-[128px] sm:h-[164px] border border-line"
                  style={{ ["--w" as string]: w.color, ["--i" as string]: i }}
                  data-busy={busy === w.id || undefined}
                  disabled={!!busy && busy !== w.id}
                  onClick={() => pick(w)}
                  aria-label={`Connect with ${w.name}`}
                  title={w.name}
                >
                  <span className="wg-icon relative grid place-items-center">
                    <span aria-hidden className="wg-ring absolute" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={w.icon}
                      alt=""
                      width={56}
                      height={56}
                      className={`relative w-11 h-11 sm:w-14 sm:h-14 rounded-[14px] ${w.plate ? "p-1.5" : ""}`}
                      style={w.plate ? { background: w.plate } : undefined}
                    />
                  </span>
                  <span className="wg-name text-[10.5px] sm:text-[12px] leading-tight text-center font-semibold tracking-[0.04em] sm:tracking-[0.08em] uppercase text-muted max-w-full px-1.5">{w.name}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="sr-only" aria-live="polite">{busyName ? `Connecting to ${busyName}` : ""}</p>
        </div>
      </div>
    </div>
  );
}
