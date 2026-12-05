import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  DirectionalLight,
  DoubleSide,
  EdgesGeometry,
  Euler,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  Line,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  OctahedronGeometry,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Raycaster,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SpotLight,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
  type Object3D,
} from "three";

/**
 * The homepage "ecosystem orb": a Royal Blue core with the seven verticals orbiting it in their
 * brand colours. Scroll progress (0–3) morphs it through four authored states:
 *   0 hero — a compact orbit on three tilted rings
 *   1 verticals — the seven nodes open into one ring
 *   2 platforms — four platform nodes rise on an inner ring
 *   3 operations — a secure-operations grid and shield settle under everything
 * One WebGL context, damped motion, capped pixel ratio; it renders only while running.
 */

export type EcosystemSceneOptions = {
  canvas: HTMLCanvasElement;
  verticalColors: string[];
  platformCount: number;
  reducedMotion: boolean;
  coarse: boolean;
};

export type EcosystemScene = {
  resize(width: number, height: number): void;
  setProgress(p: number): void;
  setFocus(kind: "vertical" | "platform" | null, index?: number): void;
  setPointer(x: number, y: number): void;
  setPaused(paused: boolean): void;
  setRunning(running: boolean): void;
  /** NDC coordinates → index of the vertical node under them. */
  pick(x: number, y: number): number | null;
  /** Vertical node index → NDC position. */
  project(index: number): { x: number; y: number };
  dispose(): void;
};

// Brand tones only (config/brand.ts, Sapphire scale).
const ROYAL = "#2E3A97";
const ROYAL_500 = "#3A4AC0";
const ROYAL_300 = "#868FDA";
const ROYAL_200 = "#ADB4E6";

const TAU = Math.PI * 2;
const FOV = 32;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const damp = (current: number, target: number, lambda: number, dt: number) => current + (target - current) * (1 - Math.exp(-lambda * dt));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function glowTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.45)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

function circlePoints(r: number, segments: number): Float32Array {
  const a = new Float32Array((segments + 1) * 3);
  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * TAU;
    a[i * 3] = Math.cos(t) * r;
    a[i * 3 + 2] = Math.sin(t) * r;
  }
  return a;
}

/** Hero orbit rings: radius, tilt and angular speed per ring. */
const HERO_RINGS = [
  { r: 2.05, euler: new Euler(1.12, 0, 0.32), speed: 0.16 },
  { r: 2.45, euler: new Euler(1.38, 0, -0.52), speed: -0.12 },
  { r: 2.85, euler: new Euler(0.92, 0, 1.02), speed: 0.09 },
];

/** Camera per state: position, look-at y, and the radius that must stay in frame. */
type CameraState = { pos: Vector3; lookY: number; fit: number };
const CAMERA_STATES: [CameraState, CameraState, CameraState, CameraState] = [
  { pos: new Vector3(0, 0.9, 10), lookY: 0, fit: 3.05 },
  { pos: new Vector3(0, 4.6, 9.4), lookY: -0.2, fit: 3.75 },
  { pos: new Vector3(0, 3.7, 9.0), lookY: -0.2, fit: 3.95 },
  { pos: new Vector3(0, 6.8, 8.6), lookY: -0.4, fit: 4.6 },
];

const THREAD_SEGMENTS = 28;

