"use client";

import { useEffect } from "react";

/*
 * Cursor highlight for every page: a soft glow follows the mouse inside the
 * section under it. One listener for the whole site, updated once per frame.
 * The glow is an extra background layer on the section itself, so it sits
 * behind the content and changes neither layout nor stacking. Mouse only:
 * touch and pen input are ignored.
 *
 * A "section" is the nearest of: an element marked data-spot, a <section>,
 * an <aside>, the footer, or a top-level block of <main>.
 */
const HOSTS = "[data-spot], main section, main aside, footer, main > *";
const GLOW = "radial-gradient(560px circle at var(--mx) var(--my), var(--spot), transparent 70%)";
const FADE_MS = 450;

type Saved = { image: string; size: string; position: string; repeat: string; timer?: ReturnType<typeof setTimeout> };

export default function Spotlight() {
  useEffect(() => {
    const saved = new WeakMap<HTMLElement, Saved>();
    let host: HTMLElement | null = null;
    let x = 0;
    let y = 0;
    let target: Element | null = null;
    let raf = 0;

    const attach = (el: HTMLElement) => {
      const s = saved.get(el);
      if (s) {
        // still fading out: bring it back
        if (s.timer) clearTimeout(s.timer);
        s.timer = undefined;
        el.dataset.spotOn = "1";
        return;
      }
      const st = el.style;
      saved.set(el, { image: st.backgroundImage, size: st.backgroundSize, position: st.backgroundPosition, repeat: st.backgroundRepeat });
      const cs = getComputedStyle(el);
      if (cs.backgroundImage === "none") {
        st.backgroundImage = GLOW;
      } else {
        // keep the section's own gradients underneath the glow
        st.backgroundImage = `${GLOW}, ${cs.backgroundImage}`;
        st.backgroundSize = `auto, ${cs.backgroundSize}`;
        st.backgroundPosition = `0% 0%, ${cs.backgroundPosition}`;
        st.backgroundRepeat = `no-repeat, ${cs.backgroundRepeat}`;
      }
      el.dataset.spotOn = "0";
      requestAnimationFrame(() => {
        if (el.dataset.spotOn === "0" && !saved.get(el)?.timer) el.dataset.spotOn = "1";
      });
    };

    const detach = (el: HTMLElement) => {
      const s = saved.get(el);
      if (!s || s.timer) return;
      el.dataset.spotOn = "0";
      s.timer = setTimeout(() => {
        const st = el.style;
        st.backgroundImage = s.image;
        st.backgroundSize = s.size;
        st.backgroundPosition = s.position;
        st.backgroundRepeat = s.repeat;
        st.removeProperty("--mx");
        st.removeProperty("--my");
        delete el.dataset.spotOn;
        saved.delete(el);
      }, FADE_MS);
    };

    const update = () => {
      raf = 0;
      const el = (target?.isConnected ? target : document.elementFromPoint(x, y))?.closest<HTMLElement>(HOSTS) ?? null;
      if (el !== host) {
        if (host) detach(host);
        if (el) attach(el);
        host = el;
      }
      if (host) {
        const r = host.getBoundingClientRect();
        host.style.setProperty("--mx", `${Math.round(x - r.left)}px`);
        host.style.setProperty("--my", `${Math.round(y - r.top)}px`);
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX;
      y = e.clientY;
      target = e.target instanceof Element ? e.target : null;
      schedule();
    };
    const onScroll = () => {
      if (!host) return;
      target = null; // content moved under a still cursor
      schedule();
    };
    const onLeave = (e: MouseEvent) => {
      if (e.relatedTarget) return;
      if (host) detach(host);
      host = null;
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mouseout", onLeave);
    return () => {
      document.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mouseout", onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
