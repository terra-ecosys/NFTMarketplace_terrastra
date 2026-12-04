// Mock data layer. Everything is deterministic (seeded) so server and client
// render identical markup. Replace with an indexer (TzKT / custom) in production.

import { DROP_PHOTOS, NFT_PHOTOS } from "./photos";
export { DROP_PHOTOS, NFT_PHOTOS, WORLD_PHOTOS, photoUrl } from "./photos";

export type Category = "estate" | "games" | "art";

// Style of the generated fallback artwork (shown if a photo cannot load).
export type ArtStyle =
  | "tower" | "house" | "lofts" | "mixed" | "villa"       // estate
  | "dice" | "board" | "chess" | "pass" | "avatar"        // games
  | "strata" | "bauhaus" | "solar" | "flow" | "sculpt" | "photo"; // art


// Reference XTZ/USD rate for converting the mock tez prices. The home page and
// header show the live rate from Coinbase (see lib/market.ts).
export const XTZ_USD = 0.22;
// The mock estate prices were authored at 0.92 USD per tez. Scale them so the
// USD value of a property lot stays the same at the reference rate.
const ESTATE_RATE_ADJ = 0.92 / XTZ_USD;
export const MARKET_FEE = 0.015; // 1.5% marketplace fee (to be confirmed)

export const CATEGORY_META: Record<Category, { label: string; short: string; blurb: string; color: string }> = {
  estate: {
    label: "Real Estate",
    short: "Estate",
    blurb: "Fractional property interests issued as FA2 tokens. Each property sits in its own SPV, and rent is paid on-chain.",
    color: "var(--sand)",
  },
  games: {
    label: "Games",
    short: "Games",
    blurb: "Avatars, dice, boards, chess sets and season passes you can use in Liquen Arena matches.",
    color: "var(--violet)",
  },
  art: {
    label: "Art",
    short: "Art",
    blurb: "Generative editions, 3D sculpture, photography and 1/1s, with TZIP-21 provenance and royalties on every resale.",
    color: "var(--brand)",
  },
};

export interface EstateInfo {
  location: string;
  type: string;
  valuationUsd: number;
  targetYield: number;
  minInvestUsd: number;
  unitPriceUsd: number;
  totalUnits: number;
  fundedPct: number;
  spv: string;
  distributions: string;
  occupancy: number;
}

export interface GameInfo {
  game: string;
  utility: string;
}

export interface Collection {
  slug: string;
  name: string;
  category: Category;
  style: ArtStyle;
  palette: string[];
  /** Banner photo id (see lib/photos.ts). */
  cover: string;
  creator: string;
  creatorAddr: string;
  verified: boolean;
  description: string;
  contract: string;
  supply: number;
  owners: number;
  floor: number;      // tez
  floorChange: number; // % 1d
  topOffer: number;   // tez
  vol1d: number;      // tez
  volTotal: number;   // tez
  sales1d: number;
  listedPct: number;
  royalty: number;    // %
  spark: number[];
  badge?: "new" | "hot";
  estate?: EstateInfo;
  game?: GameInfo;
  traitSpec: Record<string, string[]>;
  itemNoun: string;
}

export interface Trait {
  type: string;
  value: string;
  rarity: number; // % of supply
}

export interface Item {
  key: string; // slug:id
  id: number;
  slug: string;
  name: string;
  seed: number;
  /** Photo id, unique across the site. */
  photo: string;
  traits: Trait[];
  price: number | null;
  lastSale: number | null;
  topOffer: number | null;
  owner: string;
  rank: number;
  likes: number;
  endsInH: number;
  units?: number;
}

export type ActivityKind = "sale" | "list" | "offer" | "transfer" | "mint";

export interface Activity {
  kind: ActivityKind;
  slug: string;
  itemId: number;
  price: number | null;
  from: string;
  to: string;
  agoMin: number;
}

