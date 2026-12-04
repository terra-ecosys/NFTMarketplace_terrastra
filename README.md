# Terrastra

**The Tezos NFT marketplace of the Terraloom ecosystem: real estate, games and art in one place.**

![Terrastra home page, first view](docs/fv.png)

## Run

Requires **Node.js 24**.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

---

## What Terrastra is

Terrastra is a marketplace on Tezos for three kinds of on-chain assets:

| Asset | What people trade |
|---|---|
| **Real estate** | Tokenized interests in properties issued through TERRACITY, with valuation, target yield and rent shown on every lot. Only verified investors can buy or hold them. |
| **Games** | Avatars, items, cosmetics and season passes for Liquen Arena. The wallet a player trades with is their in-game inventory. |
| **Art** | Generative editions, 3D sculpture, photography and 1/1 works, with creator royalties paid on every sale. |

The front end is nearly complete. It covers browsing and search, collections and item pages, the cart and checkout, offers, drops, minting and property tokenization forms, the profile and portfolio pages, and live token prices with charts.

Two pieces remain before launch: **connecting real wallets** and **building the backend**. Until then, collections, listings and purchases use mock data held in the browser, and nothing is sent to the Tezos network. Token prices are already live.

## Terrastra and the Terraloom ecosystem

**Terraloom** is the new digital ecosystem. The name joins *terra* (land, the real world) and *loom* (the frame that weaves threads into one fabric). It weaves property, play and art together so that value made in one place can be used in another.

| Part | Role in Terraloom |
|---|---|
| **TERRACITY** | Real-estate platform. Each property sits in its own legal entity (SPV), and its units are issued as tokens on Tezos. |
| **Liquen Arena** | Gaming platform, with backgammon and chess live today. Game items are tokens the player owns. |
| **Terrastra** | The shared marketplace. Property units, game items and art are listed, priced, bought and resold here. |
| **Tezos** | The common base. Prices, fees, royalties and settlement are in tez (ꜩ). |

**Terrastra's role** is the trading layer that holds the ecosystem together:

- **One identity.** The same Tezos address works in TERRACITY, Liquen Arena and Terrastra. There is no separate account per platform.
- **One market.** Each platform issues its own assets, and all of them trade in one place with one set of prices and one activity history.
- **Value that moves between worlds.** A property holder earns rent, a player uses an item in a match, an artist earns royalties on resale, and all of them meet in the same market.

```mermaid
flowchart LR
  TC["TERRACITY<br/>property tokens"] --> TS
  LA["Liquen Arena<br/>game items"] <--> TS
  AR["Artists and creators<br/>art editions"] --> TS
  TS["Terrastra<br/>marketplace"] --- W(("One Tezos<br/>wallet"))
```

**RedSwan** is the company behind Terraloom. Its website, [redswan.us.com](https://redswan.us.com/), is the official company site and is not part of the ecosystem, so the site footer lists it separately under *Official Company*.

---

## Turning Terrastra into a product

To launch, Terrastra needs the areas below. Together they decide whether Terraloom can exist as one connected ecosystem, and whether it can last.

### 1. Wallet connection and identity
- Connect self-custodial wallets (Temple, Kukai, Umami and other Beacon wallets) through Beacon (TZIP-10) and Taquito. Keys never leave the user's wallet.
- Sign-in by wallet signature, so the same address is recognised across TERRACITY, Liquen Arena and Terrastra.
- Profiles, favourites and watchlists tied to the address instead of the browser.

### 2. Smart contracts
- **Marketplace contract:** listings, offers, cart and sweep purchases. Royalties (TZIP-21) and the marketplace fee are paid in the same transaction as each sale.
- **FA2 tokens:** art editions, game items that Liquen Arena can read, and property units.
- **Property tokens with a transfer allowlist,** so units can only move between verified holders.
- **Drop contract:** timed mints with per-wallet limits.
- Independent security audit, a multisig for admin keys and a clear upgrade policy before mainnet.

### 3. Backend and data
- An indexer (TzKT or DipDup) that turns on-chain events into collections, items, prices, offers and activity.
- An API that replaces today's mock data: search, filters, floor prices, volume, sparklines and portfolios.
- Token metadata and media on IPFS with reliable pinning, plus an image CDN for fast pages.
- Notifications for outbid offers, completed sales, upcoming drops and rent payments.

### 4. Real-estate compliance
- A regulated KYC and accreditation provider. Personal data stays off-chain; only an allowlist flag is written on-chain.
- Legal review of selling and reselling property interests: securities rules, broker-dealer requirements, permitted jurisdictions and lock-up periods.
- A document vault for each property (SPV papers, appraisals, reports) and an automated rent distribution to token holders.

### 5. Links between the ecosystem platforms
- A shared token and metadata standard, so an asset minted on any platform shows correctly everywhere.
- TERRACITY issues property units directly into Terrastra listings.
- Liquen Arena reads game items from the player's wallet, and items bought on Terrastra appear in the game without extra steps.
- Shared events across the platforms, such as property-themed tournaments and artist-made game skins, that give holders a reason to move between worlds.

### 6. Economy: how Terraloom thrives
- **Revenue:** a marketplace fee on each sale (1.5% proposed), fees on primary mints and drops, and issuance fees for tokenized properties.
- **Reasons to hold:** rent income for property holders, real in-game use for game items, and lasting royalties for artists.
- **Liquidity:** collection and trait offers, sweep buying, and a settlement option in a USD stablecoin next to tez for property.
- **Creators:** simple tools to launch collections and drops, fair royalties, and featured placement for new work.
- Game items stay cosmetic unless legal review approves anything more, so the economy does not drift into gambling.

### 7. Trust and safety
- Verified collections and issuers, and reporting for stolen artwork or copyright claims.
- Detection of wash trading, fake collections and phishing links.
- Terms of service, a privacy policy, risk notices for property interests, and user support.

### 8. Operations
- Hosting, monitoring, error tracking and automated tests for every release.
- A bug bounty and an incident plan for contract or key problems.
- Analytics on how people move between TERRACITY, Liquen Arena and Terrastra, to guide what to build next.

### Decisions still open
- **Fees:** confirm the 1.5% marketplace fee and the default royalty for property tokens.
- **Settlement currency for property:** tez only, or a USD stablecoin as well.
- **Game items:** how far their use in play can go beyond cosmetics.
