import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { PartnerKey, PlatformKey } from "@/content/types";

/**
 * Procedural hero models for the partnership and platform pages. Each builder returns a group
 * centred on the origin, the radius the camera must keep in frame, and a per-frame update. All
 * colours are brand tones (config/brand.ts); no model files are downloaded.
 */

export type ModelVariant = PartnerKey | PlatformKey;

export type Built = {
  group: THREE.Group;
  /** Radius of the model's footprint the camera keeps in frame. */
  fit: number;
  /** Per frame: seconds since start, delta, and entrance progress 0..1. */
  update: (t: number, dt: number, enter: number) => void;
};

// Brand tones (config/brand.ts toneScales).
const C = {
  royal: "#2E3A97",
  royal500: "#3A4AC0",
  royal400: "#5E6CCE",
  royal300: "#868FDA",
  royal200: "#ADB4E6",
  sapphire50: "#FBFBFE",
  sapphire900: "#0B0E23",
  sapphire800: "#171D4A",
  sapphire700: "#232C71",
  athens: "#F0F0F2",
  meadow: "#19B194",
  meadowLight: "#79ECD6",
  atlantis: "#B7D437",
  atlantisLight: "#D5E689",
  flamingo: "#ED5735",
  flamingoLight: "#F5A593",
  jewel: "#1EAE59",
  jewelLight: "#A8F0C5",
  scampi: "#5358A6",
  scampiLight: "#B8BADB",
};

const TAU = Math.PI * 2;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);

function phys(color: string, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, metalness: 0.1, clearcoat: 0.8, clearcoatRoughness: 0.25, ...o });
}

function glow(color: string, opacity = 1) {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
}

/** A canvas-drawn texture for screens, facades and panels (abstract UI only, no words). */
function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) {
  g.fillStyle = fill;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}

/** Small spheres that travel along a set of curves, one per curve. */
function pulses(curves: THREE.Curve<THREE.Vector3>[], color: string, size = 0.045) {
  const geo = new THREE.SphereGeometry(size, 12, 8);
  const mat = glow(color);
  const meshes = curves.map(() => new THREE.Mesh(geo, mat));
  return {
    meshes,
    update(t: number, speed = 0.35, visible = 1) {
      meshes.forEach((m, i) => {
        const u = (t * speed + i / meshes.length) % 1;
        m.position.copy(curves[i]!.getPointAt(u));
        m.scale.setScalar(Math.max(0.0001, Math.sin(u * Math.PI) * visible));
      });
    },
  };
}

function latLon(lat: number, lon: number, r: number) {
  const la = THREE.MathUtils.degToRad(lat);
  const lo = THREE.MathUtils.degToRad(lon);
  return new THREE.Vector3(Math.cos(la) * Math.sin(lo) * r, Math.sin(la) * r, Math.cos(la) * Math.cos(lo) * r);
}

