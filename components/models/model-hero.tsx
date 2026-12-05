"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import type { ModelVariant } from "./builders";
import type { ModelScene } from "./model-scene";

/**
 * Hero aside for partnership and platform pages: the variant's procedural 3D model under a
 * spotlight, leaning toward the pointer. Three.js loads after the page; without WebGL (or before
 * it is ready) a still poster shows. Decorative: the canvas is aria-hidden.
 */
export function ModelHero({ variant, accent }: { variant: ModelVariant; accent: string }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<ModelScene | null>(null);
  const [ready, setReady] = useState(false);
  const [canPause, setCanPause] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    let disposed = false;
    const cleanups: (() => void)[] = [];

    import("./model-scene")
      .then(({ createModelScene }) => {
        if (disposed) return;
        let scene: ModelScene;
        try {
          scene = createModelScene({ canvas, variant, accent, reducedMotion: reduced, coarse });
        } catch (err) {
          if (process.env.NODE_ENV !== "production") console.error("3D model unavailable", err);
          return; // No WebGL: the poster stays.
        }
        sceneRef.current = scene;
        const rect = stage.getBoundingClientRect();
        scene.resize(rect.width, rect.height);
        setReady(true);
        setCanPause(!reduced);

        let visible = false;
        // Reduced motion: the still frame drawn by resize() stays; nothing loops.
        const sync = () => scene.setRunning(!reduced && visible && document.visibilityState === "visible");
        const ro = new ResizeObserver(([entry]) => entry && scene.resize(entry.contentRect.width, entry.contentRect.height));
        ro.observe(stage);
        const io = new IntersectionObserver(([entry]) => {
          visible = !!entry?.isIntersecting;
          sync();
        });
        io.observe(stage);
        document.addEventListener("visibilitychange", sync);
        const onPointer = (e: PointerEvent) => {
          if (e.pointerType !== "mouse") return;
          scene.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
        };
        const onLeave = () => scene.setPointer(0, 0);
        window.addEventListener("pointermove", onPointer, { passive: true });
        document.documentElement.addEventListener("pointerleave", onLeave);
        cleanups.push(() => {
          ro.disconnect();
          io.disconnect();
          document.removeEventListener("visibilitychange", sync);
          window.removeEventListener("pointermove", onPointer);
          document.documentElement.removeEventListener("pointerleave", onLeave);
        });
      })
      .catch(() => {
        /* chunk failed to load: the poster stays */
      });

    return () => {
      disposed = true;
      cleanups.forEach((c) => c());
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [variant, accent]);

  function togglePause() {
    const next = !paused;
    setPaused(next);
    sceneRef.current?.setPaused(next);
  }

  return (
    <div
      ref={stageRef}
      className="relative aspect-[5/4] w-full overflow-hidden rounded-card border border-line bg-surface-2 shadow-card"
      style={{
        // CSS half of the spotlight: a beam of light from the top onto the model's floor.
        backgroundImage: `radial-gradient(ellipse 55% 75% at 50% -8%, color-mix(in srgb, ${accent} 38%, transparent), transparent 70%), radial-gradient(ellipse 45% 18% at 50% 86%, color-mix(in srgb, ${accent} 30%, transparent), transparent 75%)`,
      }}
    >
      <ModelPoster accent={accent} hidden={ready} />
      <canvas ref={canvasRef} aria-hidden className={`absolute inset-0 size-full transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`} />
      {canPause && (
        <button
          type="button"
          onClick={togglePause}
          aria-label={paused ? "Play the animation" : "Pause the animation"}
          aria-pressed={paused}
          className="absolute bottom-3 right-3 z-10 grid size-10 place-items-center rounded-full bg-surface text-fg shadow-card ring-1 ring-line transition-colors hover:bg-tint"
        >
          {paused ? <Play aria-hidden className="size-4" /> : <Pause aria-hidden className="size-4" />}
        </button>
      )}
    </div>
  );
}

/** Still poster: before the scene is ready, without WebGL, and without script. */
function ModelPoster({ accent, hidden }: { accent: string; hidden: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 400 320" className={`absolute inset-0 size-full transition-opacity duration-700 ${hidden ? "opacity-0" : "opacity-100"}`}>
      <defs>
        <linearGradient id="model-poster-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ADB4E6" stopOpacity="0.35" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M190 0 L210 0 L300 270 L100 270 Z" fill="url(#model-poster-beam)" />
      <ellipse cx="200" cy="268" rx="120" ry="18" fill={accent} opacity="0.25" />
      <rect x="150" y="150" width="100" height="110" rx="14" fill="#2E3A97" />
      <rect x="168" y="120" width="64" height="40" rx="10" fill="#5E6CCE" />
    </svg>
  );
}
