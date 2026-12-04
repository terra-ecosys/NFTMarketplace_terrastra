import type { Collection } from "@/lib/data";

/**
 * Collection mark: a monogram on a dark tile lit with the collection's palette.
 * Kept separate from token photos so a logo never repeats an NFT image.
 */
export default function CollectionLogo({ c, className = "" }: { c: Pick<Collection, "slug" | "name" | "palette">; className?: string }) {
  const words = c.name.split(/[^A-Za-z0-9]+/).filter((w) => w && w.toLowerCase() !== "the");
  const mono = (words[0]?.[0] ?? "") + (words[1]?.[0] ?? "");
  const a = c.palette[1] ?? "#2f86ff";
  const b = c.palette[3] ?? c.palette[2] ?? "#4fd1ff";
  const id = `cl-${c.slug}`;
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label={`${c.name} logo`}>
      <defs>
        <radialGradient id={`${id}-a`} cx="18%" cy="12%" r="85%">
          <stop offset="0" stopColor={a} stopOpacity="0.95" />
          <stop offset="1" stopColor={a} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-b`} cx="100%" cy="100%" r="75%">
          <stop offset="0" stopColor={b} stopOpacity="0.7" />
          <stop offset="1" stopColor={b} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="100" height="100" fill="#070b16" />
      <rect width="100" height="100" fill={`url(#${id}-a)`} />
      <rect width="100" height="100" fill={`url(#${id}-b)`} />
      <rect x="0.75" y="0.75" width="98.5" height="98.5" fill="none" stroke="#fff" strokeOpacity="0.14" strokeWidth="1.5" />
      <text
        x="50"
        y="51"
        textAnchor="middle"
        dominantBaseline="central"
        fill="#fff"
        fontSize={mono.length > 1 ? 38 : 46}
        fontWeight={600}
        letterSpacing="-1.5"
        style={{ fontFamily: "var(--font-sora), var(--font-geist-sans), sans-serif" }}
      >
        {mono.toUpperCase()}
      </text>
    </svg>
  );
}