/* ------------------------------------------------------------ PRNG ---- */

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashStr(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
export function fakeAddr(seed: number, prefix = "tz1") {
  const r = mulberry32(seed);
  let s = prefix;
  for (let i = 0; i < 33; i++) s += B58[Math.floor(r() * B58.length)];
  return s;
}
export function fakeOpHash(seed: number) {
  const r = mulberry32(seed);
  let s = "oo";
  for (let i = 0; i < 49; i++) s += B58[Math.floor(r() * B58.length)];
  return s;
}

function series(seed: number, n: number, base: number, vol: number, drift = 0) {
  const r = mulberry32(seed);
  const out: number[] = [];
  let v = base;
  for (let i = 0; i < n; i++) {
    v = Math.max(base * 0.25, v * (1 + (r() - 0.5) * vol + drift));
    out.push(+v.toFixed(2));
  }
  return out;
}


/* ------------------------------------------------------- Collections -- */

type Seed = Omit<Collection, "spark" | "contract" | "creatorAddr" | "cover"> & { sparkDrift?: number };

const SEEDS: Seed[] = [
  // ------------------------------------------------------------ Estate
  {
    slug: "cascade-house",
    name: "Cascade House",
    category: "estate",
    style: "house",
    palette: ["#F4C98B", "#E07A4F", "#2C3A4A", "#9CC5C9", "#F7EFE3"],
    creator: "TERRACITY",
    verified: true,
    description:
      "A portfolio of twelve desert-modern homes in Scottsdale, Arizona, held in a dedicated Delaware SPV. Each lot is a bundle of FA2 membership-interest units in one home. Transfers go through an on-chain permission set, so only verified investors can hold them.",
    supply: 420,
    owners: 311,
    floor: 1090,
    floorChange: 1.8,
    topOffer: 1050,
    vol1d: 48200,
    volTotal: 1_240_000,
    sales1d: 31,
    listedPct: 6.4,
    royalty: 0.5,
    badge: "hot",
    itemNoun: "Lot",
    estate: {
      location: "Scottsdale, Arizona",
      type: "Single-family portfolio",
      valuationUsd: 18_400_000,
      targetYield: 6.1,
      minInvestUsd: 500,
      unitPriceUsd: 10,
      totalUnits: 1_840_000,
      fundedPct: 82,
      spv: "Cascade House SPV LLC (DE)",
      distributions: "Monthly, in tez or USDtz",
      occupancy: 100,
    },
    traitSpec: {
      "Lot size": ["50 units", "100 units", "250 units", "500 units"],
      Tranche: ["Public", "Series A", "Founders"],
      "Lock-up": ["None", "90 days", "12 months"],
    },
  },
  {
    slug: "mercer-block",
    name: "The Mercer Block",
    category: "estate",
    style: "mixed",
    palette: ["#E9B872", "#B4532A", "#1F2A36", "#7FA7A0", "#F2E6D3"],
    creator: "TERRACITY",
    verified: true,
    description:
      "Mid-rise apartment buildings in Austin, Texas, with ground-floor retail. Net rental income is paid out by contract call to every unit holder.",
    supply: 600,
    owners: 402,
    floor: 1095,
    floorChange: 3.6,
    topOffer: 1068,
    vol1d: 71400,
    volTotal: 3_910_000,
    sales1d: 44,
    listedPct: 8.1,
    royalty: 0.5,
    itemNoun: "Lot",
    estate: {
      location: "Austin, Texas",
      type: "Mixed-use residential",
      valuationUsd: 28_600_000,
      targetYield: 7.4,
      minInvestUsd: 1000,
      unitPriceUsd: 10,
      totalUnits: 2_860_000,
      fundedPct: 64,
      spv: "Mercer Block SPV LLC (DE)",
      distributions: "Monthly, in tez or USDtz",
      occupancy: 94,
    },
    traitSpec: {
      "Lot size": ["100 units", "250 units", "500 units", "1000 units"],
      Tranche: ["Public", "Series A", "Anchor"],
      "Lock-up": ["None", "90 days", "12 months"],
    },
  },
  {
    slug: "harborline-lofts",
    name: "Harborline Lofts",
    category: "estate",
    style: "lofts",
    palette: ["#C9D6DF", "#A2503A", "#22313F", "#5E8C9A", "#EEF2F4"],
    creator: "TERRACITY",
    verified: true,
    description:
      "Converted warehouse lofts on the Seattle waterfront. A 48-unit multifamily asset with long-term leases and a waitlist. Each lot is tied to one loft.",
    supply: 480,
    owners: 355,
    floor: 1088,
    floorChange: -0.7,
    topOffer: 1040,
    vol1d: 22900,
    volTotal: 2_050_000,
    sales1d: 17,
    listedPct: 5.2,
    royalty: 0.5,
    itemNoun: "Lot",
    estate: {
      location: "Seattle, Washington",
      type: "Multifamily",
      valuationUsd: 16_750_000,
      targetYield: 5.8,
      minInvestUsd: 500,
      unitPriceUsd: 10,
      totalUnits: 1_675_000,
      fundedPct: 91,
      spv: "Harborline Lofts SPV LLC (DE)",
      distributions: "Monthly, in tez or USDtz",
      occupancy: 97,
    },
    traitSpec: {
      "Lot size": ["50 units", "100 units", "250 units", "500 units"],
      Tranche: ["Public", "Series A"],
      "Lock-up": ["None", "90 days", "12 months"],
    },
  },
  {
    slug: "olive-court",
    name: "Olive Court Towers",
    category: "estate",
    style: "tower",
    palette: ["#F3D9A4", "#6E8B5B", "#203040", "#E8A87C", "#FAF4E8"],
    creator: "TERRACITY",
    verified: true,
    description:
      "High-rise rental towers in Miami-Dade, led by the Olive Court tower in Coral Gables. Newly listed and open for subscription. Early lots carry a founders tranche.",
    supply: 360,
    owners: 120,
    floor: 1092,
    floorChange: 0.4,
    topOffer: 1020,
    vol1d: 9800,
    volTotal: 210_000,
    sales1d: 8,
    listedPct: 11.3,
    royalty: 0.5,
    badge: "new",
    itemNoun: "Lot",
    estate: {
      location: "Coral Gables, Florida",
      type: "Residential towers",
      valuationUsd: 59_000_000,
      targetYield: 6.6,
      minInvestUsd: 500,
      unitPriceUsd: 10,
      totalUnits: 5_900_000,
      fundedPct: 37,
      spv: "Olive Court SPV LLC (DE)",
      distributions: "Monthly, in tez or USDtz",
      occupancy: 96,
    },
    traitSpec: {
      "Lot size": ["50 units", "100 units", "250 units"],
      Tranche: ["Founders", "Public"],
      "Lock-up": ["None", "90 days"],
    },
  },
  {
    slug: "azure-cove",
    name: "Azure Cove Villas",
    category: "estate",
    style: "villa",
    palette: ["#0B3D5C", "#2FB8D6", "#F4EBDD", "#1D6F8C", "#FFFFFF"],
    creator: "TERRACITY",
    verified: true,
    description:
      "Oceanfront holiday villas with infinity pools in Los Cabos, Baja California Sur, run as a managed rental pool. Each lot is a share of one villa and its booking income.",
    supply: 300,
    owners: 164,
    floor: 1120,
    floorChange: 4.9,
    topOffer: 1086,
    vol1d: 26400,
    volTotal: 318_000,
    sales1d: 19,
    listedPct: 9.4,
    royalty: 0.5,
    badge: "new",
    itemNoun: "Lot",
    estate: {
      location: "Los Cabos, Mexico",
      type: "Hospitality villas",
      valuationUsd: 22_800_000,
      targetYield: 8.2,
      minInvestUsd: 1000,
      unitPriceUsd: 10,
      totalUnits: 2_280_000,
      fundedPct: 48,
      spv: "Azure Cove Villas SPV LLC (DE)",
      distributions: "Quarterly, in tez or USDtz",
      occupancy: 78,
    },
    traitSpec: {
      "Lot size": ["100 units", "250 units", "500 units"],
      Tranche: ["Public", "Founders"],
      "Lock-up": ["None", "90 days", "12 months"],
    },
  },
  // ------------------------------------------------------------- Games
  {
    slug: "liquen-dice-forge",
    name: "Liquen Dice Forge",
    category: "games",
    style: "dice",
    palette: ["#16131F", "#9C8CFF", "#FF6B3D", "#3FD9A0", "#F3F0EA"],
    creator: "Liquen Arena",
    verified: true,
    description:
      "Hand-forged dice skins for Liquen Arena backgammon. Rolls are still server-checked and fair. The skin only changes how they look in every match you play.",
    supply: 5000,
    owners: 2210,
    floor: 18.5,
    floorChange: 12.4,
    topOffer: 17.2,
    vol1d: 6120,
    volTotal: 188_400,
    sales1d: 284,
    listedPct: 9.6,
    royalty: 5,
    badge: "hot",
    itemNoun: "Dice",
    game: { game: "Backgammon", utility: "Equip as your dice skin in ranked and casual matches." },
    traitSpec: {
      Material: ["Obsidian", "Jade", "Ember", "Frost", "Gold"],
      Pips: ["Classic", "Rune", "Star"],
      Finish: ["Matte", "Glossy", "Holo"],
    },
  },
  {
    slug: "arena-boards",
    name: "Arena Boards",
    category: "games",
    style: "board",
    palette: ["#2A1B12", "#C08A55", "#E8D6B5", "#7A2E2E", "#1E3B34"],
    creator: "Liquen Arena",
    verified: true,
    description:
      "Tournament-grade board skins, from inlaid backgammon tables to classic checkerboards. Holders get a priority seat in weekly Arena tournaments.",
    supply: 1200,
    owners: 790,
    floor: 64,
    floorChange: -2.1,
    topOffer: 60,
    vol1d: 3480,
    volTotal: 96_200,
    sales1d: 52,
    listedPct: 7.0,
    royalty: 5,
    itemNoun: "Board",
    game: { game: "Backgammon", utility: "Board skin plus priority seating in weekly tournaments." },
    traitSpec: {
      Wood: ["Walnut", "Ash", "Ebony", "Olive"],
      Felt: ["Forest", "Oxblood", "Midnight", "Sand"],
      Points: ["Classic", "Inlay", "Neon"],
    },
  },
  {
    slug: "grandmaster-sets",
    name: "Grandmaster Sets",
    category: "games",
    style: "chess",
    palette: ["#0F1115", "#E8BC7A", "#F3F0EA", "#9C8CFF", "#3FD9A0"],
    creator: "Liquen Arena",
    verified: true,
    description:
      "Collectible chess piece sets for Liquen Arena bullet, blitz and rapid. Each piece type is minted separately. Complete a set to unlock an animated board.",
    supply: 3000,
    owners: 1640,
    floor: 32,
    floorChange: 5.2,
    topOffer: 30,
    vol1d: 4210,
    volTotal: 120_900,
    sales1d: 131,
    listedPct: 8.8,
    royalty: 5,
    itemNoun: "Piece",
    game: { game: "Chess", utility: "Piece skin in rated games. Complete a set to unlock an animated board." },
    traitSpec: {
      Piece: ["Pawn", "Knight", "Bishop", "Rook", "Queen", "King"],
      Style: ["Staunton", "Brutalist", "Glass", "Neon"],
      Side: ["Ivory", "Onyx"],
    },
  },
  {
    slug: "arena-season-01",
    name: "Arena Season 01 Pass",
    category: "games",
    style: "pass",
    palette: ["#9C8CFF", "#FF6B3D", "#3FD9A0", "#E8BC7A", "#0F1115"],
    creator: "Liquen Arena",
    verified: true,
    description:
      "Season pass for Liquen Arena Season 01. It includes quests, an XP boost and prize events where they are permitted. Token play is 18+ and depends on jurisdiction.",
    supply: 2500,
    owners: 2080,
    floor: 9.4,
    floorChange: 21.7,
    topOffer: 8.8,
    vol1d: 2890,
    volTotal: 31_000,
    sales1d: 302,
    listedPct: 4.1,
    royalty: 5,
    badge: "new",
    itemNoun: "Pass",
    game: { game: "All Arena games", utility: "Season quests, a 1.5x XP boost and entry to prize events." },
    traitSpec: {
      Tier: ["Bronze", "Silver", "Gold", "Founder"],
      Edition: ["Standard", "Signed"],
    },
  },
  {
    slug: "arena-avatars",
    name: "Arena Avatars",
    category: "games",
    style: "avatar",
    palette: ["#1B1440", "#9C8CFF", "#FF7AB6", "#4FD1FF", "#F3F0EA"],
    creator: "Liquen Arena",
    verified: true,
    description:
      "3D player characters for your Liquen Arena profile. Your avatar sits across the board from your opponent in every backgammon and chess match.",
    supply: 8888,
    owners: 4310,
    floor: 24,
    floorChange: 15.3,
    topOffer: 22.5,
    vol1d: 7480,
    volTotal: 142_600,
    sales1d: 341,
    listedPct: 6.8,
    royalty: 5,
    badge: "hot",
    itemNoun: "Avatar",
    game: { game: "All Arena games", utility: "Profile picture and in-match avatar in every Arena game." },
    traitSpec: {
      Background: ["Pastel", "Night", "Studio", "Neon"],
      Outfit: ["Hoodie", "Streetwear", "Costume", "Robot"],
      Expression: ["Smile", "Focus", "Wink"],
    },
  },
  // --------------------------------------------------------------- Art
  {
    slug: "chromatic-strata",
    name: "Chromatic Strata",
    category: "art",
    style: "strata",
    palette: ["#0E1B2C", "#FF6B3D", "#F4C98B", "#3FD9A0", "#9C8CFF", "#F3F0EA"],
    creator: "Mira Okonkwo",
    verified: true,
    description:
      "Fluid-pour studies in layered colour. Each 1/1 is a single acrylic pour, captured at its peak and minted with full provenance.",
    supply: 777,
    owners: 512,
    floor: 210,
    floorChange: 8.9,
    topOffer: 196,
    vol1d: 9940,
    volTotal: 402_000,
    sales1d: 39,
    listedPct: 5.5,
    royalty: 7.5,
    badge: "hot",
    itemNoun: "Stratum",
    traitSpec: {
      Palette: ["Dusk", "Coral", "Glacier", "Moss"],
      Layers: ["Sparse", "Balanced", "Dense"],
      Grain: ["Fine", "Coarse"],
    },
  },
  {
    slug: "bauhaus-tez",
    name: "Bauhaus/Tez",
    category: "art",
    style: "bauhaus",
    palette: ["#F2E6D3", "#E0442E", "#1E4FA8", "#F2B632", "#151515"],
    creator: "Studio Ferro",
    verified: true,
    description:
      "Geometric compositions after the Bauhaus: primary colours, hard edges and modular forms. Some compositions are common and some are very rare.",
    supply: 1024,
    owners: 640,
    floor: 88,
    floorChange: -3.4,
    topOffer: 80,
    vol1d: 3020,
    volTotal: 154_600,
    sales1d: 33,
    listedPct: 7.7,
    royalty: 6,
    itemNoun: "Composition",
    traitSpec: {
      Rhythm: ["Calm", "Syncopated", "Chaotic"],
      Dominant: ["Red", "Blue", "Yellow", "Black"],
      Symmetry: ["None", "Mirror"],
    },
  },
  {
    slug: "solar-liturgy",
    name: "Solar Liturgy",
    category: "art",
    style: "solar",
    palette: ["#1A0F1F", "#FF8A5B", "#FFD27A", "#7C4DFF", "#F7EFE3"],
    creator: "Anaïs Verbeek",
    verified: false,
    description:
      "Rendered suns, orbs and eclipses in soft light. The 1/1 series is signed and paired with a physical print.",
    supply: 120,
    owners: 98,
    floor: 640,
    floorChange: 0.0,
    topOffer: 600,
    vol1d: 1280,
    volTotal: 61_300,
    sales1d: 2,
    listedPct: 9.1,
    royalty: 10,
    itemNoun: "Sun",
    traitSpec: {
      Hour: ["Dawn", "Noon", "Dusk", "Eclipse"],
      Rings: ["Few", "Many"],
      Print: ["Digital only", "Paired print"],
    },
  },
  {
    slug: "flowfield-atlas",
    name: "Flowfield Atlas",
    category: "art",
    style: "flow",
    palette: ["#0B0C0E", "#3FD9A0", "#9C8CFF", "#FF6B3D", "#F3F0EA"],
    creator: "kenji.tez",
    verified: true,
    description:
      "Wind maps of places that don't exist. Each atlas page traces flowing surfaces through a seeded vector field.",
    supply: 2048,
    owners: 1190,
    floor: 41,
    floorChange: 4.1,
    topOffer: 38,
    vol1d: 2540,
    volTotal: 88_800,
    sales1d: 61,
    listedPct: 6.2,
    royalty: 5,
    itemNoun: "Page",
    traitSpec: {
      Field: ["Laminar", "Turbulent", "Vortex"],
      Ink: ["Mint", "Violet", "Terra", "Bone"],
      Density: ["Light", "Heavy"],
    },
  },
  {
    slug: "glass-bodies",
    name: "Glass Bodies",
    category: "art",
    style: "sculpt",
    palette: ["#0A0F24", "#4F7BFF", "#C9D8FF", "#B48CFF", "#F3F0EA"],
    creator: "Iris Vale",
    verified: true,
    description:
      "Digital sculpture in glass, chrome and light. Each 1/1 ships with the render file and a turntable video, stored on IPFS.",
    supply: 64,
    owners: 51,
    floor: 320,
    floorChange: 6.7,
    topOffer: 298,
    vol1d: 4160,
    volTotal: 97_400,
    sales1d: 6,
    listedPct: 10.9,
    royalty: 10,
    badge: "new",
    itemNoun: "Sculpture",
    traitSpec: {
      Material: ["Glass", "Chrome", "Iridescent", "Resin"],
      Light: ["Studio", "Dusk", "Neon"],
      Form: ["Organic", "Geometric"],
    },
  },
  {
    slug: "concrete-light",
    name: "Concrete Light",
    category: "art",
    style: "photo",
    palette: ["#E9E4DC", "#1C2A3A", "#B98B5E", "#7FA2C7", "#FFFFFF"],
    creator: "Tomás Rey",
    verified: true,
    description:
      "Architectural photography: stairs, curves and shadows on concrete. Limited editions of 25, each with a signed certificate of authenticity.",
    supply: 300,
    owners: 188,
    floor: 55,
    floorChange: 2.3,
    topOffer: 51,
    vol1d: 1460,
    volTotal: 38_900,
    sales1d: 22,
    listedPct: 8.0,
    royalty: 8,
    itemNoun: "Frame",
    traitSpec: {
      City: ["Lisbon", "Madrid", "Tokyo", "Los Angeles"],
      Hour: ["Morning", "Noon", "Golden hour"],
      Edition: ["1 of 25", "Artist proof"],
    },
  },
];

export const COLLECTIONS: Collection[] = SEEDS.map((seed) => {
  const s =
    seed.category === "estate"
      ? { ...seed, floor: Math.round(seed.floor * ESTATE_RATE_ADJ), topOffer: Math.round(seed.topOffer * ESTATE_RATE_ADJ), vol1d: Math.round(seed.vol1d * ESTATE_RATE_ADJ), volTotal: Math.round(seed.volTotal * ESTATE_RATE_ADJ) }
      : seed;
  const h = hashStr(s.slug);
  const drift = s.floorChange / 400;
  return {
    ...s,
    cover: NFT_PHOTOS[s.slug][0],
    creatorAddr: fakeAddr(h + 7),
    contract: fakeAddr(h + 13, "KT1"),
    spark: series(h, 24, s.floor, 0.06, drift),
  };
});

export const getCollection = (slug: string) => COLLECTIONS.find((c) => c.slug === slug);

/* ------------------------------------------------------------- Items -- */

// One token per photo: a collection shows as many tokens as it has photos
// (after the banner), so no image repeats.
const itemCache = new Map<string, Item[]>();

export function getItems(slug: string): Item[] {
  const cached = itemCache.get(slug);
  if (cached) return cached;
  const c = getCollection(slug);
  if (!c) return [];
  const r = mulberry32(hashStr(slug) ^ 0x9e3779b9);
  const photos = NFT_PHOTOS[slug].slice(1);
  const usedIds = new Set<number>();
  const raw = photos.map((photo) => {
    let id = Math.floor(r() * (c.supply - 1)) + 1;
    while (usedIds.has(id)) id = (id % c.supply) + 1;
    usedIds.add(id);
    const traits = Object.entries(c.traitSpec).map(([type, values]) => {
      // earlier values are more common
      const weights = values.map((_, k) => 1 / (k + 1.2));
      const total = weights.reduce((a, b) => a + b, 0);
      let pick = r() * total;
      let idx = 0;
      for (; idx < values.length - 1; idx++) {
        pick -= weights[idx];
        if (pick <= 0) break;
      }
      return { type, value: values[idx], rarity: +((weights[idx] / total) * 100).toFixed(1) };
    });
    const rarityScore = traits.reduce((a, t) => a + 100 / t.rarity, 0);
    let mult = 1;
    let units: number | undefined;
    if (c.category === "estate") {
      units = parseInt(traits[0].value, 10);
      mult = units / parseInt(c.traitSpec["Lot size"][0], 10);
    } else {
      mult = 1 + (rarityScore / (traits.length * 4)) * (0.4 + r() * 0.8) - 0.35;
    }
    const listed = r() < 0.62;
    const price = +(c.floor * Math.max(1, mult) * (1 + r() * 0.18)).toFixed(c.floor < 100 ? 2 : 0);
    return {
      key: `${slug}:${id}`,
      id,
      slug,
      name: c.category === "estate" ? `${c.itemNoun} #${String(id).padStart(3, "0")} · ${units} units` : `${c.itemNoun} #${id}`,
      seed: hashStr(`${slug}#${id}`),
      photo,
      traits,
      price: listed ? price : null,
      lastSale: r() < 0.8 ? +(price * (0.8 + r() * 0.3)).toFixed(c.floor < 100 ? 2 : 0) : null,
      topOffer: r() < 0.7 ? +(price * (0.86 + r() * 0.08)).toFixed(c.floor < 100 ? 2 : 0) : null,
      owner: fakeAddr(hashStr(`${slug}#${id}`) + 99),
      rank: 0,
      likes: Math.floor(r() * 240),
      endsInH: 2 + Math.floor(r() * 160),
      units,
      _score: rarityScore,
    };
  });
  const uniq = raw;
  // rarity rank
  [...uniq].sort((a, b) => b._score - a._score).forEach((x, k) => (x.rank = Math.max(1, Math.round(((k + 1) / uniq.length) * c.supply))));
  // ensure the cheapest listing equals the floor
  const listed = uniq.filter((x) => x.price != null).sort((a, b) => (a.price! - b.price!));
  if (listed[0]) listed[0].price = c.floor;
  const items: Item[] = uniq.map(({ _score, ...rest }) => rest);
  itemCache.set(slug, items);
  return items;
}

export function getItem(slug: string, id: number) {
  return getItems(slug).find((x) => x.id === id);
}

export function allItems() {
  return COLLECTIONS.flatMap((c) => getItems(c.slug));
}

/* ---------------------------------------------------------- Activity -- */

export function getActivity(slug?: string, n = 30): Activity[] {
  const pool = slug ? [getCollection(slug)!] : COLLECTIONS;
  const r = mulberry32(hashStr(slug ?? "all") + 5);
  const kinds: ActivityKind[] = ["sale", "sale", "sale", "list", "list", "offer", "transfer", "mint"];
  let ago = 0;
  const deck = pool.flatMap((c) => getItems(c.slug).map((it) => ({ c, it })));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return Array.from({ length: Math.min(n, deck.length) }, (_, i) => {
    const { c, it } = deck[i];
    const kind = kinds[Math.floor(r() * kinds.length)];
    ago += 1 + Math.floor(r() * (slug ? 40 : 9));
    const base = it.price ?? it.lastSale ?? c.floor;
    return {
      kind,
      slug: c.slug,
      itemId: it.id,
      price: kind === "transfer" ? null : +(base * (0.92 + r() * 0.12)).toFixed(c.floor < 100 ? 2 : 0),
      from: kind === "mint" ? "Mint" : fakeAddr(i * 31 + hashStr(c.slug)),
      to: fakeAddr(i * 17 + 3 + hashStr(c.slug)),
      agoMin: ago,
    };
  });
}

export function priceHistory(seed: number, base: number, points = 60) {
  return series(seed, points, base * 0.78, 0.07, 0.004);
}

export function volumeHistory(seed: number, base: number, points = 30) {
  const r = mulberry32(seed + 1);
  return Array.from({ length: points }, () => +(base * (0.4 + r() * 1.2)).toFixed(0));
}

/* -------------------------------------------------------------- Drops -- */

export interface Drop {
  slug: string;
  name: string;
  creator: string;
  category: Category;
  style: ArtStyle;
  palette: string[];
  price: number;
  supply: number;
  minted: number;
  startsInSec: number; // <=0 means live
  photo: string;
  blurb: string;
  perWallet: number;
}

const DROP_SEEDS: Omit<Drop, "photo">[] = [
  {
    slug: "liquen-dice-forge",
    name: "Dice Forge: Ember Run",
    creator: "Liquen Arena",
    category: "games",
    style: "dice",
    palette: ["#1A0E0A", "#FF6B3D", "#FFD27A", "#9C8CFF", "#F3F0EA"],
    price: 15,
    supply: 1500,
    minted: 1137,
    startsInSec: 0,
    blurb: "A limited batch of ember-material dice skins. Equip them in any Liquen Arena backgammon match.",
    perWallet: 5,
  },
  {
    slug: "olive-court",
    name: "Olive Court Founders Tranche",
    creator: "TERRACITY",
    category: "estate",
    style: "tower",
    palette: ["#F3D9A4", "#6E8B5B", "#203040", "#E8A87C", "#FAF4E8"],
    price: 545,
    supply: 1180,
    minted: 436,
    startsInSec: 0,
    blurb: "Founders-tranche lots in the Olive Court tower, Coral Gables. Target yield is 6.6%. You must be a verified investor to buy.",
    perWallet: 20,
  },
  {
    slug: "chromatic-strata",
    name: "Strata II: Abyssal",
    creator: "Mira Okonkwo",
    category: "art",
    style: "strata",
    palette: ["#060B18", "#2E6BFF", "#3FD9A0", "#F3F0EA", "#9C8CFF"],
    price: 120,
    supply: 333,
    minted: 0,
    startsInSec: 3 * 3600 + 1240,
    blurb: "The second Strata chapter goes down into deep-water palettes. Holders of Strata I get an allowlist window.",
    perWallet: 2,
  },
  {
    slug: "grandmaster-sets",
    name: "Grandmaster: Glass Court",
    creator: "Liquen Arena",
    category: "games",
    style: "chess",
    palette: ["#0B1220", "#9CC5C9", "#F3F0EA", "#9C8CFF", "#3FD9A0"],
    price: 28,
    supply: 2000,
    minted: 0,
    startsInSec: 26 * 3600 + 600,
    blurb: "A translucent chess set for rated games. Collect all six pieces to unlock the Glass Court board.",
    perWallet: 6,
  },
  {
    slug: "solar-liturgy",
    name: "Solar Liturgy: Equinox",
    creator: "Anaïs Verbeek",
    category: "art",
    style: "solar",
    palette: ["#140A1A", "#FF8A5B", "#FFD27A", "#7C4DFF", "#F7EFE3"],
    price: 450,
    supply: 24,
    minted: 0,
    startsInSec: 3 * 86400 + 7200,
    blurb: "A run of 24 signed equinox suns, each paired with a museum-grade print.",
    perWallet: 1,
  },
  {
    slug: "arena-avatars",
    name: "Arena Avatars: Carnival",
    creator: "Liquen Arena",
    category: "games",
    style: "avatar",
    palette: ["#2A1B3D", "#FF7AB6", "#FFD27A", "#9C8CFF", "#F3F0EA"],
    price: 30,
    supply: 1200,
    minted: 0,
    startsInSec: 2 * 86400 + 5400,
    blurb: "A festival-themed batch of 3D avatars with animated emotes for the Arena lobby.",
    perWallet: 3,
  },
];

export const DROPS: Drop[] = DROP_SEEDS.map((d) => ({
  ...d,
  photo: DROP_PHOTOS[d.slug],
  price: d.category === "estate" ? Math.round(d.price * ESTATE_RATE_ADJ) : d.price,
}));

/* ---------------------------------------------------------- Helpers -- */

export function tezToUsd(t: number) {
  return t * XTZ_USD;
}

export function fmtNum(n: number, max = 2) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(n >= 10_000_000 ? 1 : 2).replace(/\.0+$/, "") + "M";
  if (n >= 10_000) return (n / 1000).toFixed(1).replace(/\.0$/, "") + "K";
  return n.toLocaleString("en-US", { maximumFractionDigits: max });
}

export function fmtUsd(n: number, compact = true) {
  if (compact && n >= 10_000) return "$" + fmtNum(n);
  return "$" + n.toLocaleString("en-US", { maximumFractionDigits: n < 100 ? 2 : 0 });
}

export function shortAddr(a: string) {
  return a.length > 12 ? `${a.slice(0, 5)}…${a.slice(-4)}` : a;
}

export function fmtAgo(min: number) {
  if (min < 60) return `${min}m ago`;
  if (min < 1440) return `${Math.floor(min / 60)}h ago`;
  return `${Math.floor(min / 1440)}d ago`;
}

export const timeframeMult: Record<string, number> = { "1h": 0.06, "1d": 1, "7d": 6.3, "30d": 24.8 };
