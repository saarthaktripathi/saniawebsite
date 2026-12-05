"use client";

import { useEffect, useRef } from "react";
import { makeNoise, mulberry32 } from "@/components/art/algorithms";

/**
 * Site-wide generative background (docs/generative-art.md, "Convergent Currents"): a few hundred
 * seeded flow lines on Black Russian. They drift through a noise field that scrolls with the page,
 * swirl around the pointer, get a push from scrolling, and take on the colours of the area on
 * screen: any element with `data-accent="#hex,#hex"` near the middle of the viewport tints the
 * field. A soft spotlight follows the pointer. Decorative, fixed behind all content; reduced motion
 * draws one still frame.
 */

// Brand tones only (config/brand.ts): Sapphire blues with a little of each vertical colour.
const BASE = ["#868FDA", "#5E6CCE", "#3A4AC0", "#ADB4E6", "#19B194", "#5358A6"];
const TRAIL = 34;

type P = { x: number; y: number; trail: Float32Array; head: number; len: number; life: number; c: number; w: number };

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function FlowFieldBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const spotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const spot = spotRef.current;
    const g = canvas?.getContext("2d");
    if (!canvas || !g || !spot) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const rand = mulberry32(20261205);
    const noise = makeNoise(mulberry32(777));

    let w = 0;
    let h = 0;
    let ps: P[] = [];
    let raf = 0;
    let last = 0;
    let t = 0;
    let scrollY = window.scrollY;
    let scrollV = 0;
    const pointer = { x: -9999, y: -9999, active: false };
    // Palette: base colours, blended toward the accent of the area on screen.
    let palette = BASE.map(rgb);
    let target = palette;
    let accentKey = "";

    const spawn = (p: P, anywhere: boolean) => {
      p.x = anywhere ? rand() * w : rand() < 0.5 ? -10 : rand() * w;
      p.y = anywhere ? rand() * h : rand() * h;
      p.head = 0;
      p.len = 0;
      p.life = 220 + rand() * 380;
      p.c = Math.floor(rand() * BASE.length);
      p.w = 0.6 + rand() * 0.9;
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(coarse ? 170 : 420, (w * h) / (coarse ? 2600 : 3600)));
      ps = Array.from({ length: count }, () => {
        const p: P = { x: 0, y: 0, trail: new Float32Array(TRAIL * 2), head: 0, len: 0, life: 0, c: 0, w: 1 };
        spawn(p, true);
        return p;
      });
    };

    const readAccent = () => {
      // The [data-accent] element under the middle of the viewport sets the field's colours.
      const els = document.querySelectorAll<HTMLElement>("[data-accent]");
      let found = "";
      for (const el of els) {
        const r = el.getBoundingClientRect();
        if (r.top < h * 0.55 && r.bottom > h * 0.45) found = el.dataset.accent ?? "";
      }
      if (found === accentKey) return;
      accentKey = found;
      const accents = found.split(",").map((s) => s.trim()).filter((s) => /^#[0-9a-f]{6}$/i.test(s));
      // Keep two base blues for depth; the rest become the area's colours.
      target = accents.length ? BASE.map((b, i) => rgb(i < 2 ? b : accents[i % accents.length]!)) : BASE.map(rgb);
    };

    const step = (dt: number) => {
      t += dt;
      // Ease the palette toward the area's colours.
      const k = 1 - Math.exp(-dt * 1.6);
      palette = palette.map((c, i) => {
        const tc = target[i]!;
        return [c[0] + (tc[0] - c[0]) * k, c[1] + (tc[1] - c[1]) * k, c[2] + (tc[2] - c[2]) * k] as [number, number, number];
      });
      scrollV *= Math.exp(-dt * 3);
      const zoom = 0.0021;
      const drift = scrollY * 0.0009;
      const speed = 38 + Math.min(220, Math.abs(scrollV) * 0.35);
      for (const p of ps) {
        const a = noise(p.x * zoom, p.y * zoom + drift + t * 0.03) * Math.PI * 2.2;
        let vx = Math.cos(a) * speed;
        let vy = Math.sin(a) * speed - scrollV * 0.25;
        if (pointer.active) {
          // Swirl around the pointer and give way to it.
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const d2 = dx * dx + dy * dy;
          const R = 170;
          if (d2 < R * R) {
            const d = Math.sqrt(d2) || 1;
            const f = (1 - d / R) * 260;
            vx += (-dy / d) * f + (dx / d) * f * 0.55;
            vy += (dx / d) * f + (dy / d) * f * 0.55;
          }
        }
        p.x += vx * dt;
        p.y += vy * dt;
        p.trail[p.head * 2] = p.x;
        p.trail[p.head * 2 + 1] = p.y;
        p.head = (p.head + 1) % TRAIL;
        p.len = Math.min(TRAIL, p.len + 1);
        p.life -= dt * 60;
        if (p.life <= 0 || p.x < -40 || p.x > w + 40 || p.y < -40 || p.y > h + 40) spawn(p, false);
      }
    };

    const draw = () => {
      g.clearRect(0, 0, w, h);
      g.lineCap = "round";
      // One path per colour keeps draw calls low.
      for (let c = 0; c < BASE.length; c++) {
        const [r, gg, b] = palette[c]!;
        g.strokeStyle = `rgba(${r | 0},${gg | 0},${b | 0},0.34)`;
        g.lineWidth = c < 2 ? 1.1 : 1.3;
        g.beginPath();
        for (const p of ps) {
          if (p.c !== c || p.len < 2) continue;
          const start = (p.head - p.len + TRAIL) % TRAIL;
          g.moveTo(p.trail[start * 2]!, p.trail[start * 2 + 1]!);
          for (let i = 1; i < p.len; i++) {
            const j = (start + i) % TRAIL;
            g.lineTo(p.trail[j * 2]!, p.trail[j * 2 + 1]!);
          }
        }
        g.stroke();
      }
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - (last || now)) / 1000, 1 / 30);
      last = now;
      step(dt);
      draw();
    };

    const onScroll = () => {
      const y = window.scrollY;
      scrollV += (y - scrollY) * 2;
      scrollY = y;
      readAccent();
    };
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      spot.style.setProperty("--sx", `${e.clientX}px`);
      spot.style.setProperty("--sy", `${e.clientY}px`);
      spot.style.opacity = "1";
    };
    const onLeave = () => {
      pointer.active = false;
      spot.style.opacity = "0";
    };
    const onVisibility = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (document.visibilityState === "visible" && !reduced) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };

    resize();
    readAccent();
    if (reduced) {
      // A still frame: let the lines travel a while, then draw once.
      palette = target;
      for (let i = 0; i < 90; i++) step(1 / 30);
      draw();
    } else {
      raf = requestAnimationFrame(frame);
    }

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resize();
        if (reduced) {
          for (let i = 0; i < 90; i++) step(1 / 30);
          draw();
        }
      }, 150);
    };
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onPointer);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* Depth: a Sapphire glow at the top and a Royal pool at the bottom, under the lines. */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_70%_-10%,color-mix(in_srgb,var(--color-royal)_55%,transparent),transparent_70%),radial-gradient(ellipse_70%_50%_at_10%_110%,color-mix(in_srgb,var(--color-scampi)_35%,transparent),transparent_70%)]" />
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />
      {/* Pointer spotlight */}
      <div
        ref={spotRef}
        className="absolute inset-0 opacity-0 transition-opacity duration-500"
        style={{ background: "radial-gradient(520px circle at var(--sx, 50%) var(--sy, 50%), color-mix(in srgb, #868fda 16%, transparent), transparent 65%)" }}
      />
    </div>
  );
}