// ── International: a dotted globe with great-circle routes out of India ─────────────────────
function international(): Built {
  const group = new THREE.Group();
  const R = 1.55;
  const globe = new THREE.Group();
  group.add(globe);

  globe.add(new THREE.Mesh(new THREE.SphereGeometry(R, 64, 48), phys(C.sapphire800, { roughness: 0.8, metalness: 0, clearcoat: 0.15, clearcoatRoughness: 0.6 })));
  // Faint graticule: latitude rings and meridians.
  const grat: number[] = [];
  for (let lat = -60; lat <= 60; lat += 30) {
    for (let i = 0; i < 96; i++) {
      const p0 = latLon(lat, (i / 96) * 360, R + 0.004);
      const p1 = latLon(lat, ((i + 1) / 96) * 360, R + 0.004);
      grat.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
    }
  }
  for (let lon = 0; lon < 360; lon += 30) {
    for (let i = 0; i < 48; i++) {
      const p0 = latLon(-90 + (i / 48) * 180, lon, R + 0.004);
      const p1 = latLon(-90 + ((i + 1) / 48) * 180, lon, R + 0.004);
      grat.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
    }
  }
  const gratGeo = new THREE.BufferGeometry();
  gratGeo.setAttribute("position", new THREE.Float32BufferAttribute(grat, 3));
  globe.add(new THREE.LineSegments(gratGeo, new THREE.LineBasicMaterial({ color: C.royal400, transparent: true, opacity: 0.35 })));

  // Fibonacci-sphere dots read as a data globe without implying exact coastlines.
  const n = 1600;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = i * 2.399963;
    pos.set([Math.cos(th) * r * (R + 0.012), y * (R + 0.012), Math.sin(th) * r * (R + 0.012)], i * 3);
  }
  const dotsGeo = new THREE.BufferGeometry();
  dotsGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  globe.add(new THREE.Points(dotsGeo, new THREE.PointsMaterial({ color: C.royal200, size: 0.022, transparent: true, opacity: 0.55 })));

  // Atmosphere rim.
  const rim = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(C.royal400) } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uColor; varying vec3 vN; varying vec3 vV;
      void main(){ float f = pow(1. - max(dot(vN, vV), 0.), 3.); gl_FragColor = vec4(uColor, f*0.9);
      #include <colorspace_fragment>
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  globe.add(new THREE.Mesh(new THREE.SphereGeometry(R * 1.12, 48, 32), rim));

  const origin = latLon(21, 78, R);
  const dests: [number, number][] = [
    [25, 55],
    [51, 0],
    [1, 104],
    [35, 139],
    [-33, 151],
    [43, -79],
    [50, 9],
    [-26, 28],
  ];
  const colors = [C.meadowLight, C.atlantis, C.meadow, C.royal200];
  const arcs: { mesh: THREE.Mesh; curve: THREE.CatmullRomCurve3; total: number; delay: number }[] = [];
  dests.forEach(([lat, lon], i) => {
    const to = latLon(lat, lon, R);
    const a = origin.clone().normalize();
    const b = to.clone().normalize();
    const angle = a.angleTo(b);
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 40; k++) {
      const u = k / 40;
      const v = new THREE.Vector3().copy(a).lerp(b, u).normalize();
      // Slerp-like path lifted off the surface in proportion to the distance.
      const q = new THREE.Quaternion().setFromUnitVectors(a, b);
      const s = new THREE.Quaternion().slerpQuaternions(new THREE.Quaternion(), q, u);
      v.copy(a).applyQuaternion(s);
      pts.push(v.multiplyScalar(R + Math.sin(u * Math.PI) * Math.min(angle * 0.24, 0.42) + 0.01));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, 80, 0.016, 6, false);
    const mesh = new THREE.Mesh(geo, glow(colors[i % colors.length]!, 0.95));
    geo.setDrawRange(0, 0);
    globe.add(mesh);
    arcs.push({ mesh, curve, total: geo.index!.count, delay: i * 0.09 });

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.008, 8, 24), glow(colors[i % colors.length]!));
    ring.position.copy(to.clone().multiplyScalar(1.004));
    ring.lookAt(to.clone().multiplyScalar(2));
    globe.add(ring);
  });

  const originDot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), glow(C.atlantis));
  originDot.position.copy(origin);
  globe.add(originDot);
  const originRing = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.085, 32), glow(C.atlantis, 0.8));
  originRing.position.copy(origin.clone().multiplyScalar(1.003));
  originRing.lookAt(origin.clone().multiplyScalar(2));
  globe.add(originRing);

  const travellers = pulses(
    arcs.map((a) => a.curve),
    C.athens,
    0.03,
  );
  travellers.meshes.forEach((m) => globe.add(m));

  // India faces the camera, turned slightly left of centre so westward and eastward routes both show.
  const base = -THREE.MathUtils.degToRad(78) - 0.75;
  globe.rotation.set(0.5, base, 0);

  return {
    group,
    fit: R * 1.25,
    update(t, _dt, enter) {
      globe.rotation.y = base + Math.sin(t * 0.18) * 0.3;
      arcs.forEach((a) => {
        const k = easeOut((enter * 1.6 - a.delay) * 1.4);
        a.mesh.geometry.setDrawRange(0, Math.floor((a.total * k) / 3) * 3);
      });
      travellers.update(t, 0.28, clamp01(enter * 2 - 1));
      const p = 1 + ((t * 0.8) % 1) * 1.8;
      originRing.scale.setScalar(p);
      (originRing.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - ((t * 0.8) % 1));
    },
  };
}

// ── Corporate: a cluster of office towers with lit windows ──────────────────────────────────
function corporate(): Built {
  const group = new THREE.Group();
  const facade = (lit: string) =>
    canvasTexture(128, 256, (g, w, h) => {
      g.fillStyle = C.sapphire800;
      g.fillRect(0, 0, w, h);
      let s = 7;
      const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
      for (let y = 10; y < h - 6; y += 18) {
        for (let x = 8; x < w - 8; x += 20) {
          const on = rnd() > 0.45;
          g.fillStyle = on ? lit : C.sapphire700;
          g.fillRect(x, y, 12, 10);
        }
      }
    });
  const texA = facade(C.athens);
  const texB = facade(C.atlantisLight);
  const plate = new THREE.Mesh(new RoundedBoxGeometry(4.2, 0.18, 3.2, 3, 0.08), phys(C.sapphire700, { roughness: 0.6 }));
  plate.position.y = -0.09;
  group.add(plate);

  const towers: { mesh: THREE.Mesh; h: number; delay: number }[] = [];
  const layout: [number, number, number, number, number][] = [
    // x, z, width, depth, height
    [0, 0, 0.9, 0.9, 3.1],
    [-1.15, 0.35, 0.75, 0.75, 2.1],
    [1.1, -0.3, 0.8, 0.8, 2.5],
    [-0.6, -0.95, 0.65, 0.65, 1.6],
    [0.75, 0.95, 0.7, 0.6, 1.35],
    [-1.55, -0.65, 0.55, 0.55, 1.15],
    [1.6, 0.75, 0.5, 0.5, 0.95],
  ];
  layout.forEach(([x, z, w, d, h], i) => {
    const tex = (i % 2 ? texB : texA).clone();
    tex.needsUpdate = true;
    tex.repeat.set(w * 1.2, h * 0.55);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const mat =
      i === 0
        ? phys(C.royal, { roughness: 0.12, metalness: 0.3, clearcoat: 1, emissive: C.royal300, emissiveIntensity: 0.12 })
        : new THREE.MeshPhysicalMaterial({ color: "#ffffff", map: tex, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.55, roughness: 0.4, clearcoat: 0.6 });
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.04), mat);
    mesh.position.set(x, h / 2, z);
    group.add(mesh);
    towers.push({ mesh, h, delay: i * 0.08 });
    if (i === 0) {
      // Glass tower: thin window bands in light.
      for (let y = 0.3; y < h - 0.1; y += 0.28) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.01, 0.025, d + 0.01), glow(C.royal200, 0.55));
        band.position.y = y - h / 2;
        mesh.add(band);
      }
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 8), phys(C.athens));
      spire.position.y = h / 2 + 0.3;
      mesh.add(spire);
    }
  });
  group.position.y = -1.3;
  return {
    group,
    fit: 2.6,
    update(_t, _dt, enter) {
      towers.forEach((tw) => {
        const k = Math.max(0.0001, easeOut((enter - tw.delay) * 1.6));
        tw.mesh.scale.y = k;
        tw.mesh.position.y = (tw.h * k) / 2;
      });
    },
  };
}