export function createEcosystemScene(opts: EcosystemSceneOptions): EcosystemScene {
  const { canvas, verticalColors, platformCount, reducedMotion, coarse } = opts;
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 100);
  const lookTarget = new Vector3();

  scene.add(new HemisphereLight("#ffffff", ROYAL_200, 1.6));
  const key = new DirectionalLight("#ffffff", 2.4);
  key.position.set(-4, 6, 6);
  scene.add(key);
  const rim = new DirectionalLight(ROYAL_300, 2.2);
  rim.position.set(5, -2, -6);
  scene.add(rim);

  // The spotlight: a soft-edged beam from above onto the orb, with a visible cone of light.
  const SPOT_Y = 8.5;
  const spot = new SpotLight("#ffffff", 90, 0, 0.42, 0.75, 1.3);
  spot.position.set(0, SPOT_Y, 1.2);
  scene.add(spot, spot.target);
  const CONE_H = 8.2;
  const beamMaterial = new ShaderMaterial({
    uniforms: { uColor: { value: new Color(ROYAL_200) }, uOpacity: { value: 0.16 } },
    vertexShader: /* glsl */ `
      varying float vY; varying vec3 vNormal; varying vec3 vView;
      void main() {
        vY = (position.y + ${(CONE_H / 2).toFixed(2)}) / ${CONE_H.toFixed(2)};
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uOpacity;
      varying float vY; varying vec3 vNormal; varying vec3 vView;
      void main() {
        float facing = pow(abs(dot(vNormal, vView)), 1.6);
        float fall = pow(vY, 0.9) * smoothstep(0.0, 0.25, vY);
        gl_FragColor = vec4(uColor, facing * fall * uOpacity);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  });
  const beam = new Mesh(new ConeGeometry(2.7, CONE_H, 64, 1, true), beamMaterial);
  beam.position.set(0, SPOT_Y - CONE_H / 2, 0.6);
  scene.add(beam);

  const glow = glowTexture();
  const world = new Group();
  scene.add(world);

  // ── Core ────────────────────────────────────────────────────────────────────────────────
  const coreGroup = new Group();
  world.add(coreGroup);
  const core = new Mesh(
    new SphereGeometry(1, 64, 48),
    new MeshPhysicalMaterial({ color: ROYAL, roughness: 0.3, metalness: 0.12, clearcoat: 1, clearcoatRoughness: 0.22 }),
  );
  coreGroup.add(core);

  const rimMaterial = new ShaderMaterial({
    uniforms: { uColor: { value: new Color(ROYAL_500) }, uOpacity: { value: 0.55 } },
    vertexShader: /* glsl */ `
      varying vec3 vNormal; varying vec3 vView;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uOpacity;
      varying vec3 vNormal; varying vec3 vView;
      void main() {
        float f = pow(1.0 - max(dot(vNormal, vView), 0.0), 2.6);
        gl_FragColor = vec4(uColor, f * uOpacity);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const halo = new Mesh(new SphereGeometry(1.3, 48, 32), rimMaterial);
  coreGroup.add(halo);

  const shellMaterial = new LineBasicMaterial({ color: ROYAL_300, transparent: true, opacity: 0.5 });
  const shell = new LineSegments(new EdgesGeometry(new IcosahedronGeometry(1.5, 1)), shellMaterial);
  coreGroup.add(shell);

  // The Sania logo on the globe: the approved white lockup on the Royal core (brand book p.10),
  // always facing the viewer from the core's front surface.
  const logoMaterial = new SpriteMaterial({ transparent: true, toneMapped: false, depthWrite: false, opacity: 0 });
  const logo = new Sprite(logoMaterial);
  world.add(logo);
  const logoImage = new Image();
  logoImage.onload = () => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = Math.round((1024 * 197.22) / 862.76);
    c.getContext("2d")?.drawImage(logoImage, 0, 0, c.width, c.height);
    const tex = new CanvasTexture(c);
    tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = 4;
    logoMaterial.map = tex;
    logoMaterial.needsUpdate = true;
    logoMaterial.opacity = 1;
  };
  logoImage.src = "/brand/sania-logo-horizontal-white.svg";

  // ── Hero orbit rings and the verticals ring ────────────────────────────────────────────
  const heroRingMaterials: LineBasicMaterial[] = [];
  for (const ring of HERO_RINGS) {
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(circlePoints(ring.r, 160), 3));
    const mat = new LineBasicMaterial({ color: ROYAL_200, transparent: true, opacity: 0.6 });
    const line = new Line(geo, mat);
    line.rotation.copy(ring.euler);
    world.add(line);
    heroRingMaterials.push(mat);
  }
  const verticalRingGeo = new BufferGeometry();
  verticalRingGeo.setAttribute("position", new BufferAttribute(circlePoints(1, 200), 3));
  const verticalRingMat = new LineBasicMaterial({ color: ROYAL_200, transparent: true, opacity: 0 });
  const verticalRing = new Line(verticalRingGeo, verticalRingMat);
  world.add(verticalRing);
  const platformRingGeo = new BufferGeometry();
  platformRingGeo.setAttribute("position", new BufferAttribute(circlePoints(1.9, 120), 3));
  const platformRingMat = new LineBasicMaterial({ color: ROYAL_300, transparent: true, opacity: 0 });
  world.add(new Line(platformRingGeo, platformRingMat));

  // ── Vertical nodes, threads and pulses ─────────────────────────────────────────────────
  type Node = {
    group: Group;
    mesh: Mesh;
    material: MeshPhysicalMaterial;
    halo: Sprite;
    thread: Line;
    threadMat: LineBasicMaterial;
    pulse: Mesh;
    pulseMat: MeshBasicMaterial;
    scale: number;
    dim: number;
  };
  const nodeGeo = new SphereGeometry(0.21, 32, 24);
  const pulseGeo = new SphereGeometry(0.055, 12, 8);
  const nodes: Node[] = verticalColors.map((hex) => {
    const group = new Group();
    const material = new MeshPhysicalMaterial({ color: hex, roughness: 0.32, clearcoat: 0.9, emissive: hex, emissiveIntensity: 0.14, transparent: true });
    const mesh = new Mesh(nodeGeo, material);
    group.add(mesh);
    const haloSprite = new Sprite(new SpriteMaterial({ map: glow, color: hex, transparent: true, opacity: 0.4, depthWrite: false, blending: AdditiveBlending }));
    haloSprite.scale.setScalar(1.1);
    group.add(haloSprite);
    world.add(group);

    const tGeo = new BufferGeometry();
    tGeo.setAttribute("position", new BufferAttribute(new Float32Array((THREAD_SEGMENTS + 1) * 3), 3));
    const threadMat = new LineBasicMaterial({ color: hex, transparent: true, opacity: 0.5 });
    const thread = new Line(tGeo, threadMat);
    thread.frustumCulled = false;
    world.add(thread);

    const pulseMat = new MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.95 });
    const pulse = new Mesh(pulseGeo, pulseMat);
    world.add(pulse);
    return { group, mesh, material, halo: haloSprite, thread, threadMat, pulse, pulseMat, scale: 1, dim: 0 };
  });

  // ── Platform nodes ──────────────────────────────────────────────────────────────────────
  type PlatformNode = { mesh: Mesh; material: MeshPhysicalMaterial; link: Line; linkMat: LineBasicMaterial; pulse: Mesh; scale: number };
  const platformGeo = new OctahedronGeometry(0.24, 0);
  const platforms: PlatformNode[] = Array.from({ length: platformCount }, () => {
    const material = new MeshPhysicalMaterial({ color: ROYAL_500, roughness: 0.22, metalness: 0.1, clearcoat: 1, flatShading: true, emissive: ROYAL_300, emissiveIntensity: 0.18, transparent: true });
    const mesh = new Mesh(platformGeo, material);
    world.add(mesh);
    const lGeo = new BufferGeometry();
    lGeo.setAttribute("position", new BufferAttribute(new Float32Array(6), 3));
    const linkMat = new LineBasicMaterial({ color: ROYAL_300, transparent: true, opacity: 0 });
    const link = new Line(lGeo, linkMat);
    link.frustumCulled = false;
    world.add(link);
    const pulse = new Mesh(pulseGeo, new MeshBasicMaterial({ color: ROYAL_500, transparent: true, opacity: 0 }));
    world.add(pulse);
    return { mesh, material, link, linkMat, pulse, scale: 0 };
  });

  // ── Secure operations: polar grid and shield ───────────────────────────────────────────
  const gridVerts: number[] = [];
  for (let r = 1.2; r <= 4.6; r += 0.55) {
    for (let i = 0; i < 96; i++) {
      const a0 = (i / 96) * TAU;
      const a1 = ((i + 1) / 96) * TAU;
      gridVerts.push(Math.cos(a0) * r, 0, Math.sin(a0) * r, Math.cos(a1) * r, 0, Math.sin(a1) * r);
    }
  }
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU;
    gridVerts.push(Math.cos(a) * 1.2, 0, Math.sin(a) * 1.2, Math.cos(a) * 4.6, 0, Math.sin(a) * 4.6);
  }
  const gridGeo = new BufferGeometry();
  gridGeo.setAttribute("position", new BufferAttribute(new Float32Array(gridVerts), 3));
  const gridMat = new LineBasicMaterial({ color: ROYAL_200, transparent: true, opacity: 0 });
  const grid = new LineSegments(gridGeo, gridMat);
  grid.position.y = -0.6;
  world.add(grid);

  const shieldMat = new LineBasicMaterial({ color: ROYAL_300, transparent: true, opacity: 0 });
  const shield = new LineSegments(new EdgesGeometry(new IcosahedronGeometry(4.5, 2)), shieldMat);
  world.add(shield);

  // ── Dust ────────────────────────────────────────────────────────────────────────────────
  const dustCount = coarse ? 180 : 420;
  const dustPos = new Float32Array(dustCount * 3);
  let s = 7;
  const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < dustCount; i++) {
    const r = 2.6 + rand() * 4.6;
    const th = rand() * TAU;
    const ph = Math.acos(2 * rand() - 1);
    dustPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    dustPos[i * 3 + 1] = r * Math.cos(ph) * 0.7;
    dustPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  }
  const dustGeo = new BufferGeometry();
  dustGeo.setAttribute("position", new BufferAttribute(dustPos, 3));
  const dust = new Points(dustGeo, new PointsMaterial({ size: 0.09, map: glow, color: ROYAL_300, transparent: true, opacity: 0.55, depthWrite: false }));
  world.add(dust);

  // ── State ───────────────────────────────────────────────────────────────────────────────
  let width = 1;
  let height = 1;
  let targetProgress = 0;
  let progress = 0;
  const pointerTarget = new Vector2();
  const pointer = new Vector2();
  let focusKind: "vertical" | "platform" | null = null;
  let focusIndex = -1;
  let time = 0;
  let phase = Math.PI / 2;
  let paused = reducedMotion;
  let running = false;
  let raf = 0;
  let last = 0;
  let frames = 0;

  const tmp = new Vector3();
  const tmpB = new Vector3();
  const start = new Vector3();
  const control = new Vector3();
  const nodePos = verticalColors.map(() => new Vector3());
  const raycaster = new Raycaster();

  function heroPos(i: number, out: Vector3) {
    const ring = HERO_RINGS[i % HERO_RINGS.length]!;
    const a = i * 2.399963 + time * ring.speed;
    return out.set(Math.cos(a) * ring.r, 0, Math.sin(a) * ring.r).applyEuler(ring.euler);
  }

  function bezier(t: number, a: Vector3, c: Vector3, b: Vector3, out: Vector3) {
    const u = 1 - t;
    return out.set(u * u * a.x + 2 * u * t * c.x + t * t * b.x, u * u * a.y + 2 * u * t * c.y + t * t * b.y, u * u * a.z + 2 * u * t * c.z + t * t * b.z);
  }

  /** Front of the ring faces the camera (+z): angle π/2. Pick the nearest equivalent turn. */
  function phaseToFront(i: number, n: number) {
    const want = Math.PI / 2 - (i / n) * TAU;
    return want + Math.round((phase - want) / TAU) * TAU;
  }

  function update(dt: number) {
    if (!paused) time += dt;
    progress = damp(progress, targetProgress, 6, dt);
    pointer.x = damp(pointer.x, pointerTarget.x, 3.3, dt);
    pointer.y = damp(pointer.y, pointerTarget.y, 3.3, dt);

    const wB = smooth(0.05, 0.95, progress);
    const wC = smooth(1.05, 1.95, progress);
    const wD = smooth(2.05, 2.95, progress);

    // Ring phase: drift, or turn the focused vertical to the front.
    if (focusKind === "vertical" && focusIndex >= 0) phase = damp(phase, phaseToFront(focusIndex, nodes.length), 4, dt);
    else if (!paused) phase += dt * 0.07;

    const ringR = lerp(lerp(3.2, 3.45, wC), 3.55, wD);
    verticalRing.scale.setScalar(ringR);
    verticalRingMat.opacity = 0.55 * wB;
    heroRingMaterials.forEach((m) => (m.opacity = 0.6 * (1 - wB)));
    platformRingMat.opacity = 0.5 * wC;

    const coreScale = lerp(lerp(1, 0.86, wB), 0.8, wC);
    coreGroup.scale.setScalar(coreScale);
    shell.rotation.y = time * 0.12;
    shell.rotation.x = time * 0.05;
    core.rotation.y = time * 0.08;
    // Logo sits on the core's surface, on the side facing the camera.
    logo.position.copy(camera.position).normalize().multiplyScalar(coreScale * 1.03);
    logo.scale.set(1.5 * coreScale, (1.5 * coreScale * 197.22) / 862.76, 1);
    beamMaterial.uniforms.uOpacity!.value = 0.16 * (1 - 0.55 * wD);
    rimMaterial.uniforms.uOpacity!.value = 0.5 + 0.12 * wD;

    // Vertical nodes
    const anyVerticalFocus = focusKind === "vertical" && focusIndex >= 0;
    nodes.forEach((n, i) => {
      heroPos(i, tmp);
      const a = phase + (i / nodes.length) * TAU;
      tmpB.set(Math.cos(a) * ringR, 0, Math.sin(a) * ringR);
      const p = nodePos[i]!.copy(tmp).lerp(tmpB, wB);
      if (anyVerticalFocus && i === focusIndex) p.multiplyScalar(1 + 0.08 * wB);
      n.group.position.copy(p);

      const focused = anyVerticalFocus && i === focusIndex;
      n.scale = damp(n.scale, focused ? 1.75 : 1, 8, dt);
      n.dim = damp(n.dim, anyVerticalFocus && !focused ? 1 : 0, 8, dt);
      n.group.scale.setScalar(n.scale);
      n.material.opacity = 1 - 0.45 * n.dim;
      (n.halo.material as SpriteMaterial).opacity = (focused ? 0.75 : 0.4) * (1 - 0.6 * n.dim);

      // Thread from the core's surface to the node, bowed upward.
      start.copy(p).normalize().multiplyScalar(coreScale * 1.02);
      control.copy(start).add(p).multiplyScalar(0.5);
      control.y += 0.55 + 0.3 * wB;
      const arr = (n.thread.geometry.getAttribute("position") as BufferAttribute).array as Float32Array;
      for (let k = 0; k <= THREAD_SEGMENTS; k++) {
        bezier(k / THREAD_SEGMENTS, start, control, p, tmpB);
        arr[k * 3] = tmpB.x;
        arr[k * 3 + 1] = tmpB.y;
        arr[k * 3 + 2] = tmpB.z;
      }
      n.thread.geometry.getAttribute("position").needsUpdate = true;
      n.threadMat.opacity = (0.42 + 0.2 * wB) * (1 - 0.7 * n.dim);

      // A pulse travels outward along each thread.
      const t = (time * 0.32 + i / nodes.length) % 1;
      bezier(t, start, control, p, n.pulse.position);
      n.pulseMat.opacity = paused ? 0 : Math.sin(t * Math.PI) * (1 - 0.7 * n.dim);
    });

    // Platform nodes
    const anyPlatformFocus = focusKind === "platform" && focusIndex >= 0;
    platforms.forEach((pl, j) => {
      const a = -phase * 0.6 + (j / platforms.length) * TAU + Math.PI / 4;
      const focused = anyPlatformFocus && j === focusIndex;
      pl.scale = damp(pl.scale, wC * (focused ? 1.7 : 1), 8, dt);
      pl.mesh.position.set(Math.cos(a) * 1.9, 0.15 + Math.sin(time * 1.2 + j) * 0.06, Math.sin(a) * 1.9);
      pl.mesh.scale.setScalar(Math.max(pl.scale, 0.0001));
      pl.mesh.rotation.y = time * 0.6 + j;
      pl.mesh.visible = pl.scale > 0.01;
      pl.material.opacity = anyPlatformFocus && !focused ? 0.5 : 1;
      const la = (pl.link.geometry.getAttribute("position") as BufferAttribute).array as Float32Array;
      tmp.copy(pl.mesh.position).normalize().multiplyScalar(coreScale * 1.02);
      la.set([tmp.x, tmp.y, tmp.z, pl.mesh.position.x, pl.mesh.position.y, pl.mesh.position.z]);
      pl.link.geometry.getAttribute("position").needsUpdate = true;
      pl.linkMat.opacity = 0.55 * wC;
      const t = 1 - ((time * 0.45 + j / platforms.length) % 1);
      pl.pulse.position.copy(tmp).lerp(pl.mesh.position, t);
      (pl.pulse.material as MeshBasicMaterial).opacity = paused ? 0 : wC * Math.sin(t * Math.PI);
    });

    // Secure operations
    gridMat.opacity = 0.6 * wD;
    grid.rotation.y = -time * 0.03;
    shieldMat.opacity = 0.2 * wD;
    shield.rotation.y = time * 0.04;
    shield.scale.setScalar(lerp(0.85, 1, wD));
    shield.visible = gridMat.opacity > 0.005;
    grid.visible = shield.visible;

    dust.rotation.y = time * 0.02 + pointer.x * 0.03;

    // Camera: blend the authored states, keep the stage radius in frame, then lean with the pointer.
    const [c0, c1, c2, c3] = CAMERA_STATES;
    tmp.copy(c0.pos).lerp(c1.pos, wB).lerp(c2.pos, wC).lerp(c3.pos, wD);
    const lookY = lerp(lerp(lerp(c0.lookY, c1.lookY, wB), c2.lookY, wC), c3.lookY, wD);
    const fit = lerp(lerp(lerp(c0.fit, c1.fit, wB), c2.fit, wC), c3.fit, wD);
    const aspect = width / height;
    const need = (fit / (Math.tan((FOV * Math.PI) / 360) * Math.min(aspect, 1))) * 1.04;
    lookTarget.set(0, lookY, 0);
    const dist = Math.max(tmp.distanceTo(lookTarget), need);
    tmp.sub(lookTarget).normalize().multiplyScalar(dist).add(lookTarget);
    const lean = dist / 10;
    camera.position.set(tmp.x - pointer.x * 0.65 * lean, tmp.y + pointer.y * 0.4 * lean, tmp.z);
    lookTarget.x += camera.position.x * 0.42 - tmp.x * 0.42;
    lookTarget.y += (camera.position.y - tmp.y) * 0.42;
    camera.lookAt(lookTarget);
    coreGroup.rotation.y = pointer.x * 0.055;
    coreGroup.rotation.x = pointer.y * 0.026;
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - (last || now)) / 1000, 1 / 30);
    last = now;
    update(dt);
    renderer.render(scene, camera);
    frames++;
  }

  function startLoop() {
    if (raf) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  function stopLoop() {
    cancelAnimationFrame(raf);
    raf = 0;
  }

  // First frame at rest so the canvas is never empty.
  update(1);
  progress = targetProgress;

  return {
    resize(w, h) {
      width = Math.max(1, w);
      height = Math.max(1, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      update(0);
      renderer.render(scene, camera);
    },
    setProgress(p) {
      targetProgress = Math.min(3, Math.max(0, p));
      if (frames === 0) progress = targetProgress;
    },
    setFocus(kind, index = -1) {
      focusKind = kind;
      focusIndex = kind ? index : -1;
    },
    setPointer(x, y) {
      pointerTarget.set(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)));
    },
    setPaused(p) {
      paused = p;
    },
    setRunning(on) {
      running = on;
      if (running) startLoop();
      else stopLoop();
    },
    pick(x, y) {
      raycaster.setFromCamera(new Vector2(x, y), camera);
      const hits = raycaster.intersectObjects(
        nodes.map((n) => n.mesh),
        false,
      );
      if (!hits.length) return null;
      const i = nodes.findIndex((n) => n.mesh === hits[0]!.object);
      return i >= 0 ? i : null;
    },
    project(index) {
      const v = (nodePos[index] ?? new Vector3()).clone().project(camera);
      return { x: v.x, y: v.y };
    },
    dispose() {
      stopLoop();
      scene.traverse((o: Object3D) => {
        const m = o as Mesh;
        m.geometry?.dispose();
        const mat = m.material as Material | Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      });
      glow.dispose();
      logoMaterial.map?.dispose();
      logoImage.onload = null;
      renderer.dispose();
    },
  };
}
