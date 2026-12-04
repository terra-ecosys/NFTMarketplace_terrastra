import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Great_Vibes, Instrument_Serif, Sora } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Spotlight from "@/components/Spotlight";
import { CartDrawer, CheckoutModal, KycModal, Toasts } from "@/components/Overlays";
import WalletGate from "@/components/WalletGate";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });
const display = Sora({ subsets: ["latin"], variable: "--font-sora", weight: ["400", "500", "600", "700", "800"] });
const serif = Instrument_Serif({ subsets: ["latin"], variable: "--font-instrument", weight: "400", style: ["italic", "normal"] });
const script = Great_Vibes({ subsets: ["latin"], variable: "--font-script-face", weight: "400" });

export const metadata: Metadata = {
  title: "Terrastra-Tezos Token NFT Marketplace",
  description:
    "Terrastra is the Tezos marketplace for tokenized real estate, playable game assets and on-chain art. It is part of the Terraloom ecosystem, with TERRACITY and Liquen Arena.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#04060b" },
    { media: "(prefers-color-scheme: light)", color: "#f3f6fb" },
  ],
};

const themeScript = `try{var t=localStorage.getItem('terrastra.theme');if(t)document.documentElement.dataset.theme=t;}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geist.variable} ${mono.variable} ${display.variable} ${serif.variable} ${script.variable}`}>
      <head>
        <Script id="theme-init" strategy="beforeInteractive">
          {themeScript}
        </Script>
      </head>
      <body className="min-h-dvh flex flex-col">
        <StoreProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <CartDrawer />
          <CheckoutModal />
          <KycModal />
          <WalletGate />
          <Toasts />
          <Spotlight />
        </StoreProvider>
      </body>
    </html>
  );
}