// ── Educational institutions: a graduation cap over a stack of books ────────────────────────
function educational(): Built {
  const group = new THREE.Group();
  const books: THREE.Group[] = [];
  const specs: [string, number, number, number][] = [
    // cover colour, width, height, rotation
    [C.royal, 2.6, 0.38, 0.06],
    [C.meadow, 2.4, 0.34, -0.12],
    [C.flamingo, 2.2, 0.3, 0.18],
  ];
  let y = 0;
  specs.forEach(([color, w, h, rot]) => {
    const book = new THREE.Group();
    const cover = new THREE.Mesh(new RoundedBoxGeometry(w, h, 1.7, 2, 0.04), phys(color, { roughness: 0.45 }));
    const pages = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, h - 0.08, 1.62), phys(C.athens, { roughness: 0.8, clearcoat: 0 }));
    pages.position.x = 0.05;
    book.add(cover, pages);
    // Spine band.
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.05, h + 0.002, 1.71), phys(C.atlantis, { roughness: 0.4 }));
    band.position.x = -w / 2 + 0.25;
    book.add(band);
    book.position.y = y + h / 2;
    book.rotation.y = rot;
    y += h;
    group.add(book);
    books.push(book);
  });

  const cap = new THREE.Group();
  const board = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.07, 1.9, 2, 0.02), phys(C.sapphire800, { roughness: 0.5 }));
  board.rotation.y = Math.PI / 4;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.42, 32), phys(C.sapphire800, { roughness: 0.55 }));
  crown.position.y = -0.24;
  const button = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), phys(C.atlantis));
  button.position.y = 0.06;
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.95, 8), phys(C.atlantis));
  cord.position.set(0.48, -0.36, 0.48);
  cord.rotation.z = 0.08;
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 12), phys(C.atlantis));
  tassel.position.set(0.5, -0.86, 0.5);
  cap.add(board, crown, button, cord, tassel);
  cap.position.y = y + 0.75;
  cap.rotation.x = 0.12;
  group.add(cap);

  group.position.y = -1.1;
  return {
    group,
    fit: 2.1,
    update(t, _dt, enter) {
      books.forEach((b, i) => {
        const k = easeOut((enter - i * 0.1) * 1.8);
        b.scale.setScalar(Math.max(0.0001, k));
      });
      const k = easeOut((enter - 0.3) * 1.6);
      cap.position.y = y + 0.75 + (1 - k) * 1.6 + Math.sin(t * 1.4) * 0.07;
      cap.rotation.y = t * 0.25;
      cap.scale.setScalar(Math.max(0.0001, k));
    },
  };
}

// ── Training institutes: three interlocking gears ───────────────────────────────────────────
function gearGeometry(radius: number, teeth: number, depth: number) {
  const shape = new THREE.Shape();
  const inner = radius * 0.84;
  const steps = teeth * 4;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * TAU;
    const phase = i % 4;
    const r = phase === 1 || phase === 2 ? radius : inner;
    const x = Math.cos(a) * r;
    const yv = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, yv);
    else shape.lineTo(x, yv);
  }
  const hole = new THREE.Path();
  hole.absarc(0, 0, radius * 0.28, 0, TAU, true);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 4 });
  geo.center();
  return geo;
}

