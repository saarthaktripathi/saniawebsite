import { toneScales } from "@/config/brand";
import type { VerticalKey } from "@/content/types";

/**
 * "Convergent Currents" (docs/generative-art.md): one seeded generative law per vertical.
 * Every sketch works in CSS pixels on a canvas the size of its box, grows over FRAMES frames and
 * then holds its finished picture. Colours come only from each vertical's brand tone scale.
 */

export const FRAMES = 210;

export type ArtContext = {
  g: CanvasRenderingContext2D;
  w: number;
  h: number;
  rand: () => number;
  noise: (x: number, y: number) => number;
  pal: Pal;
  /** Pointer in CSS px, or null when it is not over the art. */
  pointer: { x: number; y: number } | null;
};

/** Returns a per-frame step; `f` runs 0..FRAMES-1. */
export type Pal = readonly [string, string, string, string];
/** Palette entry by any index (wraps). */
const tone = (pal: Pal, i: number) => pal[(i & 3) as 0 | 1 | 2 | 3];

export type Sketch = (c: ArtContext) => (f: number) => void;

// ── Seeded randomness and noise ─────────────────────────────────────────────────────────────

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 2D gradient noise in roughly [-1, 1], permuted by the seeded generator. */
export function makeNoise(rand: () => number): (x: number, y: number) => number {
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const t = p[i]!;
    p[i] = p[j]!;
    p[j] = t;
  }
  const perm = new Uint8Array(512);
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255]!;
  const P = (i: number) => perm[i]!;
  const grad = (h: number, x: number, y: number) => {
    const a = (h / 256) * Math.PI * 2;
    return Math.cos(a) * x + Math.sin(a) * y;
  };
  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y) => {
    const xi = Math.floor(x) & 255;
    const yi = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = fade(xf);
    const v = fade(yf);
    const aa = P(P(xi) + yi);
    const ab = P(P(xi) + yi + 1);
    const ba = P(P(xi + 1) + yi);
    const bb = P(P(xi + 1) + yi + 1);
    const x1 = grad(aa, xf, yf) + u * (grad(ba, xf - 1, yf) - grad(aa, xf, yf));
    const x2 = grad(ab, xf, yf - 1) + u * (grad(bb, xf - 1, yf - 1) - grad(ab, xf, yf - 1));
    return (x1 + v * (x2 - x1)) * 1.4;
  };
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const ease = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

