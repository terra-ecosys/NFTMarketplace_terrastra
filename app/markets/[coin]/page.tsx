import { notFound } from "next/navigation";
import MarketsView from "@/components/MarketsView";
import { COINS, coinById } from "@/lib/coins";

export const dynamicParams = false;

export function generateStaticParams() {
  return COINS.map((c) => ({ coin: c.id }));
}

export default async function CoinMarketPage({ params }: { params: Promise<{ coin: string }> }) {
  const { coin } = await params;
  if (!coinById(coin)) notFound();
  return <MarketsView coinId={coin} />;
}