function training(): Built {
  const group = new THREE.Group();
  const specs: { r: number; teeth: number; color: string; x: number; y: number; z: number; dir: number }[] = [
    { r: 1.25, teeth: 16, color: C.flamingo, x: -0.55, y: 0.15, z: 0, dir: 1 },
    { r: 0.78, teeth: 10, color: C.royal400, x: 1.38, y: 0.55, z: 0.1, dir: -1 },
    { r: 0.62, teeth: 8, color: C.athens, x: 0.62, y: -1.28, z: -0.1, dir: -1 },
  ];
  const gears = specs.map((s) => {
    const mesh = new THREE.Mesh(gearGeometry(s.r, s.teeth, 0.32), phys(s.color, { metalness: s.color === C.athens ? 0.6 : 0.2, roughness: 0.3 }));
    mesh.position.set(s.x, s.y, s.z);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(s.r * 0.22, s.r * 0.22, 0.46, 24), phys(C.sapphire800));
    hub.rotation.x = Math.PI / 2;
    mesh.add(hub);
    group.add(mesh);
    return { mesh, ...s };
  });
  group.rotation.set(-0.35, 0.35, 0);
  return {
    group,
    fit: 2.3,
    update(t, _dt, enter) {
      const base = t * 0.5;
      // Angular speed scales inversely with tooth count so the teeth stay meshed.
      gears.forEach((g, i) => {
        g.mesh.rotation.z = (g.dir * base * 16) / g.teeth + (i === 1 ? 0.15 : 0);
        g.mesh.scale.setScalar(Math.max(0.0001, easeOut((enter - i * 0.1) * 1.8)));
      });
    },
  };
}

// ── Job Mitra franchise: a map tile with location pins linked to a hub ──────────────────────
function pinGeometry() {
  // Teardrop profile: most of a circle on top, then a straight taper to the tip on the ground.
  const pts: THREE.Vector2[] = [];
  const r = 0.16;
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * Math.PI * 0.75;
    pts.push(new THREE.Vector2(Math.sin(a) * r, 0.42 + Math.cos(a) * r));
  }
  pts.push(new THREE.Vector2(0.001, 0));
  return new THREE.LatheGeometry(pts, 24);
}

function jobMitra(): Built {
  const group = new THREE.Group();
  const tile = new THREE.Mesh(new RoundedBoxGeometry(4, 0.22, 3, 3, 0.1), phys(C.sapphire800, { roughness: 0.6 }));
  tile.position.y = -0.11;
  group.add(tile);
  // Street grid.
  const lines: number[] = [];
  for (let x = -1.8; x <= 1.81; x += 0.45) lines.push(x, 0.005, -1.35, x + 0.12, 0.005, 1.35);
  for (let z = -1.35; z <= 1.36; z += 0.45) lines.push(-1.8, 0.005, z, 1.8, 0.005, z - 0.08);
  const gridGeo = new THREE.BufferGeometry();
  gridGeo.setAttribute("position", new THREE.Float32BufferAttribute(lines, 3));
  group.add(new THREE.LineSegments(gridGeo, new THREE.LineBasicMaterial({ color: C.scampi, transparent: true, opacity: 0.7 })));

  const pinGeo = pinGeometry();
  const hub = new THREE.Vector3(0.1, 0, 0.05);
  const spots: [number, number, string][] = [
    [-1.4, -0.9, C.scampiLight],
    [-1.25, 0.8, C.meadow],
    [1.45, -0.8, C.atlantis],
    [1.3, 0.9, C.flamingo],
    [-0.35, -1.1, C.royal200],
    [0.6, 1.05, C.scampiLight],
  ];
  const pins: { mesh: THREE.Mesh; delay: number }[] = [];
  const curves: THREE.Curve<THREE.Vector3>[] = [];
  spots.forEach(([x, z, color], i) => {
    const mesh = new THREE.Mesh(pinGeo, phys(color));
    mesh.position.set(x, 0, z);
    mesh.scale.setScalar(1.3);
    group.add(mesh);
    pins.push({ mesh, delay: 0.15 + i * 0.07 });
    const from = new THREE.Vector3(x, 0.03, z);
    const mid = from.clone().lerp(hub, 0.5);
    mid.y = 0.55;
    const curve = new THREE.QuadraticBezierCurve3(from, mid, hub.clone().setY(0.03));
    curves.push(curve);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.012, 6, false), glow(C.scampiLight, 0.7)));
  });
  const hubPin = new THREE.Mesh(pinGeo, phys(C.scampi, { emissive: C.scampi, emissiveIntensity: 0.2 }));
  hubPin.position.copy(hub);
  hubPin.scale.setScalar(2.2);
  group.add(hubPin);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.34, 48), glow(C.scampiLight, 0.7));
  ring.rotation.x = -Math.PI / 2;
  ring.position.copy(hub).setY(0.012);
  group.add(ring);
  const travellers = pulses(curves, C.athens, 0.04);
  travellers.meshes.forEach((m) => group.add(m));
  group.rotation.x = 0.62;
  group.position.y = -0.2;
  return {
    group,
    fit: 2.15,
    update(t, _dt, enter) {
      pins.forEach((p) => {
        const k = easeOut((enter - p.delay) * 2);
        p.mesh.position.y = (1 - k) * 1.5;
        p.mesh.visible = k > 0.01;
      });
      hubPin.position.y = hub.y + Math.sin(t * 2) * 0.05;
      const r = (t * 0.6) % 1;
      ring.scale.setScalar(1 + r * 2.2);
      (ring.material as THREE.MeshBasicMaterial).opacity = 0.7 * (1 - r);
      travellers.update(t, 0.4, clamp01(enter * 2 - 1));
    },
  };
}

