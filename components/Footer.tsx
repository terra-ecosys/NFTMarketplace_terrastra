import Link from "next/link";

const COLS = [
  { h: "Marketplace", l: [["Explore", "/explore"], ["Real Estate", "/explore?cat=estate"], ["Games", "/explore?cat=games"], ["Art", "/explore?cat=art"], ["Drops", "/drops"]] },
  { h: "Create", l: [["Mint an NFT", "/create"], ["Tokenize a property", "/create?type=estate"], ["Launch game assets", "/create?type=game"], ["Creator royalties", "/create"]] },
  // The Terraloom ecosystem. Liquen Arena is named without a link.
  { h: "Terraloom ecosystem", l: [["TERRACITY", "https://terracity.vercel.app/"], ["Liquen Arena", ""], ["Tezos", "https://tezos.com/"]] },
  // The company behind the ecosystem, listed on its own: it is not part of it.
  { h: "Official Company", l: [["RedSwan", "https://redswan.us.com/"]] },
];

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto max-w-[1480px] px-4 sm:px-6 py-14 grid gap-10 sm:grid-cols-2 md:grid-cols-[1.4fr_repeat(4,1fr)]">
        <div className="max-w-sm">
          <Link href="/" aria-label="Terrastra home" className="inline-block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/terrastra-logo.png" alt="Terrastra: Real Estate × Art × Games, on-chain NFT marketplace" width={570} height={520} className="w-52 h-auto" />
          </Link>
          <p className="text-sm text-muted mt-4">
            One Tezos marketplace for property interests, playable game assets and on-chain art. Self-custodial, with fees measured in fractions of a tez and settlement in about 15 seconds.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-line px-3 h-8 text-[12px] text-muted">
            <span className="w-1.5 h-1.5 rounded-full bg-mint live-dot" /> Part of the Terraloom ecosystem
          </div>
        </div>
        {COLS.map((c) => (
          <div key={c.h}>
            <div className="label mb-4">{c.h}</div>
            <ul className="space-y-2.5 text-sm">
              {c.l.map(([t, h]) => (
                <li key={t}>
                  {!h ? (
                    <span className="text-muted">{t}</span>
                  ) : h.startsWith("http") ? (
                    <a href={h} target="_blank" rel="noreferrer" className="text-muted hover:text-fg">{t} ↗</a>
                  ) : (
                    <Link href={h} className="text-muted hover:text-fg">{t}</Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto max-w-[1480px] px-4 sm:px-6 py-5 flex flex-col sm:flex-row gap-2 justify-between text-[12px] text-dim">
          <span>© 2026 Terrastra. Property interests are offered to verified investors only, where permitted.</span>
          <span>Built on Tezos · FA2 · TZIP-21</span>
        </div>
      </div>
    </footer>
  );
}
