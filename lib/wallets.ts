// Wallets offered in the Connect Wallet modal, and the one function the
// modal calls to connect. The UI never talks to a wallet directly.

import { fakeAddr, hashStr } from "./data";

export type WalletId = "metamask" | "phantom" | "trust" | "temple" | "kukai";

export interface WalletInfo {
  id: WalletId;
  name: string;
  icon: string; // official icon, served from public/wallets
  color: string; // brand colour, used for the hover glow
  plate?: string; // background for icons that come without their own tile
}

export const WALLETS: WalletInfo[] = [
  { id: "metamask", name: "MetaMask", icon: "/wallets/metamask.svg", color: "#f6851b" },
  { id: "phantom", name: "Phantom", icon: "/wallets/phantom.svg", color: "#ab9ff2" },
  { id: "trust", name: "Trust Wallet", icon: "/wallets/trust.svg", color: "#0500ff" },
  { id: "temple", name: "Temple", icon: "/wallets/temple.png", color: "#ff7a2f", plate: "#ffffff" },
  { id: "kukai", name: "Kukai", icon: "/wallets/kukai.png", color: "#4b6bfb" },
];

export const walletById = (id: WalletId) => WALLETS.find((w) => w.id === id)!;

/**
 * Connect to the chosen wallet and return the address it approved.
 *
 * TODO(blockchain): replace this simulated body with the real connection:
 *   - Temple, Kukai: Beacon (TZIP-10) through Taquito's BeaconWallet.
 *   - MetaMask: the Tezos Snap, or EIP-1193 (window.ethereum) if EVM is used.
 *   - Trust Wallet: its injected provider, or WalletConnect on mobile.
 *   - Phantom: window.phantom.
 * Throw an Error to cancel; the modal returns the button to its idle state.
 */
export async function connectWallet(id: WalletId): Promise<{ address: string }> {
  await new Promise((r) => setTimeout(r, 900));
  return { address: fakeAddr(hashStr(id + Date.now())) };
}