// ── Recruitment: people tokens on a network, linking into a central role card ───────────────
function person(color: string) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.22, 6, 16), phys(color));
  body.position.y = 0.28;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 16), phys(C.athens, { roughness: 0.4 }));
  head.position.y = 0.68;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.06, 32), phys(C.sapphire700, { roughness: 0.5 }));
  g.add(base, body, head);
  return g;
}

function recruitment(): Built {
  const group = new THREE.Group();
  const card = new THREE.Group();
  const cardTex = canvasTexture(512, 320, (g, w, h) => {
    roundRect(g, 0, 0, w, h, 36, C.sapphire50);
    g.fillStyle = C.royal;
    g.beginPath();
    g.arc(86, 92, 46, 0, TAU);
    g.fill();
    roundRect(g, 160, 62, 260, 26, 13, C.royal);
    roundRect(g, 160, 104, 180, 20, 10, C.royal200);
    [170, 212, 254].forEach((y, i) => roundRect(g, 40, y, [420, 360, 300][i]!, 18, 9, C.royal200));
  });
  const face = new THREE.Mesh(new RoundedBoxGeometry(1.7, 1.06, 0.08, 3, 0.06), [
    phys(C.athens),
    phys(C.athens),
    phys(C.athens),
    phys(C.athens),
    new THREE.MeshPhysicalMaterial({ map: cardTex, roughness: 0.4, clearcoat: 0.6 }),
    phys(C.athens),
  ]);
  card.add(face);
  card.position.y = 0.9;
  group.add(card);

  const colors = [C.royal400, C.meadow, C.flamingo, C.atlantis, C.scampi, C.jewel, C.royal300];
  const tokens: { g: THREE.Group; delay: number }[] = [];
  const curves: THREE.Curve<THREE.Vector3>[] = [];
  colors.forEach((c, i) => {
    const a = (i / colors.length) * TAU + 0.3;
    const p = person(c);
    p.position.set(Math.cos(a) * 2.1, -0.6, Math.sin(a) * 1.3);
    group.add(p);
    tokens.push({ g: p, delay: 0.1 + i * 0.06 });
    const from = p.position.clone().add(new THREE.Vector3(0, 0.7, 0));
    const to = new THREE.Vector3(0, 0.55, 0);
    const mid = from.clone().lerp(to, 0.5).add(new THREE.Vector3(0, 0.5, 0));
    const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
    curves.push(curve);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.01, 6, false), glow(C.royal200, 0.5)));
  });
  const travellers = pulses(curves, C.atlantisLight, 0.04);
  travellers.meshes.forEach((m) => group.add(m));
  group.position.y = -0.2;
  group.rotation.x = 0.22;
  return {
    group,
    fit: 2.05,
    update(t, _dt, enter) {
      const active = Math.floor(t / 1.6) % tokens.length;
      tokens.forEach((tk, i) => {
        const k = easeOut((enter - tk.delay) * 2);
        tk.g.scale.setScalar(Math.max(0.0001, k * 1.3));
        const lift = i === active ? 0.18 : 0;
        tk.g.position.y += (-0.6 + lift - tk.g.position.y) * 0.1;
      });
      card.rotation.y = Math.sin(t * 0.6) * 0.25;
      card.position.y = 0.9 + Math.sin(t * 1.1) * 0.06;
      card.scale.setScalar(Math.max(0.0001, easeOut((enter - 0.25) * 1.8)));
      travellers.update(t, 0.45, clamp01(enter * 2 - 1));
    },
  };
}

