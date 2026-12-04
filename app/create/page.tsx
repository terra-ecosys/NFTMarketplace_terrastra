"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Building2, Check, CheckCircle2, Dices, Gamepad2, ImagePlus, Loader2, Palette, Plus, ShieldCheck, Trash2 } from "lucide-react";
import Artwork from "@/components/Artwork";
import { Tez } from "@/components/ui";
import { fakeOpHash, fakeAddr, hashStr, type ArtStyle } from "@/lib/data";
import { useStore } from "@/lib/store";

type Kind = "art" | "game" | "estate";
const KINDS: { id: Kind; icon: React.ElementType; title: string; body: string; color: string }[] = [
  { id: "art", icon: Palette, title: "Artwork", body: "A 1/1 or an edition with TZIP-21 provenance and enforced royalties.", color: "var(--brand)" },
  { id: "game", icon: Gamepad2, title: "Game asset", body: "Skins, boards, passes and other items that Liquen Arena reads from the holder's wallet.", color: "var(--violet)" },
  { id: "estate", icon: Building2, title: "Property interest", body: "Tokenize a property through its SPV with transfer rules that require KYC. Issuers are onboarded with TERRACITY.", color: "var(--sand)" },
];
const STEPS = ["Type", "Media", "Details", "Mint"];
const STYLE_FOR: Record<Kind, ArtStyle[]> = { art: ["strata", "bauhaus", "solar", "flow"], game: ["dice", "board", "chess", "pass"], estate: ["house", "tower", "lofts", "mixed"] };
const PALETTES = [
  ["#0E1B2C", "#FF6B3D", "#F4C98B", "#3FD9A0", "#9C8CFF", "#F3F0EA"],
  ["#F2E6D3", "#E0442E", "#1E4FA8", "#F2B632", "#151515"],
  ["#16131F", "#9C8CFF", "#FF6B3D", "#3FD9A0", "#F3F0EA"],
  ["#F4C98B", "#E07A4F", "#2C3A4A", "#9CC5C9", "#F7EFE3"],
];

export default function CreatePage() {
  return (
    <Suspense>
      <Create />
    </Suspense>
  );
}

