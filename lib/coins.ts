// Token list and formatting. No "use client", so server routes
// (generateStaticParams) can import it too.

export interface CoinMeta {
  id: string;
  symbol: string;
  name: string;
  product: string; // Coinbase Exchange product id
  color: string;
  glyph: string;
  sample: number; // shown only when live data is unavailable
}

export const COINS: CoinMeta[] = [
  { id: "tezos", symbol: "XTZ", name: "Tezos", product: "XTZ-USD", color: "#2c7df7", glyph: "ꜩ", sample: 0.2258 },
  { id: "bitcoin", symbol: "BTC", name: "Bitcoin", product: "BTC-USD", color: "#f7931a", glyph: "₿", sample: 60000 },
  { id: "ethereum", symbol: "ETH", name: "Ethereum", product: "ETH-USD", color: "#7b8cf0", glyph: "Ξ", sample: 1680 },
  { id: "solana", symbol: "SOL", name: "Solana", product: "SOL-USD", color: "#a46bff", glyph: "◎", sample: 72.4 },
  { id: "bnb", symbol: "BNB", name: "BNB", product: "BNB-USD", color: "#f3ba2f", glyph: "◆", sample: 564 },
  { id: "xrp", symbol: "XRP", name: "XRP", product: "XRP-USD", color: "#9aa6ba", glyph: "✕", sample: 0.941 },
  { id: "cardano", symbol: "ADA", name: "Cardano", product: "ADA-USD", color: "#4b7bec", glyph: "₳", sample: 0.1488 },
  { id: "tether", symbol: "USDT", name: "Tether", product: "USDT-USD", color: "#26a17b", glyph: "₮", sample: 0.9988 },
];

export const coinById = (id: string) => COINS.find((c) => c.id === id);

export function fmtPrice(v: number) {
  if (v >= 1000) return "$" + v.toLocaleString("en-US", { maximumFractionDigits: 0 });
  if (v >= 1) return "$" + v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return "$" + v.toLocaleString("en-US", { minimumFractionDigits: 4, maximumFractionDigits: 4 });
}

export function fmtCompactUsd(v: number) {
  return "$" + v.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 1 });
}