// ── Technology: a chip on a circuit board with data pulses along its traces ─────────────────
function technology(): Built {
  const group = new THREE.Group();
  const board = new THREE.Mesh(new RoundedBoxGeometry(4.2, 0.12, 3.2, 3, 0.05), phys(C.sapphire800, { roughness: 0.65 }));
  board.position.y = -0.06;
  group.add(board);
  const chip = new THREE.Mesh(new RoundedBoxGeometry(1.25, 0.34, 1.25, 3, 0.06), phys(C.royal, { roughness: 0.25, metalness: 0.2 }));
  chip.position.y = 0.16;
  group.add(chip);
  const core = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.04, 0.62, 2, 0.02), glow(C.meadowLight, 0.9));
  core.position.y = 0.3;
  group.add(core);
  // Pins on four sides.
  const pinGeo = new THREE.BoxGeometry(0.06, 0.05, 0.2);
  const pinMat = phys(C.royal200, { metalness: 0.7, roughness: 0.25 });
  const curves: THREE.Curve<THREE.Vector3>[] = [];
  const traceMat = new THREE.MeshBasicMaterial({ color: C.royal400 });
  for (let side = 0; side < 4; side++) {
    for (let k = -2; k <= 2; k++) {
      const off = k * 0.22;
      const pin = new THREE.Mesh(pinGeo, pinMat);
      const out = 0.72;
      const rot = (side * Math.PI) / 2;
      const px = Math.cos(rot) * out - Math.sin(rot) * off;
      const pz = Math.sin(rot) * out + Math.cos(rot) * off;
      pin.position.set(px, 0.06, pz);
      pin.rotation.y = -rot + Math.PI / 2;
      group.add(pin);
      // An L-shaped trace from the pin out toward the board edge.
      const bend = 1.05 + Math.abs(k) * 0.12;
      const end = 1.8;
      const p0 = new THREE.Vector3(px, 0.01, pz);
      const p1 = new THREE.Vector3(Math.cos(rot) * bend - Math.sin(rot) * off, 0.01, Math.sin(rot) * bend + Math.cos(rot) * off);
      const p2 = p1.clone().add(new THREE.Vector3(-Math.sin(rot) * off * 1.6, 0, Math.cos(rot) * off * 1.6));
      const p3 = new THREE.Vector3(p2.x + Math.cos(rot) * (end - bend), 0.01, p2.z + Math.sin(rot) * (end - bend));
      p3.x = THREE.MathUtils.clamp(p3.x, -1.95, 1.95);
      p3.z = THREE.MathUtils.clamp(p3.z, -1.45, 1.45);
      const path = new THREE.CurvePath<THREE.Vector3>();
      path.add(new THREE.LineCurve3(p0, p1));
      path.add(new THREE.LineCurve3(p1, p2));
      path.add(new THREE.LineCurve3(p2, p3));
      curves.push(path);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(path, 24, 0.012, 4, false), traceMat));
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 12), pinMat);
      pad.position.copy(p3);
      group.add(pad);
    }
  }
  const travellers = pulses(curves, C.meadowLight, 0.032);
  travellers.meshes.forEach((m) => group.add(m));
  group.rotation.x = 0.62;
  group.position.y = -0.15;
  return {
    group,
    fit: 2.05,
    update(t, _dt, enter) {
      chip.position.y = 0.16 + (1 - easeOut(enter * 1.5)) * 1.2;
      core.position.y = chip.position.y + 0.18;
      (core.material as THREE.MeshBasicMaterial).opacity = 0.55 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2));
      travellers.update(t, 0.5, clamp01(enter * 2 - 0.8));
    },
  };
}

// ── Talent Network: a phone with stacked profile cards ──────────────────────────────────────
function profileTexture(accent: string) {
  return canvasTexture(320, 160, (g, w, h) => {
    roundRect(g, 0, 0, w, h, 24, C.sapphire50);
    g.fillStyle = accent;
    g.beginPath();
    g.arc(56, 56, 32, 0, TAU);
    g.fill();
    roundRect(g, 104, 36, 170, 18, 9, C.royal);
    roundRect(g, 104, 66, 120, 14, 7, C.royal200);
    roundRect(g, 24, 112, 80, 24, 12, accent);
    roundRect(g, 116, 112, 80, 24, 12, C.royal200);
  });
}

function talentNetwork(): Built {
  const group = new THREE.Group();
  const phone = new THREE.Group();
  const bodyMat = phys(C.sapphire800, { metalness: 0.4, roughness: 0.25 });
  phone.add(new THREE.Mesh(new RoundedBoxGeometry(1.35, 2.7, 0.14, 4, 0.16), bodyMat));
  const screenTex = canvasTexture(270, 540, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, C.royal);
    grad.addColorStop(1, C.sapphire700);
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    roundRect(g, 95, 16, 80, 14, 7, C.sapphire900);
    [70, 190, 310, 430].forEach((y, i) => {
      roundRect(g, 18, y, w - 36, 100, 18, i === 0 ? C.sapphire50 : "rgba(251,251,254,0.16)");
      g.fillStyle = [C.meadow, C.atlantis, C.flamingo, C.royal300][i]!;
      g.beginPath();
      g.arc(58, y + 50, 24, 0, TAU);
      g.fill();
      roundRect(g, 96, y + 32, 130, 14, 7, i === 0 ? C.royal : C.royal200);
      roundRect(g, 96, y + 56, 90, 12, 6, i === 0 ? C.royal200 : "rgba(173,180,230,0.5)");
    });
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.5), new THREE.MeshBasicMaterial({ map: screenTex }));
  screen.position.z = 0.072;
  phone.add(screen);
  phone.rotation.set(0.05, -0.35, 0.04);
  group.add(phone);
  // Centre the phone-and-cards composition.
  group.position.x = -0.45;

  const accents = [C.meadow, C.atlantis, C.flamingo];
  const cards = accents.map((a, i) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.75, 0.05, 3, 0.05), [
      phys(C.athens),
      phys(C.athens),
      phys(C.athens),
      phys(C.athens),
      new THREE.MeshPhysicalMaterial({ map: profileTexture(a), roughness: 0.35, clearcoat: 0.8 }),
      phys(C.athens),
    ]);
    group.add(m);
    return { m, i };
  });
  return {
    group,
    fit: 2.1,
    update(t, _dt, enter) {
      phone.position.y = Math.sin(t * 0.9) * 0.06;
      cards.forEach(({ m, i }) => {
        const k = easeOut((enter - 0.2 - i * 0.12) * 1.8);
        m.position.set(0.95 + i * 0.12, 0.75 - i * 0.62 + Math.sin(t * 1.1 + i) * 0.05, 0.4 + i * 0.25);
        m.position.x += (1 - k) * 1.2;
        m.rotation.set(0.05, -0.55 + i * 0.05, 0);
        m.scale.setScalar(Math.max(0.0001, k));
      });
    },
  };
}