function Create() {
  const params = useSearchParams();
  const store = useStore();
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState<Kind>("art");
  const [file, setFile] = useState<string | null>(null);
  const [seed, setSeed] = useState(4242);
  const [styleIdx, setStyleIdx] = useState(0);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [editions, setEditions] = useState(1);
  const [royalty, setRoyalty] = useState(7.5);
  const [traits, setTraits] = useState<{ type: string; value: string }[]>([{ type: "", value: "" }]);
  const [game, setGame] = useState("Backgammon");
  const [estate, setEstate] = useState({ address: "", valuation: "", units: "", yieldPct: "", spv: "" });
  const [phase, setPhase] = useState<"idle" | "busy" | "done">("idle");
  const [op, setOp] = useState("");

  useEffect(() => {
    const t = params.get("type");
    if (t === "estate" || t === "game") {
      setKind(t);
      setRoyalty(t === "estate" ? 0.5 : 5);
    }
  }, [params]);

  const style = STYLE_FOR[kind][styleIdx % 4];
  const palette = PALETTES[(styleIdx + (kind === "game" ? 2 : kind === "estate" ? 3 : 0)) % PALETTES.length];
  const preview = file ? <img src={file} alt="Upload preview" className="w-full h-full object-cover" /> : <Artwork style={style} seed={seed} palette={palette} className="w-full h-full" />;
  const storageBurn = 0.06 + editions * 0.0004 + traits.filter((t) => t.type).length * 0.002;
  const canNext = step === 0 || (step === 1) || (step === 2 && name.trim().length > 1 && (kind !== "estate" || (estate.address && estate.valuation && estate.units)));

  const mint = () => {
    setPhase("busy");
    setOp(fakeOpHash(hashStr(name + Date.now())));
    setTimeout(() => {
      setPhase("done");
      store.addMinted({ name, seed, kind });
      store.toast({ title: kind === "estate" ? "Submitted for issuer review" : "Minted on Tezos", body: name, tone: "ok" });
    }, 2200);
  };

  const contract = useMemo(() => fakeAddr(hashStr(name || "x") + 1, "KT1"), [name]);

  return (
    <div className="mx-auto max-w-[1180px] px-4 sm:px-6 pt-10">
      <div className="label mb-2">Studio</div>
      <h1 className="display text-4xl sm:text-5xl font-bold">Create on Terrastra</h1>

      {/* stepper */}
      <ol className="mt-8 grid grid-cols-4 gap-2">
        {STEPS.map((s, i) => (
          <li key={s}>
            <div className={`h-1 rounded-full ${i <= step ? "bg-brand" : "bg-card-2"}`} />
            <div className={`mt-2 text-[13px] ${i === step ? "text-fg font-medium" : "text-dim"}`}>
              <span className="num mr-1.5">{String(i + 1).padStart(2, "0")}</span>
              {s}
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-8 grid lg:grid-cols-[1fr_380px] gap-8">
        <div className="min-w-0">
          {step === 0 && (
            <div className="grid gap-3">
              {KINDS.map((k) => (
                <button
                  key={k.id}
                  onClick={() => {
                    setKind(k.id);
                    setRoyalty(k.id === "estate" ? 0.5 : k.id === "game" ? 5 : 7.5);
                  }}
                  className={`panel p-5 flex items-start gap-4 text-left transition ${kind === k.id ? "border-brand ring-1 ring-brand" : "hover:border-line-2"}`}
                >
                  <span className="w-12 h-12 rounded-2xl grid place-items-center shrink-0" style={{ background: `color-mix(in oklab, ${k.color} 16%, transparent)`, color: k.color }}>
                    <k.icon className="w-5 h-5" />
                  </span>
                  <span className="flex-1">
                    <span className="block font-semibold text-lg">{k.title}</span>
                    <span className="block text-sm text-muted mt-0.5">{k.body}</span>
                  </span>
                  <span className={`w-5 h-5 rounded-full border-2 grid place-items-center mt-1 ${kind === k.id ? "border-brand bg-brand text-brand-ink" : "border-line-2"}`}>
                    {kind === k.id && <Check className="w-3 h-3" />}
                  </span>
                </button>
              ))}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <label className="panel border-dashed border-2 grid place-items-center text-center p-10 cursor-pointer hover:border-brand transition-colors">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setFile(URL.createObjectURL(f));
                  }}
                />
                <ImagePlus className="w-8 h-8 text-dim" />
                <div className="font-semibold mt-3">Drop an image here or browse</div>
                <div className="text-[13px] text-dim mt-1">PNG, JPG, GIF, SVG or WEBP · up to 100 MB · pinned to IPFS</div>
              </label>
              <div className="panel p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold">No file? Generate a placeholder</div>
                    <div className="text-[13px] text-muted">A seeded generative preview you can replace later.</div>
                  </div>
                  <button
                    className="btn btn-ghost"
                    onClick={() => {
                      setFile(null);
                      setSeed(Math.floor(Math.random() * 1e9));
                      setStyleIdx((s) => s + 1);
                    }}
                  >
                    <Dices className="w-4 h-4" /> Shuffle
                  </button>
                </div>
                {file && (
                  <button className="mt-3 text-[13px] text-rose inline-flex items-center gap-1" onClick={() => setFile(null)}>
                    <Trash2 className="w-3.5 h-3.5" /> Remove upload
                  </button>
                )}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <Field label="Name">
                <input className="input h-11" value={name} onChange={(e) => setName(e.target.value)} placeholder={kind === "estate" ? "e.g. Riverside Commons" : kind === "game" ? "e.g. Obsidian Dice" : "e.g. Strata #001"} />
              </Field>
              <Field label="Description">
                <textarea className="input h-28 py-2.5 resize-none" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Tell collectors what makes this special." />
              </Field>
              {kind === "estate" ? (
                <div className="panel p-5 space-y-4" style={{ borderColor: "color-mix(in oklab, var(--sand) 35%, transparent)" }}>
                  <div className="flex items-center gap-2 text-sand text-sm font-semibold">
                    <Building2 className="w-4 h-4" /> Property and SPV
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <Field label="Property address"><input className="input" value={estate.address} onChange={(e) => setEstate({ ...estate, address: e.target.value })} placeholder="City, State" /></Field>
                    <Field label="SPV legal name"><input className="input" value={estate.spv} onChange={(e) => setEstate({ ...estate, spv: e.target.value })} placeholder="… SPV LLC (DE)" /></Field>
                    <Field label="Valuation (USD)"><input className="input num" inputMode="numeric" value={estate.valuation} onChange={(e) => setEstate({ ...estate, valuation: e.target.value.replace(/\D/g, "") })} placeholder="4200000" /></Field>
                    <Field label="Units to issue"><input className="input num" inputMode="numeric" value={estate.units} onChange={(e) => setEstate({ ...estate, units: e.target.value.replace(/\D/g, "") })} placeholder="420000" /></Field>
                    <Field label="Target yield (%)"><input className="input num" inputMode="decimal" value={estate.yieldPct} onChange={(e) => setEstate({ ...estate, yieldPct: e.target.value.replace(/[^\d.]/g, "") })} placeholder="6.1" /></Field>
                    <Field label="Unit price">
                      <div className="input grid items-center num text-muted">{estate.valuation && estate.units ? `$${(+estate.valuation / +estate.units).toFixed(2)}` : "—"}</div>
                    </Field>
                  </div>
                  <div className="rounded-xl bg-card-2 p-3 text-[13px] text-muted flex gap-2">
                    <ShieldCheck className="w-4 h-4 shrink-0 mt-px text-mint" /> Before trading opens, the issuer completes onboarding and submits the documents (operating agreement, appraisal and title). A transfer allowlist is attached to the token automatically.
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <Field label="Editions">
                      <input className="input num" type="number" min={1} max={10000} value={editions} onChange={(e) => setEditions(Math.max(1, Math.min(10000, +e.target.value || 1)))} />
                    </Field>
                    {kind === "game" && (
                      <Field label="Usable in">
                        <select className="input" value={game} onChange={(e) => setGame(e.target.value)}>
                          <option>Backgammon</option>
                          <option>Chess</option>
                          <option>All Arena games</option>
                        </select>
                      </Field>
                    )}
                  </div>
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="label">Traits</span>
                      <button className="text-[13px] text-brand inline-flex items-center gap-1" onClick={() => setTraits([...traits, { type: "", value: "" }])}>
                        <Plus className="w-3.5 h-3.5" /> Add trait
                      </button>
                    </div>
                    <div className="mt-2 space-y-2">
                      {traits.map((t, i) => (
                        <div key={i} className="flex gap-2">
                          <input className="input" placeholder="Type (e.g. Material)" value={t.type} onChange={(e) => setTraits(traits.map((x, k) => (k === i ? { ...x, type: e.target.value } : x)))} />
                          <input className="input" placeholder="Value (e.g. Jade)" value={t.value} onChange={(e) => setTraits(traits.map((x, k) => (k === i ? { ...x, value: e.target.value } : x)))} />
                          <button className="w-10 shrink-0 grid place-items-center text-dim hover:text-rose" onClick={() => setTraits(traits.filter((_, k) => k !== i))} aria-label="Remove trait">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
              <Field label={`Creator earnings · ${royalty}%`}>
                <input type="range" min={0} max={15} step={0.5} value={royalty} onChange={(e) => setRoyalty(+e.target.value)} className="w-full accent-[var(--brand)]" />
                <div className="text-[12px] text-dim mt-1">Paid to you on every secondary sale. The marketplace enforces it on Terrastra.</div>
              </Field>
            </div>
          )}

          {step === 3 && (
            <div className="panel p-6">
              {phase === "done" ? (
                <div className="text-center py-6">
                  <CheckCircle2 className="w-12 h-12 text-mint mx-auto" />
                  <div className="display text-3xl font-bold mt-4">{kind === "estate" ? "Submitted for review" : "Minted"}</div>
                  <p className="text-muted mt-2">{kind === "estate" ? "TERRACITY's issuer team reviews the SPV documents before the units go on sale." : `${name} is live on Tezos.`}</p>
                  <div className="mt-5 rounded-xl bg-card-2 p-3 text-left">
                    <div className="label">Operation hash</div>
                    <div className="num text-[12px] break-all mt-1">{op}</div>
                  </div>
                  <div className="mt-6 flex justify-center gap-2">
                    <Link href="/profile" className="btn btn-primary">View in profile</Link>
                    <button
                      className="btn btn-ghost"
                      onClick={() => {
                        setPhase("idle");
                        setStep(0);
                        setName("");
                        setDesc("");
                      }}
                    >
                      Create another
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="display text-2xl font-semibold">Review and mint</div>
                  <div className="mt-5 space-y-2.5 text-sm">
                    {[
                      ["Type", KINDS.find((k) => k.id === kind)!.title],
                      ["Name", name],
                      ["Contract", `${contract.slice(0, 10)}… (new FA2)`],
                      kind === "estate" ? ["Units", Number(estate.units || 0).toLocaleString()] : ["Editions", String(editions)],
                      ["Creator earnings", `${royalty}%`],
                      ["Metadata", "TZIP-21 · pinned to IPFS"],
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-4">
                        <span className="text-muted">{k}</span>
                        <span className="text-right truncate">{v}</span>
                      </div>
                    ))}
                    <div className="h-px bg-line my-2" />
                    <div className="flex justify-between">
                      <span className="text-muted">Storage burn (est.)</span>
                      <Tez v={+storageBurn.toFixed(4)} compact={false} />
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted">Network fee (est.)</span>
                      <Tez v={0.0042} compact={false} />
                    </div>
                  </div>
                  <button className="btn btn-primary w-full h-12 mt-6 text-[15px]" disabled={phase === "busy"} onClick={() => store.requireWallet(mint)}>
                    {phase === "busy" ? (
                      <>
                        <Loader2 className="w-4 h-4 spin" /> Waiting for confirmation…
                      </>
                    ) : kind === "estate" ? (
                      "Submit for issuer review"
                    ) : (
                      "Mint on Tezos"
                    )}
                  </button>
                </>
              )}
            </div>
          )}

          {!(step === 3 && phase === "done") && (
            <div className="mt-6 flex justify-between">
              <button className="btn btn-ghost" disabled={step === 0 || phase === "busy"} onClick={() => setStep(step - 1)}>
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
              {step < 3 && (
                <button className="btn btn-primary" disabled={!canNext} onClick={() => setStep(step + 1)}>
                  Continue <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* live preview */}
        <aside className="lg:sticky lg:top-24 self-start">
          <div className="label mb-3">Live preview</div>
          <div className="panel overflow-hidden">
            <div className="aspect-square bg-card-2">{preview}</div>
            <div className="p-4">
              <div className="text-[12px] text-muted">{store.wallet ? "Your collection" : "New collection"}</div>
              <div className="font-semibold text-lg truncate">{name || "Untitled"}</div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {kind === "estate" && estate.yieldPct && <span className="chip h-7 text-[12px]">{estate.yieldPct}% target yield</span>}
                {kind === "game" && <span className="chip h-7 text-[12px]"><Gamepad2 className="w-3 h-3" /> {game}</span>}
                {traits.filter((t) => t.type && t.value).map((t, i) => (
                  <span key={i} className="chip h-7 text-[12px]">
                    {t.type}: <span className="text-fg">{t.value}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="label block mb-2">{label}</span>
      {children}
    </label>
  );
}
