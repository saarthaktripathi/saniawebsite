"use client";

import { useEffect, useRef } from "react";
import type { VerticalKey } from "@/content/types";
import { FRAMES, VERTICAL_ART, makeNoise, mulberry32, type ArtContext } from "./algorithms";

/**
 * A vertical's generative artwork (docs/generative-art.md). It grows once the first time it is
 * seen, then holds; hovering regrows it from the next seed and lets the pointer bend the field.
 * Reduced motion draws the finished frame at once. Decorative: aria-hidden.
 */
export function GenerativeArt({ vertical, className = "" }: { vertical: VerticalKey; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext("2d");
    if (!canvas || !g) return;
    const art = VERTICAL_ART[vertical];
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let seed = art.seed;
    let raf = 0;
    let started = false;
    let lastGrow = 0;
    const pointer: { current: ArtContext["pointer"] } = { current: null };

    const grow = (instant: boolean) => {
      cancelAnimationFrame(raf);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      const rand = mulberry32(seed);
      const ctx: ArtContext = {
        g,
        w,
        h,
        rand,
        noise: makeNoise(mulberry32(seed * 7 + 3)),
        pal: art.pal,
        get pointer() {
          return pointer.current;
        },
      };
      const step = art.sketch(ctx);
      lastGrow = performance.now();
      if (instant) {
        for (let f = 0; f < FRAMES; f++) step(f);
        return;
      }
      let f = 0;
      const tick = () => {
        // Two steps a frame: about 1.75 s of growth at 60 Hz, then it holds.
        for (let k = 0; k < 2 && f < FRAMES; k++) step(f++);
        if (f < FRAMES) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting || started) return;
        started = true;
        grow(reduced);
      },
      { threshold: 0.2 },
    );
    io.observe(canvas);

    let resizeTimer = 0;
    let lastWidth = canvas.getBoundingClientRect().width;
    const ro = new ResizeObserver(([entry]) => {
      if (!entry || !started || Math.abs(entry.contentRect.width - lastWidth) < 2) return;
      lastWidth = entry.contentRect.width;
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => grow(true), 150);
    });
    ro.observe(canvas);

    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const onEnter = () => {
      if (reduced || !started || performance.now() - lastGrow < 800) return;
      seed += 1;
      grow(false);
    };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.current = { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onLeave = () => (pointer.current = null);
    const host = canvas.parentElement ?? canvas;
    if (fine) {
      host.addEventListener("pointerenter", onEnter);
      host.addEventListener("pointermove", onMove);
      host.addEventListener("pointerleave", onLeave);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      io.disconnect();
      ro.disconnect();
      host.removeEventListener("pointerenter", onEnter);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
    };
  }, [vertical]);

  return <canvas ref={ref} aria-hidden className={`block size-full ${className}`} />;
}