// ── Campus Network: a laptop with a campus panel ────────────────────────────────────────────
function campusNetwork(): Built {
  const group = new THREE.Group();
  const shell = phys(C.royal200, { metalness: 0.55, roughness: 0.28 });
  const base = new THREE.Mesh(new RoundedBoxGeometry(3, 0.12, 2, 3, 0.06), shell);
  group.add(base);
  const keys = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.1), new THREE.MeshPhysicalMaterial({ color: C.sapphire800, roughness: 0.7 }));
  keys.rotation.x = -Math.PI / 2;
  keys.position.set(0, 0.062, -0.18);
  group.add(keys);
  const lid = new THREE.Group();
  lid.position.set(0, 0.06, -1);
  const lidMesh = new THREE.Mesh(new RoundedBoxGeometry(3, 1.95, 0.08, 3, 0.06), shell);
  lidMesh.position.y = 0.975;
  lid.add(lidMesh);
  const tex = canvasTexture(600, 380, (g, w, h) => {
    g.fillStyle = C.sapphire900;
    g.fillRect(0, 0, w, h);
    roundRect(g, 0, 0, w, 44, 0, C.royal);
    // A campus: columns under a pediment.
    g.fillStyle = C.royal200;
    g.beginPath();
    g.moveTo(70, 150);
    g.lineTo(190, 90);
    g.lineTo(310, 150);
    g.closePath();
    g.fill();
    for (let x = 88; x <= 280; x += 48) g.fillRect(x, 160, 20, 110);
    g.fillRect(64, 276, 252, 18);
    [80, 140, 200, 260].forEach((y, i) => {
      roundRect(g, 350, y, 210, 40, 10, i === 0 ? C.meadow : "rgba(173,180,230,0.18)");
      roundRect(g, 366, y + 14, [120, 150, 100, 130][i]!, 12, 6, i === 0 ? C.sapphire50 : C.royal200);
    });
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.78, 1.76), new THREE.MeshBasicMaterial({ map: tex }));
  screen.position.set(0, 0.975, 0.045);
  lid.add(screen);
  group.add(lid);
  const caps = [C.atlantis, C.meadow].map((c, i) => {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), phys(c, { flatShading: true }));
    group.add(s);
    return { s, i };
  });
  group.position.y = -0.85;
  group.rotation.y = -0.25;
  return {
    group,
    fit: 2.1,
    update(t, _dt, enter) {
      lid.rotation.x = THREE.MathUtils.lerp(Math.PI / 2, -0.22, easeOut(enter * 1.3));
      caps.forEach(({ s, i }) => {
        s.position.set(i ? -1.75 : 1.8, 1.9 + Math.sin(t * 1.3 + i * 2) * 0.12, i ? 0.2 : -0.4);
        s.rotation.y = t * (i ? -0.8 : 0.8);
        s.scale.setScalar(Math.max(0.0001, easeOut((enter - 0.5) * 2)));
      });
    },
  };
}

