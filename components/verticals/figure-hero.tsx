"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import type { FigureColors, FigurePoint, FigureScene } from "./figure-scene";

/**
 * The vertical hero card: the approved logo over a 3D person who points at the vertical's core
 * services. Labels are real buttons positioned over the canvas each frame; hovering or focusing one
 * makes the figure point at it. The canvas is decorative (aria-hidden). Without WebGL the card shows
 * `fallback` (the vertical's generative art) instead.
 */
export function FigureHero({
  logo,
  points,
  colors,
  accent,
  fallback,
}: {
  logo: ReactNode;
  points: string[];
  colors: FigureColors;
  /** The vertical's brand colour, for the card's glow edge. */
  accent: string;
  fallback: ReactNode;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const sceneRef = useRef<FigureScene | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [canPause, setCanPause] = useState(false);
  const [count, setCount] = useState(points.length);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    let disposed = false;
    let visible = false;
    const cleanups: (() => void)[] = [];

    const place = (pts: FigurePoint[]) => {
      // Upper points carry their label above, lower points below, so no label crosses the
      // pointing arm; each label is centred on its point and kept inside the stage.
      const w = stage.clientWidth;
      pts.forEach((p, i) => {
        const el = labelRefs.current[i];
        if (!el) return;
        const half = el.offsetWidth / 2;
        const x = Math.min(w - half - 8, Math.max(half + 8, p.x));
        const y = i < 2 ? p.y - el.offsetHeight - 18 : p.y + 18;
        el.style.transform = `translate(${x - half}px, ${y}px)`;
        el.style.opacity = p.visible ? "1" : "0";
      });
    };

    import("./figure-scene")
      .then(({ createFigureScene }) => {
        if (disposed) return;
        // A narrow stage (phones) shows three points so labels stay clear of the figure.
        const n = stage.clientWidth < 420 ? Math.min(3, points.length) : points.length;
        setCount(n);
        let scene: FigureScene;
        try {
          scene = createFigureScene({ canvas, colors, pointCount: n, reducedMotion: reduced, coarse, onFrame: place, onActive: setActive });
        } catch {
          setFailed(true);
          return;
        }
        sceneRef.current = scene;
        const r = stage.getBoundingClientRect();
        scene.resize(r.width, r.height);
        setReady(true);
        setCanPause(!reduced);
        const sync = () => scene.setRunning(visible && document.visibilityState === "visible");
        const ro = new ResizeObserver(([entry]) => entry && scene.resize(entry.contentRect.width, entry.contentRect.height));
        ro.observe(stage);
        const io = new IntersectionObserver(([entry]) => {
          visible = !!entry?.isIntersecting;
          sync();
        });
        io.observe(stage);
        document.addEventListener("visibilitychange", sync);

        // The figure looks toward the pointer: its position relative to the stage centre.
        const onPointer = (e: PointerEvent) => {
          if (e.pointerType !== "mouse") return;
          const b = stage.getBoundingClientRect();
          const cx = b.left + b.width / 2;
          const cy = b.top + b.height * 0.35;
          const nx = (e.clientX - cx) / (window.innerWidth / 2);
          const ny = (e.clientY - cy) / (window.innerHeight / 2);
          scene.setPointer(Math.abs(nx) > 1.6 || Math.abs(ny) > 1.6 ? null : { x: nx, y: ny });
        };
        const onLeave = () => scene.setPointer(null);
        if (!coarse) {
          window.addEventListener("pointermove", onPointer, { passive: true });
          document.documentElement.addEventListener("pointerleave", onLeave);
        }
        cleanups.push(() => {
          ro.disconnect();
          io.disconnect();
          document.removeEventListener("visibilitychange", sync);
          window.removeEventListener("pointermove", onPointer);
          document.documentElement.removeEventListener("pointerleave", onLeave);
        });
      })
      .catch(() => setFailed(true));

    return () => {
      disposed = true;
      cleanups.forEach((c) => c());
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
    // colors/points are static per page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hover = (i: number | null) => {
    if (i !== null) setActive(i);
    sceneRef.current?.setHover(i);
  };

  return (
    <div
      className="relative overflow-hidden rounded-card border border-line bg-surface"
      style={{ boxShadow: `0 0 0 1px color-mix(in srgb, ${accent} 45%, transparent), var(--card-shadow), 0 40px 90px -40px ${accent}` }}
    >
      {/* Brand-colour glow behind the figure, and the spotlight's pool of light. */}
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(90% 70% at 50% 0%, color-mix(in srgb, ${accent} 38%, transparent), transparent 70%)` }} />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-[radial-gradient(50%_45%_at_50%_85%,color-mix(in_srgb,#ADB4E6_18%,transparent),transparent_75%)]" />

      <div className="relative z-10 px-6 pt-6 sm:px-8 sm:pt-8">{logo}</div>

      <div ref={stageRef} className="relative mt-1 aspect-[1/1.02] w-full sm:aspect-[1/0.95]">
        {failed ? (
          <div className="absolute inset-x-3 bottom-3 top-10">{fallback}</div>
        ) : (
          <canvas
            ref={canvasRef}
            aria-hidden
            className={`absolute inset-0 size-full transition-opacity duration-700 [mask-image:linear-gradient(to_bottom,transparent,black_14%)] ${ready ? "opacity-100" : "opacity-0"}`}
          />
        )}

        {!failed && (
          <ul aria-label="Core services" className="absolute inset-0">
            {points.slice(0, count).map((p, i) => (
              <li key={p}>
                <button
                  type="button"
                  ref={(el) => {
                    labelRefs.current[i] = el;
                  }}
                  aria-pressed={active === i}
                  onPointerEnter={() => hover(i)}
                  onPointerLeave={() => hover(null)}
                  onFocus={() => hover(i)}
                  onBlur={() => hover(null)}
                  className={`absolute left-0 top-0 max-w-[9rem] rounded-full sm:max-w-[11.5rem] border px-3 py-1.5 text-left text-caption font-bold leading-tight transition-[background-color,border-color,color,opacity] duration-200 ${
                    ready ? "" : "opacity-0"
                  } ${active === i ? "border-transparent bg-white text-ink shadow-lift" : "border-line-strong bg-ink/85 text-fg hover:bg-ink"}`}
                >
                  {p}
                </button>
              </li>
            ))}
          </ul>
        )}

        {canPause && !failed && (
          <button
            type="button"
            onClick={() => {
              const next = !paused;
              setPaused(next);
              sceneRef.current?.setPaused(next);
            }}
            aria-label={paused ? "Play the figure animation" : "Pause the figure animation"}
            aria-pressed={paused}
            className="absolute bottom-3 right-3 z-10 grid size-10 place-items-center rounded-full border border-line-strong bg-ink/80 text-fg transition-colors hover:bg-ink"
          >
            {paused ? <Play aria-hidden className="size-4" /> : <Pause aria-hidden className="size-4" />}
          </button>
        )}
      </div>
    </div>
  );
}
