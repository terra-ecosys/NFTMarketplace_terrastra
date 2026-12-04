"use client";

import { useEffect, useRef } from "react";

type Line = { text: string; kind: "serif" | "script"; className?: string };

const LINES: Line[] = [
  { text: "Own the city,", kind: "serif" },
  { text: "play the arena", kind: "script", className: "pl-[0.35em]" },
  { text: "& keep the art.", kind: "serif" },
];

/**
 * Hero headline: italic serif and script lines with a moving blue sheen.
 * A canvas behind the text emits fine particles from the trailing end of each
 * glyph, with stronger trails at the end of each line.
 */
export default function SheenHeadline() {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = wrap.current;
    const cv = canvas.current;
    if (!root || !cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const PAD = 60; // canvas bleed around the text block
    type Emitter = { x: number; y0: number; y1: number; w: number };
    type P = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; hue: number; tw: boolean };
    let emitters: Emitter[] = [];
    let totalW = 0;
    const parts: P[] = [];
    let raf = 0;
    let visible = true;
    let dpr = 1;
    let light = false;

    // Pre-rendered glow sprites (one per colour) keep drawing cheap.
    const sprites: HTMLCanvasElement[] = [];
    const makeSprites = () => {
      sprites.length = 0;
      light = document.documentElement.dataset.theme === "light";
      const cols = light ? ["10,59,184", "21,98,240", "10,165,224"] : ["235,245,255", "120,190,255", "79,209,255"];
      for (const c of cols) {
        const s = document.createElement("canvas");
        s.width = s.height = 32;
        const g = s.getContext("2d")!;
        const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16);
        grd.addColorStop(0, `rgba(${c},1)`);
        grd.addColorStop(0.25, `rgba(${c},0.75)`);
        grd.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = grd;
        g.fillRect(0, 0, 32, 32);
        sprites.push(s);
      }
    };

    const measure = () => {
      const box = root.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round((box.width + PAD * 2) * dpr);
      cv.height = Math.round((box.height + PAD * 2) * dpr);
      cv.style.width = `${box.width + PAD * 2}px`;
      cv.style.height = `${box.height + PAD * 2}px`;
      emitters = [];
      root.querySelectorAll<HTMLElement>("[data-line]").forEach((line) => {
        const chars = line.querySelectorAll<HTMLElement>("[data-ch]");
        chars.forEach((ch, i) => {
          const r = ch.getBoundingClientRect();
          if (!r.width) return;
          const last = i === chars.length - 1;
          emitters.push({
            x: r.right - box.left + PAD - r.width * 0.12,
            y0: r.top - box.top + PAD + r.height * 0.28,
            y1: r.top - box.top + PAD + r.height * 0.78,
            w: last ? 9 : 1,
          });
        });
      });
      totalW = emitters.reduce((a, e) => a + e.w, 0);
    };

    const spawn = () => {
      let pick = Math.random() * totalW;
      let e = emitters[0];
      for (const em of emitters) {
        pick -= em.w;
        if (pick <= 0) {
          e = em;
          break;
        }
      }
      if (!e) return;
      const max = 50 + Math.random() * 110;
      parts.push({
        x: e.x + Math.random() * 3,
        y: e.y0 + Math.random() * (e.y1 - e.y0),
        vx: 0.12 + Math.random() * 0.55,
        vy: -0.05 - Math.random() * 0.32,
        life: 0,
        max,
        size: 1.2 + Math.random() * (Math.random() < 0.12 ? 5 : 2.4),
        hue: Math.floor(Math.random() * 3),
        tw: Math.random() < 0.08,
      });
    };

    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (!visible) return;
      const rate = window.innerWidth < 640 ? 0.9 : 1.9;
      for (let k = 0; k < rate + (Math.random() < rate % 1 ? 1 : 0); k++) if (parts.length < 260) spawn();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.globalCompositeOperation = light ? "source-over" : "lighter";
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life++;
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.995;
        p.vy -= 0.0025;
        const t = p.life / p.max;
        if (t >= 1) {
          parts.splice(i, 1);
          continue;
        }
        const a = (t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85) * (light ? 0.7 : 0.95);
        const s = p.size * (1 - t * 0.5) * 2.4;
        ctx.globalAlpha = a;
        ctx.drawImage(sprites[p.hue], p.x - s, p.y - s, s * 2, s * 2);
        if (p.tw && t > 0.2 && t < 0.7) {
          ctx.globalAlpha = a * 0.6;
          ctx.fillStyle = light ? "#1562f0" : "#dff0ff";
          ctx.fillRect(p.x - s * 1.6, p.y - 0.4, s * 3.2, 0.8);
          ctx.fillRect(p.x - 0.4, p.y - s * 1.6, 0.8, s * 3.2);
        }
      }
      ctx.globalAlpha = 1;
    };

    makeSprites();
    measure();
    document.fonts?.ready.then(measure);
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    const io = new IntersectionObserver(([en]) => (visible = en.isIntersecting));
    io.observe(root);
    const mo = new MutationObserver(makeSprites);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
    };
  }, []);

  return (
    <h1 className="relative">
      <span className="sr-only">Own the city, play the arena and keep the art.</span>
      <canvas ref={canvas} aria-hidden className="absolute -left-[60px] -top-[60px] pointer-events-none" />
      <div ref={wrap} aria-hidden className="relative">
        {LINES.map((l) => (
          <span
            key={l.text}
            data-line
            className={`block w-fit sheen ${
              l.kind === "serif"
                ? "font-serif-i text-[clamp(42px,5.4vw,86px)] leading-[0.98] tracking-[-0.01em] pr-[0.2em]"
                : "font-script text-[clamp(52px,6.7vw,110px)] leading-[1.02] py-[0.1em] -my-[0.16em] pr-[0.35em]"
            } ${l.className ?? ""}`}
          >
            {Array.from(l.text).map((ch, i) =>
              ch === " " ? (
                <span key={i}> </span>
              ) : (
                <span key={i} data-ch>
                  {ch}
                </span>
              )
            )}
          </span>
        ))}
      </div>
    </h1>
  );
}
