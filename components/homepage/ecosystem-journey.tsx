"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import type { EcosystemScene } from "./ecosystem-scene";

export type JourneyNode = { key: string; name: string; color: string };

/**
 * Hero + scroll chapters around one sticky 3D stage. Each chapter is a server-rendered block with
 * `data-stage`; as a chapter's top crosses the viewport the orb morphs to its state. Rows inside
 * the chapters mark themselves `data-node="v:3"` or `data-node="p:1"` and light up their node on
 * hover or focus. The canvas is decorative (aria-hidden): every link it offers exists as HTML.
 */
export function EcosystemJourney({ nodes, platformCount, hero, children }: { nodes: JourneyNode[]; platformCount: number; hero: ReactNode; children: ReactNode }) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<EcosystemScene | null>(null);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [canPause, setCanPause] = useState(false);
  const [tip, setTip] = useState<{ i: number; x: number; y: number } | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!root || !stage || !canvas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    let disposed = false;
    let visible = false;
    let raf = 0;
    const cleanups: (() => void)[] = [];

    const progressNow = () => {
      // Each later stage contributes 0→1 as its top travels from 85% to 35% of the viewport.
      const vh = window.innerHeight;
      const stages = root.querySelectorAll<HTMLElement>("[data-stage]");
      let p = 0;
      stages.forEach((el, i) => {
        if (i === 0) return;
        const top = el.getBoundingClientRect().top;
        p += Math.min(1, Math.max(0, (vh * 0.85 - top) / (vh * 0.5)));
      });
      return p;
    };

    import("./ecosystem-scene")
      .then(({ createEcosystemScene }) => {
        if (disposed) return;
        let scene: EcosystemScene;
        try {
          scene = createEcosystemScene({ canvas, verticalColors: nodes.map((n) => n.color), platformCount, reducedMotion: reduced, coarse });
        } catch {
          return; // No WebGL: the still poster stays.
        }
        sceneRef.current = scene;
        const rect = stage.getBoundingClientRect();
        scene.setProgress(progressNow());
        scene.resize(rect.width, rect.height);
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

        const onScroll = () => {
          cancelAnimationFrame(raf);
          raf = requestAnimationFrame(() => scene.setProgress(progressNow()));
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);

        const onPointer = (e: PointerEvent) => {
          if (e.pointerType !== "mouse") return;
          scene.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
        };
        const onLeave = () => scene.setPointer(0, 0);
        window.addEventListener("pointermove", onPointer, { passive: true });
        document.documentElement.addEventListener("pointerleave", onLeave);

        const focusFrom = (target: EventTarget | null) => {
          const el = (target as HTMLElement | null)?.closest?.<HTMLElement>("[data-node]");
          if (!el || !root.contains(el)) return scene.setFocus(null);
          const [kind, idx] = (el.dataset.node ?? "").split(":");
          scene.setFocus(kind === "p" ? "platform" : "vertical", Number(idx));
        };
        const onOver = (e: Event) => focusFrom(e.target);
        const onOut = (e: Event) => focusFrom((e as PointerEvent | FocusEvent).relatedTarget);
        root.addEventListener("pointerover", onOver);
        root.addEventListener("pointerout", onOut);
        root.addEventListener("focusin", onOver);
        root.addEventListener("focusout", onOut);

        cleanups.push(() => {
          ro.disconnect();
          io.disconnect();
          document.removeEventListener("visibilitychange", sync);
          window.removeEventListener("scroll", onScroll);
          window.removeEventListener("resize", onScroll);
          window.removeEventListener("pointermove", onPointer);
          document.documentElement.removeEventListener("pointerleave", onLeave);
          root.removeEventListener("pointerover", onOver);
          root.removeEventListener("pointerout", onOut);
          root.removeEventListener("focusin", onOver);
          root.removeEventListener("focusout", onOut);
        });
      })
      .catch(() => {
        /* chunk failed to load: the still poster stays */
      });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      cleanups.forEach((c) => c());
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [nodes, platformCount]);

  // Hover a node on the canvas: label it; click it: open its vertical (fine pointers only).
  function canvasPoint(e: React.PointerEvent | React.MouseEvent) {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -(((e.clientY - r.top) / r.height) * 2 - 1) };
  }
  function onCanvasMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const scene = sceneRef.current;
    if (!scene || e.pointerType !== "mouse") return;
    const { x, y } = canvasPoint(e);
    const i = scene.pick(x, y);
    e.currentTarget.style.cursor = i === null ? "" : "pointer";
    if (i === null) {
      if (tip) {
        setTip(null);
        scene.setFocus(null);
      }
      return;
    }
    const p = scene.project(i);
    scene.setFocus("vertical", i);
    setTip({ i, x: (p.x + 1) / 2, y: (1 - p.y) / 2 });
  }
  function onCanvasClick(e: React.MouseEvent<HTMLCanvasElement>) {
    const scene = sceneRef.current;
    if (!scene) return;
    const { x, y } = canvasPoint(e);
    const i = scene.pick(x, y);
    const node = i === null ? undefined : nodes[i];
    if (node) router.push(`/verticals/${node.key}`);
  }

  function togglePause() {
    const next = !paused;
    setPaused(next);
    sceneRef.current?.setPaused(next);
  }

  return (
    <div ref={rootRef} className="relative">
      <div className="container-brand lg:grid lg:grid-cols-12 lg:gap-x-6">
        <div
          ref={stageRef}
          className="journey-stage sticky top-16 z-10 -mx-[var(--margin)] h-[34svh] bg-ink/85 backdrop-blur-md md:top-[72px] lg:col-span-6 lg:col-start-7 lg:row-span-4 lg:row-start-1 lg:mx-0 lg:h-[calc(100svh-72px)] lg:self-start lg:bg-transparent"
        >
          <EcosystemPoster nodes={nodes} hidden={ready} />
          <canvas
            ref={canvasRef}
            aria-hidden
            onPointerMove={onCanvasMove}
            onPointerLeave={() => {
              setTip(null);
              sceneRef.current?.setFocus(null);
            }}
            onClick={onCanvasClick}
            className={`absolute inset-0 size-full transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
          />
          {tip && (
            <span
              aria-hidden
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+18px)] whitespace-nowrap rounded-full bg-ink px-3 py-1.5 text-caption font-bold text-white shadow-card"
              style={{ left: `${tip.x * 100}%`, top: `${tip.y * 100}%` }}
            >
              {nodes[tip.i]?.name} →
            </span>
          )}
          {canPause && (
            <button
              type="button"
              onClick={togglePause}
              aria-label={paused ? "Play the ecosystem animation" : "Pause the ecosystem animation"}
              aria-pressed={paused}
              className="absolute bottom-3 right-[var(--margin)] z-10 grid size-10 place-items-center rounded-full bg-surface-2 text-fg shadow-card ring-1 ring-line transition-colors hover:bg-surface-2 lg:right-3"
            >
              {paused ? <Play aria-hidden className="size-4" /> : <Pause aria-hidden className="size-4" />}
            </button>
          )}
          {/* Soft edge so chapter text slides under the stage cleanly on phones. */}
          <div aria-hidden className="pointer-events-none absolute inset-x-0 -bottom-6 h-6 bg-gradient-to-b from-ink/85 to-transparent lg:hidden" />
        </div>

        <div data-stage="0" className="lg:col-span-6 lg:col-start-1 lg:row-start-1 lg:flex lg:min-h-[calc(100svh-72px)] lg:items-center">
          {hero}
        </div>
        {children}
      </div>
    </div>
  );
}

/** Still poster: shown before the scene is ready, without WebGL, and without script. */
function EcosystemPoster({ nodes, hidden }: { nodes: JourneyNode[]; hidden: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="-200 -150 400 300"
      className={`absolute inset-0 size-full transition-opacity duration-700 ${hidden ? "opacity-0" : "opacity-100"}`}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <radialGradient id="poster-core" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#5E6CCE" />
          <stop offset="100%" stopColor="#232C71" />
        </radialGradient>
      </defs>
      {[78, 96, 114].map((r, k) => (
        <ellipse key={r} cx="0" cy="0" rx={r * 1.15} ry={r * 0.42} fill="none" stroke="#ADB4E6" strokeWidth="1" transform={`rotate(${[-14, 10, 28][k]})`} />
      ))}
      <circle r="44" fill="url(#poster-core)" />
      {nodes.map((n, i) => {
        const a = (i / nodes.length) * Math.PI * 2 + 0.4;
        const x = Math.cos(a) * 120;
        const y = Math.sin(a) * 50;
        return (
          <g key={n.key}>
            <path d={`M0 0 Q ${x / 2} ${y / 2 - 30} ${x} ${y}`} fill="none" stroke={n.color} strokeOpacity="0.5" />
            <circle cx={x} cy={y} r="9" fill={n.color} />
          </g>
        );
      })}
    </svg>
  );
}