function alpha(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/** Push a point away from the pointer (radius in px). */
function repel(c: ArtContext, x: number, y: number, radius: number): [number, number] {
  if (!c.pointer) return [0, 0];
  const dx = x - c.pointer.x;
  const dy = y - c.pointer.y;
  const d2 = dx * dx + dy * dy;
  if (d2 > radius * radius || d2 < 1) return [0, 0];
  const d = Math.sqrt(d2);
  const k = (1 - d / radius) * 2.4;
  return [(dx / d) * k, (dy / d) * k];
}

// ── Talent Solutions: scattered strands converge into three lanes (sourcing → shortlists) ─────
const convergence: Sketch = (c) => {
  const { w, h, rand, noise, pal, g } = c;
  const lanes = [0.3, 0.52, 0.74].map((t) => t * h);
  const n = Math.round(Math.min(520, (w * h) / 260));
  const ps = Array.from({ length: n }, () => {
    const lane = Math.floor(rand() * 3);
    return { x: rand() * w * 0.42 - w * 0.06, y: rand() * h, lane, v: 0.75 + rand() * 0.7, alive: true };
  });
  const speed = w / 330;
  return (f) => {
    g.lineWidth = 0.9;
    for (const p of ps) {
      if (!p.alive) continue;
      const a = noise(p.x * 0.0055, p.y * 0.0055) * Math.PI * 0.85;
      let vx = (1.1 + Math.cos(a) * 0.7) * p.v * speed;
      let vy = Math.sin(a) * 1.3 * speed;
      const pull = smooth(0.3, 0.86, p.x / w);
      vy = vy * (1 - pull) + (lanes[p.lane]! - p.y) * 0.075 * pull;
      const [rx, ry] = repel(c, p.x, p.y, 70);
      vx += rx;
      vy += ry;
      g.strokeStyle = alpha(tone(pal, p.lane), 0.2 + 0.25 * pull);
      g.beginPath();
      g.moveTo(p.x, p.y);
      p.x += vx;
      p.y += vy;
      g.lineTo(p.x, p.y);
      g.stroke();
      if (p.x > w * 0.88) p.alive = false;
    }
    if (f === FRAMES - 1) {
      // Three shortlists: the lanes arrive at role cards.
      lanes.forEach((y, i) => {
        g.fillStyle = alpha(pal[3], 0.95);
        g.beginPath();
        g.roundRect(w * 0.885, y - h * 0.05, w * 0.075, h * 0.1, 6);
        g.fill();
        g.fillStyle = alpha(tone(pal, i), 0.9);
        g.fillRect(w * 0.9, y - h * 0.012, w * 0.045, 3);
      });
    }
  };
};

// ── One Day Hiring: shifts wind round a twenty-four-hour dial ─────────────────────────────────
const dayCycle: Sketch = (c) => {
  const { w, h, rand, noise, pal, g } = c;
  const cx = w * 0.5;
  const cy = h * 0.52;
  const R = Math.min(w, h) * 0.43;
  g.strokeStyle = alpha(pal[0], 0.55);
  g.lineWidth = 1.5;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 - Math.PI / 2;
    const r0 = i % 6 === 0 ? R * 0.9 : R * 0.95;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
    g.stroke();
  }
  const shifts = Array.from({ length: 34 }, (_, i) => {
    const band = i % 6;
    const start = Math.floor(rand() * 24);
    const hours = 4 + Math.floor(rand() * 7);
    return { r: R * (0.3 + band * 0.1) + rand() * 6, a0: (start / 24) * Math.PI * 2 - Math.PI / 2, len: (hours / 24) * Math.PI * 2, col: tone(pal, band % 3), seed: rand() * 10 };
  });
  return (f) => {
    const t0 = f / FRAMES;
    const t1 = (f + 1) / FRAMES;
    g.lineCap = "round";
    for (const s of shifts) {
      const a0 = s.a0 + s.len * ease(t0);
      const a1 = s.a0 + s.len * ease(t1);
      const wob = noise(s.seed, f * 0.02) * 3;
      let [rx] = repel(c, cx + Math.cos(a1) * s.r, cy + Math.sin(a1) * s.r, 60);
      rx = Math.abs(rx) * 3;
      g.strokeStyle = alpha(s.col, 0.85);
      g.lineWidth = 3.2;
      g.beginPath();
      g.arc(cx, cy, s.r + wob + rx, a0, a1 + 0.002);
      g.stroke();
    }
    if (f === FRAMES - 1) {
      g.fillStyle = pal[0];
      g.beginPath();
      g.arc(cx, cy, 5, 0, Math.PI * 2);
      g.fill();
    }
  };
};

// ── Payroll Solutions: twelve rows, twelve months, order shown by how little it wavers ───────
const ledger: Sketch = (c) => {
  const { w, h, noise, pal, g, rand } = c;
  const rows = 12;
  const top = h * 0.12;
  const gap = (h * 0.76) / (rows - 1);
  const x0 = w * 0.08;
  const x1 = w * 0.78;
  g.strokeStyle = alpha(pal[3], 0.18);
  g.lineWidth = 1;
  for (let k = 0; k <= 4; k++) {
    const x = x0 + ((x1 - x0) * k) / 4;
    g.beginPath();
    g.moveTo(x, top - 10);
    g.lineTo(x, top + gap * (rows - 1) + 10);
    g.stroke();
  }
  const totals = Array.from({ length: rows }, () => 0.35 + rand() * 0.65);
  const y = (i: number, x: number) => top + i * gap + noise(x * 0.012, i * 3.1) * gap * 0.16;
  return (f) => {
    const a = x0 + (x1 - x0) * ease(f / FRAMES);
    const b = x0 + (x1 - x0) * ease((f + 1) / FRAMES);
    for (let i = 0; i < rows; i++) {
      g.strokeStyle = alpha(tone(pal, i % 2), 0.95);
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(a, y(i, a));
      g.lineTo(b, y(i, b));
      g.stroke();
      // Monthly totals fill in at the end of each row.
      const tf = smooth(0.7, 1, f / FRAMES);
      if (tf > 0) {
        g.fillStyle = alpha(pal[2], 0.9);
        g.fillRect(x1 + w * 0.04, top + i * gap - 3, (w * 0.14) * totals[i]! * tf, 6);
      }
    }
  };
};