// ── Employer Services: floating dashboard panels ────────────────────────────────────────────
function employerServices(): Built {
  const group = new THREE.Group();
  const panel = (draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, w: number, h: number) => {
    const tex = canvasTexture(Math.round(w * 200), Math.round(h * 200), (g, cw, ch) => {
      roundRect(g, 0, 0, cw, ch, 28, C.sapphire800);
      draw(g, cw, ch);
    });
    return new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.05, 3, 0.05), [
      phys(C.sapphire700),
      phys(C.sapphire700),
      phys(C.sapphire700),
      phys(C.sapphire700),
      new THREE.MeshPhysicalMaterial({ map: tex, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.35, roughness: 0.35, clearcoat: 0.8 }),
      phys(C.sapphire700),
    ]);
  };
  const bars = panel(
    (g, w, h) => {
      roundRect(g, 30, 26, 160, 18, 9, C.royal200);
      [0.45, 0.7, 0.55, 0.9, 0.65, 0.8].forEach((v, i) => roundRect(g, 40 + i * 60, h - 30 - v * (h - 100), 36, v * (h - 100), 8, i === 3 ? C.atlantis : C.royal400));
    },
    2,
    1.3,
  );
  const line = panel(
    (g, w, h) => {
      roundRect(g, 26, 22, 120, 16, 8, C.royal200);
      g.strokeStyle = C.meadowLight;
      g.lineWidth = 6;
      g.lineJoin = "round";
      g.beginPath();
      [0.3, 0.45, 0.4, 0.62, 0.55, 0.8, 0.74].forEach((v, i) => {
        const x = 26 + (i * (w - 52)) / 6;
        const y = h - 24 - v * (h - 80);
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      });
      g.stroke();
    },
    1.6,
    1,
  );
  const list = panel(
    (g, w) => {
      roundRect(g, 26, 22, 110, 16, 8, C.royal200);
      [60, 112, 164].forEach((y, i) => {
        g.fillStyle = [C.flamingo, C.meadow, C.atlantis][i]!;
        g.beginPath();
        g.arc(44, y + 14, 12, 0, TAU);
        g.fill();
        roundRect(g, 68, y + 6, w - 110, 16, 8, C.royal200);
      });
    },
    1.4,
    1.15,
  );
  const ring = panel((g, w, h) => {
    g.lineWidth = 22;
    g.strokeStyle = C.sapphire700;
    g.beginPath();
    g.arc(w / 2, h / 2, Math.min(w, h) * 0.3, 0, TAU);
    g.stroke();
    g.strokeStyle = C.meadow;
    g.beginPath();
    g.arc(w / 2, h / 2, Math.min(w, h) * 0.3, -Math.PI / 2, Math.PI);
    g.stroke();
  }, 1, 1);
  const panels: { m: THREE.Mesh; base: THREE.Vector3; rot: number; delay: number }[] = [
    { m: bars, base: new THREE.Vector3(-0.3, 0.35, 0), rot: 0.15, delay: 0 },
    { m: line, base: new THREE.Vector3(1.25, -0.75, 0.6), rot: -0.25, delay: 0.1 },
    { m: list, base: new THREE.Vector3(-1.35, -0.85, 0.45), rot: 0.35, delay: 0.18 },
    { m: ring, base: new THREE.Vector3(1.45, 0.95, -0.35), rot: -0.35, delay: 0.26 },
  ];
  panels.forEach((p) => group.add(p.m));
  return {
    group,
    fit: 2.3,
    update(t, _dt, enter) {
      panels.forEach((p, i) => {
        const k = easeOut((enter - p.delay) * 1.8);
        p.m.position.copy(p.base);
        p.m.position.y += Math.sin(t * 0.9 + i * 1.3) * 0.07 - (1 - k) * 0.8;
        p.m.rotation.set(0, p.rot, 0);
        p.m.scale.setScalar(Math.max(0.0001, k));
      });
    },
  };
}

// ── Partner Ecosystem: linked hexagon tiles ─────────────────────────────────────────────────
function partnerEcosystem(): Built {
  const group = new THREE.Group();
  const hexGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.3, 6);
  const colors = [C.royal, C.royal400, C.meadow, C.atlantis, C.flamingo, C.scampi, C.royal300];
  const coords: [number, number][] = [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0.5, 0.866],
    [-0.5, 0.866],
    [0.5, -0.866],
    [-0.5, -0.866],
  ];
  const tiles = coords.map(([q, r], i) => {
    const m = new THREE.Mesh(hexGeo, phys(colors[i]!, { roughness: 0.3 }));
    m.position.set(q * 1.08, 0, r * 1.08);
    m.rotation.y = Math.PI / 6;
    group.add(m);
    return { m, i };
  });
  // Beams from the centre tile out to each neighbour.
  const curves: THREE.Curve<THREE.Vector3>[] = [];
  tiles.slice(1).forEach(({ m }) => {
    const from = new THREE.Vector3(0, 0.6, 0);
    const to = m.position.clone().setY(0.35);
    const mid = from.clone().lerp(to, 0.5).setY(0.85);
    const c = new THREE.QuadraticBezierCurve3(from, mid, to);
    curves.push(c);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(c, 24, 0.012, 6, false), glow(C.royal200, 0.6)));
  });
  const travellers = pulses(curves, C.atlantisLight, 0.04);
  travellers.meshes.forEach((m) => group.add(m));
  group.rotation.x = 0.35;
  group.position.y = -0.2;
  return {
    group,
    fit: 2.2,
    update(t, _dt, enter) {
      tiles.forEach(({ m, i }) => {
        const k = easeOut((enter - i * 0.06) * 1.8);
        const d = Math.hypot(m.position.x, m.position.z);
        m.position.y = Math.sin(t * 1.2 - d * 1.4) * 0.12 + (1 - k) * -1;
        m.scale.set(1, Math.max(0.0001, k), 1);
      });
      travellers.update(t, 0.4, clamp01(enter * 2 - 1));
    },
  };
}

export const BUILDERS: Record<ModelVariant, () => Built> = {
  international,
  corporate,
  "educational-institutions": educational,
  "training-institutes": training,
  "job-mitra-franchise": jobMitra,
  recruitment,
  technology,
  "talent-network": talentNetwork,
  "campus-network": campusNetwork,
  "employer-services": employerServices,
  "partner-ecosystem": partnerEcosystem,
};
