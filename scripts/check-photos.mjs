// Fails if any NFT photo id appears more than once in lib/photos.ts.
// Usage: npm run check:photos
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../lib/photos.ts", import.meta.url), "utf8");
const ids = [...src.matchAll(/"(\d{10,13}-[0-9a-f]{6,12})"/g)].map((m) => m[1]);
const seen = new Map();
for (const id of ids) seen.set(id, (seen.get(id) ?? 0) + 1);
const dupes = [...seen].filter(([, n]) => n > 1);

if (dupes.length) {
  console.error(`Duplicate photo ids:\n${dupes.map(([id, n]) => `  ${id} ×${n}`).join("\n")}`);
  process.exit(1);
}
console.log(`OK: ${ids.length} photos, all unique.`);