// ── Global Placements: great-circle arcs lift off a dotted sphere from one origin ────────────
const routes: Sketch = (c) => {
  const { w, h, rand, pal, g } = c;
  const cx = w * 0.44;
  const cy = h * 0.54;
  const r = Math.min(w, h) * 0.38;
  const rot = (-96 * Math.PI) / 180;
  const tilt = (-14 * Math.PI) / 180;
  const proj = (lat: number, lon: number) => {
    const la = (lat * Math.PI) / 180;
    const lo = (lon * Math.PI) / 180 + rot;
    let x = Math.cos(la) * Math.sin(lo);
    let y = -Math.sin(la);
    let z = Math.cos(la) * Math.cos(lo);
    const y2 = y * Math.cos(tilt) - z * Math.sin(tilt);
    z = y * Math.sin(tilt) + z * Math.cos(tilt);
    y = y2;
    x = cx + x * r;
    return { x, y: cy + y * r, z };
  };
  const dots: { x: number; y: number; z: number }[] = [];
  for (let lat = -75; lat <= 75; lat += 7.5) for (let lon = -180; lon < 180; lon += 7.5) dots.push(proj(lat, lon));
  const origin = proj(21, 78);
  const dests = Array.from({ length: 7 }, (_, i) => {
    const lat = -30 + rand() * 85;
    const lon = 78 + (i % 2 ? 1 : -1) * (22 + rand() * 48);
    return proj(lat, lon);
  });
  const draw = (f: number) => {
    g.clearRect(0, 0, w, h);
    for (const d of dots) {
      if (d.z < 0) continue;
      g.fillStyle = alpha(pal[2], 0.25 + 0.6 * d.z);
      g.beginPath();
      g.arc(d.x, d.y, 1.3, 0, Math.PI * 2);
      g.fill();
    }
    dests.forEach((d, i) => {
      const t = ease((f / FRAMES - i * 0.06) * 1.7);
      if (t <= 0) return;
      const mx = (origin.x + d.x) / 2;
      const my = (origin.y + d.y) / 2;
      const nx = mx - cx;
      const ny = my - cy;
      const len = Math.hypot(nx, ny) || 1;
      const lift = r * 0.42 + Math.hypot(d.x - origin.x, d.y - origin.y) * 0.25;
      const qx = mx + (nx / len) * lift;
      const qy = my + (ny / len) * lift - lift * 0.3;
      g.strokeStyle = alpha(tone(pal, i % 2), 0.95);
      g.lineWidth = 2;
      g.beginPath();
      const steps = 40;
      for (let k = 0; k <= steps * t; k++) {
        const s = k / steps;
        const x = (1 - s) * (1 - s) * origin.x + 2 * (1 - s) * s * qx + s * s * d.x;
        const y = (1 - s) * (1 - s) * origin.y + 2 * (1 - s) * s * qy + s * s * d.y;
        if (k === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
      if (t >= 1) {
        g.strokeStyle = alpha(pal[3], 0.9);
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(d.x, d.y, 5, 0, Math.PI * 2);
        g.stroke();
      }
    });
    g.fillStyle = pal[3];
    g.beginPath();
    g.arc(origin.x, origin.y, 5.5, 0, Math.PI * 2);
    g.fill();
  };
  return draw;
};

// ── Educational Services: a branching structure on golden-ratio angles; every tip a learner ──
const branches: Sketch = (c) => {
  const { w, h, rand, noise, pal, g } = c;
  type Seg = { x: number; y: number; a: number; len: number; d: number };
  const segs: Seg[] = [];
  const maxD = 7;
  const grow = (x: number, y: number, a: number, len: number, d: number) => {
    segs.push({ x, y, a, len, d });
    if (d >= maxD) return;
    const ex = x + Math.cos(a) * len;
    const ey = y + Math.sin(a) * len;
    const spread = 0.5 + noise(x * 0.01, y * 0.01) * 0.14;
    const kids = d > 1 && rand() < 0.22 ? 3 : 2;
    for (let k = 0; k < kids; k++) {
      const off = kids === 2 ? (k ? spread : -spread) : (k - 1) * spread;
      grow(ex, ey, a + off + (rand() - 0.5) * 0.16, len * (0.618 + rand() * 0.1), d + 1);
    }
  };
  grow(w * 0.5, h * 0.98, -Math.PI / 2, h * 0.27, 0);
  return (f) => {
    g.clearRect(0, 0, w, h);
    const p = (f + 1) / FRAMES;
    g.lineCap = "round";
    for (const s of segs) {
      const local = clamp01(p * (maxD + 1.5) - s.d);
      if (local <= 0) continue;
      const k = ease(local);
      g.strokeStyle = alpha(pal[s.d < 3 ? 2 : 1], 0.9);
      g.lineWidth = Math.max(0.8, 5.5 * Math.pow(0.68, s.d));
      g.beginPath();
      g.moveTo(s.x, s.y);
      g.lineTo(s.x + Math.cos(s.a) * s.len * k, s.y + Math.sin(s.a) * s.len * k);
      g.stroke();
      if (s.d === maxD && local >= 1) {
        g.fillStyle = pal[(Math.round(s.x + s.y) % 2) ? 0 : 3];
        g.beginPath();
        g.arc(s.x + Math.cos(s.a) * s.len, s.y + Math.sin(s.a) * s.len, 2.6, 0, Math.PI * 2);
        g.fill();
      }
    }
  };
};

// ── Skill Academy: circles grow until they meet; skills accrete into a body of craft ─────────
const accretion: Sketch = (c) => {
  const { w, h, rand, pal, g } = c;
  type C = { x: number; y: number; r: number; growing: boolean };
  const cs: C[] = [];
  const maxR = Math.min(w, h) * 0.13;
  const fits = (x: number, y: number, r: number, self?: C) => {
    if (x - r < 14 || y - r < 14 || x + r > w - 14 || y + r > h - 14) return false;
    for (const o of cs) {
      if (o === self) continue;
      if (Math.hypot(o.x - x, o.y - y) < o.r + r + 2) return false;
    }
    return true;
  };
  return (f) => {
    const tries = f < FRAMES * 0.8 ? 4 : 0;
    for (let k = 0; k < tries; k++) {
      const x = rand() * w;
      const y = rand() * h;
      if (fits(x, y, 2)) cs.push({ x, y, r: 2, growing: true });
    }
    for (const o of cs) {
      if (!o.growing) continue;
      if (o.r < maxR && fits(o.x, o.y, o.r + 0.9, o)) o.r += 0.9;
      else o.growing = false;
    }
    g.clearRect(0, 0, w, h);
    for (const o of cs) {
      const big = o.r / maxR;
      g.fillStyle = alpha(big > 0.6 ? pal[0] : big > 0.3 ? pal[1] : pal[2], 0.95);
      g.beginPath();
      g.arc(o.x, o.y, o.r, 0, Math.PI * 2);
      g.fill();
      if (o.r > 10) {
        g.strokeStyle = alpha(pal[3], 0.85);
        g.lineWidth = 1.5;
        g.beginPath();
        g.arc(o.x, o.y, o.r * 0.55, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, big + 0.2));
        g.stroke();
      }
    }
  };
};

// ── Job Mitra: towns scattered on a grid, each finding its nearest hub ───────────────────────
const network: Sketch = (c) => {
  const { w, h, rand, pal, g } = c;
  const cols = 9;
  const rows = 6;
  const towns: { x: number; y: number }[] = [];
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      if (rand() < 0.18) continue;
      towns.push({ x: ((i + 0.5 + (rand() - 0.5) * 0.8) / cols) * w, y: ((j + 0.5 + (rand() - 0.5) * 0.8) / rows) * h });
    }
  // Hubs by farthest-point sampling, so they spread across the region.
  // Hubs sit inside the region, never on its rim.
  const inner = towns.filter((t) => t.x > w * 0.16 && t.x < w * 0.84 && t.y > h * 0.18 && t.y < h * 0.82);
  const hubs = [inner[Math.floor(rand() * inner.length)]!];
  while (hubs.length < 4) {
    let best = inner[0]!;
    let bestD = -1;
    for (const t of inner) {
      const d = Math.min(...hubs.map((hb) => Math.hypot(hb.x - t.x, hb.y - t.y)));
      if (d > bestD) {
        bestD = d;
        best = t;
      }
    }
    hubs.push(best);
  }
  const links = towns
    .filter((t) => !hubs.includes(t))
    .map((t) => {
      let hub = hubs[0]!;
      let d = Infinity;
      for (const hb of hubs) {
        const dd = Math.hypot(hb.x - t.x, hb.y - t.y);
        if (dd < d) {
          d = dd;
          hub = hb;
        }
      }
      return { t, hub, d };
    });
  const maxD = Math.max(...links.map((l) => l.d));
  return (f) => {
    g.clearRect(0, 0, w, h);
    const p = (f + 1) / FRAMES;
    for (const l of links) {
      const k = ease((p - (l.d / maxD) * 0.5) * 2.2);
      if (k <= 0) continue;
      g.strokeStyle = alpha(pal[0], 0.75);
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(l.hub.x, l.hub.y);
      g.lineTo(l.hub.x + (l.t.x - l.hub.x) * k, l.hub.y + (l.t.y - l.hub.y) * k);
      g.stroke();
      g.fillStyle = alpha(pal[1], k);
      g.beginPath();
      g.arc(l.t.x, l.t.y, 3.2, 0, Math.PI * 2);
      g.fill();
    }
    hubs.forEach((hb, i) => {
      const k = ease(p * 3 - i * 0.2);
      g.fillStyle = pal[3];
      g.beginPath();
      g.arc(hb.x, hb.y, 7 * k, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = alpha(pal[3], 0.5 * k);
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(hb.x, hb.y, 15 * k, 0, Math.PI * 2);
      g.stroke();
    });
  };
};

const s = toneScales;

/** Per vertical: its law, its seed, and four strokes from its own tone scale for its brand ground. */
export const VERTICAL_ART: Record<VerticalKey, { sketch: Sketch; seed: number; pal: Pal }> = {
  "talent-solutions": { sketch: convergence, seed: 1101, pal: [s.sapphire[7], s.sapphire[6], s.sapphire[5], s.sapphire[8]] },
  "one-day-hiring": { sketch: dayCycle, seed: 2402, pal: [s.atlantis[1], s.atlantis[2], s.atlantis[3], s.atlantis[0]] },
  "payroll-solutions": { sketch: ledger, seed: 1203, pal: [s.jewel[6], s.jewel[5], s.jewel[7], s.jewel[7]] },
  "global-placements": { sketch: routes, seed: 7804, pal: [s.mountainMeadow[0], s.mountainMeadow[1], s.mountainMeadow[7], s.mountainMeadow[7]] },
  "educational-services": { sketch: branches, seed: 6185, pal: [s.sapphire[8], s.sapphire[7], s.sapphire[6], s.sapphire[5]] },
  "skill-academy": { sketch: accretion, seed: 3306, pal: [s.flamingo[2], s.flamingo[3], s.flamingo[7], s.flamingo[7]] },
  "job-mitra": { sketch: network, seed: 9007, pal: [s.scampi[7], s.scampi[6], s.scampi[1], s.scampi[7]] },
};
