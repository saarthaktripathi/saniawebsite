import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CapsuleGeometry,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  LatheGeometry,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SpotLight,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
} from "three";

/**
 * A procedural, stylized 3D person for the vertical heroes. Built from capsules and spheres (no
 * model files), dressed in the vertical's brand colours, standing on a lit disc under a spotlight.
 * It points at one of a few floating "points" with a two-bone arm IK (whichever arm is on that
 * side), cycles through them, and turns its head and upper body toward the pointer.
 */

export type FigureColors = {
  /** Jacket: the vertical's brand colour. */
  jacket: string;
  /** Trousers / darker outfit tone from the same scale. */
  trousers: string;
  /** Light tone from the same scale: rim light, marker glow, beam. */
  glow: string;
};

export type FigurePoint = { x: number; y: number; visible: boolean };

export type FigureSceneOptions = {
  canvas: HTMLCanvasElement;
  colors: FigureColors;
  pointCount: number;
  reducedMotion: boolean;
  coarse: boolean;
  /** Called after every rendered frame with each point's position in canvas pixels. */
  onFrame: (points: FigurePoint[]) => void;
  /** Called when the active point changes on its own (cycling). */
  onActive: (index: number) => void;
};

export type FigureScene = {
  resize(width: number, height: number): void;
  /** Pointer relative to the figure, roughly -1..1 on each axis; null when it leaves. */
  setPointer(p: { x: number; y: number } | null): void;
  /** A label is hovered/focused (index) or released (null). */
  setHover(index: number | null): void;
  setPaused(paused: boolean): void;
  setRunning(running: boolean): void;
  dispose(): void;
};

// Brand neutrals (Athens White and Black Russian scales, config/brand.ts).
const SHELL = "#B3B3B9";
const SHIRT = "#F0F0F2";
const SHOE = "#1C1A2C";
const DISC = "#171D4A";

const UP = new Vector3(0, 1, 0);
const FOV = 30;
const UPPER_ARM = 0.3;
const FOREARM = 0.29;

/** Points float around the figure: right-high, left-high, right-low, left-low. */
const POINT_LAYOUT = [
  new Vector3(1.12, 1.88, 0.38),
  new Vector3(-1.12, 1.8, 0.38),
  new Vector3(1.3, 1.08, 0.58),
  new Vector3(-1.28, 1.02, 0.52),
];

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

function glowTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.4, "rgba(255,255,255,0.35)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Orient a Y-aligned mesh so it spans from a to b. */
function span(mesh: Object3D, a: Vector3, b: Vector3) {
  const dir = new Vector3().subVectors(b, a);
  mesh.position.copy(a).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(UP, dir.normalize());
}

/**
 * Two-bone IK: from shoulder s toward target t, with the elbow bending toward `pole`.
 * Writes the elbow and hand positions. `reach` < 1 keeps a natural bend even when far.
 */
function solveArm(s: Vector3, t: Vector3, pole: Vector3, reach: number, elbow: Vector3, hand: Vector3) {
  const d = new Vector3().subVectors(t, s);
  const max = (UPPER_ARM + FOREARM) * reach;
  const dist = clamp(d.length(), 0.12, max);
  const dir = d.normalize();
  const cosA = clamp((UPPER_ARM * UPPER_ARM + dist * dist - FOREARM * FOREARM) / (2 * UPPER_ARM * dist), -1, 1);
  const sinA = Math.sqrt(1 - cosA * cosA);
  const bend = pole.clone().addScaledVector(dir, -pole.dot(dir));
  if (bend.lengthSq() < 1e-6) bend.set(0, -1, 0);
  bend.normalize();
  elbow.copy(s).addScaledVector(dir, UPPER_ARM * cosA).addScaledVector(bend, UPPER_ARM * sinA);
  hand.copy(s).addScaledVector(dir, dist);
}

export function createFigureScene(opts: FigureSceneOptions): FigureScene {
  const { canvas, colors, reducedMotion, coarse, onFrame, onActive } = opts;
  const pointCount = Math.max(1, Math.min(POINT_LAYOUT.length, opts.pointCount));
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = !coarse;

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 50);
  const glow = glowTexture();

  // ── Lights: low ambient, the spotlight from above, a rim in the vertical's light tone ─────
  scene.add(new HemisphereLight("#ADB4E6", "#0B0E23", 0.55));
  const spot = new SpotLight("#ffffff", 46, 9, 0.42, 0.65, 1.4);
  spot.position.set(0.15, 4.7, 1.3);
  spot.target.position.set(0, 0.9, 0);
  spot.castShadow = !coarse;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.bias = -0.0004;
  scene.add(spot, spot.target);
  const rim = new DirectionalLight(colors.glow, 2.6);
  rim.position.set(-2.5, 2.2, -3);
  scene.add(rim);
  const fill = new DirectionalLight("#868FDA", 0.9);
  fill.position.set(3, 1.5, 2.5);
  const face = new DirectionalLight("#F0F0F2", 0.85);
  face.position.set(0, 1.8, 5);
  face.target.position.set(0, 1.6, 0);
  scene.add(face, face.target);
  scene.add(fill);

  // Visible spotlight cone: brightest at the lamp, fading toward the floor and at its edges.
  const coneMat = new ShaderMaterial({
    uniforms: { uColor: { value: new Color("#F0F0F2") }, uOpacity: { value: 0.16 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vNormal; varying vec3 vView;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uOpacity;
      varying vec2 vUv; varying vec3 vNormal; varying vec3 vView;
      void main() {
        float along = pow(vUv.y, 1.6);
        float edge = pow(abs(dot(normalize(vNormal), normalize(vView))), 1.4);
        gl_FragColor = vec4(uColor, along * edge * uOpacity);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  });
  const cone = new Mesh(new ConeGeometry(1.35, 4.5, 48, 1, true), coneMat);
  cone.position.set(0.08, 4.7 - 2.25, 0.65);
  cone.rotation.x = -0.14;
  scene.add(cone);

  // ── Disc and light pool ──────────────────────────────────────────────────────────────────
  const disc = new Mesh(new CylinderGeometry(0.86, 0.92, 0.07, 72), new MeshPhysicalMaterial({ color: DISC, roughness: 0.35, metalness: 0.2, clearcoat: 0.6 }));
  disc.position.y = -0.035;
  disc.receiveShadow = true;
  scene.add(disc);
  const discRing = new Mesh(new TorusGeometry(0.885, 0.012, 12, 120), new MeshBasicMaterial({ color: colors.glow }));
  discRing.rotation.x = Math.PI / 2;
  discRing.position.y = 0.002;
  scene.add(discRing);
  const pool = new Mesh(new PlaneGeometry(2.6, 2.6), new MeshBasicMaterial({ map: glow, color: "#ADB4E6", transparent: true, opacity: 0.32, depthWrite: false, blending: AdditiveBlending }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.006;
  scene.add(pool);

  // ── The figure: a designer mannequin in a tailored jacket ───────────────────────────────
  const shell = new MeshPhysicalMaterial({ color: SHELL, roughness: 0.62, clearcoat: 0.25, clearcoatRoughness: 0.6 });
  const jacket = new MeshPhysicalMaterial({ color: colors.jacket, roughness: 0.45, clearcoat: 0.35, clearcoatRoughness: 0.5, sheen: 0.5, sheenColor: new Color(colors.glow) });
  const jacketDeep = jacket.clone();
  jacketDeep.color.multiplyScalar(0.7);
  jacketDeep.side = DoubleSide;
  const trousers = new MeshPhysicalMaterial({ color: colors.trousers, roughness: 0.6 });
  const shoe = new MeshPhysicalMaterial({ color: SHOE, roughness: 0.4, clearcoat: 0.6 });
  const shirt = new MeshPhysicalMaterial({ color: SHIRT, roughness: 0.6, side: DoubleSide });
  const visorMat = new MeshPhysicalMaterial({
    color: colors.glow,
    emissive: colors.glow,
    emissiveIntensity: 0.3,
    roughness: 0.1,
    metalness: 0.15,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    side: DoubleSide,
  });

  const figure = new Group();
  scene.add(figure);
  const add = (parent: Object3D, mesh: Mesh) => {
    mesh.castShadow = !coarse;
    parent.add(mesh);
    return mesh;
  };

  // Legs (static) and feet.
  for (const side of [-1, 1]) {
    const x = side * 0.105;
    const thigh = add(figure, new Mesh(new CapsuleGeometry(0.096, 0.32, 8, 20), trousers));
    span(thigh, new Vector3(x, 0.93, 0), new Vector3(x * 1.05, 0.5, 0.01));
    const shin = add(figure, new Mesh(new CapsuleGeometry(0.078, 0.34, 8, 20), trousers));
    span(shin, new Vector3(x * 1.05, 0.5, 0.01), new Vector3(x * 1.08, 0.1, 0));
    const foot = add(figure, new Mesh(new CapsuleGeometry(0.06, 0.13, 6, 16), shoe));
    foot.position.set(x * 1.1, 0.055, 0.06);
    foot.rotation.x = Math.PI / 2;
  }

  // Hips sway; the spine (torso, shoulders, head) turns on top of them.
  const hips = new Group();
  hips.position.y = 0.95;
  figure.add(hips);
  const pelvis = add(hips, new Mesh(new CapsuleGeometry(0.135, 0.1, 8, 24), trousers));
  pelvis.rotation.z = Math.PI / 2;
  pelvis.scale.set(1, 1, 0.8);

  const spine = new Group();
  hips.add(spine);
  // Tapered jacket: a turned profile, broad at the chest, in at the waist, flared at the hem.
  const torsoProfile = [
    [0, -0.03],
    [0.2, -0.03],
    [0.212, 0.02],
    [0.19, 0.16],
    [0.182, 0.22],
    [0.198, 0.34],
    [0.228, 0.46],
    [0.238, 0.53],
    [0.215, 0.585],
    [0.15, 0.625],
    [0.085, 0.645],
    [0, 0.65],
  ].map(([x, y]) => new Vector2(x, y));
  const torso = add(spine, new Mesh(new LatheGeometry(torsoProfile, 56), jacket));
  torso.scale.set(1.08, 1, 0.7);
  const hem = add(spine, new Mesh(new CylinderGeometry(0.207, 0.214, 0.045, 56, 1, true), jacketDeep));
  hem.position.y = -0.005;
  hem.scale.set(1.09, 1, 0.71);
  // Shirt V and collar.
  const vee = add(spine, new Mesh(new CircleGeometry(0.058, 3), shirt));
  vee.position.set(0, 0.565, 0.158);
  vee.rotation.set(-0.3, 0, Math.PI / 6);
  vee.scale.set(1, 1.35, 1);
  const collar = add(spine, new Mesh(new TorusGeometry(0.068, 0.02, 10, 32), jacketDeep));
  collar.position.y = 0.638;
  collar.rotation.x = Math.PI / 2;

  const neck = add(spine, new Mesh(new CylinderGeometry(0.048, 0.054, 0.11, 24), shell));
  neck.position.y = 0.685;

  // Head: a matte, slightly egg-shaped mannequin head with a glossy visor band that leads the gaze.
  const headPivot = new Group();
  headPivot.position.y = 0.73;
  spine.add(headPivot);
  const headGeo = new SphereGeometry(0.13, 56, 44);
  {
    // Narrow the chin and keep the crown full.
    const pos = headGeo.getAttribute("position") as BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 0.13;
      const k = y < 0 ? 1 + y * 0.18 : 1;
      pos.setX(i, pos.getX(i) * k);
      pos.setZ(i, pos.getZ(i) * k);
    }
    headGeo.computeVertexNormals();
  }
  const head = add(headPivot, new Mesh(headGeo, shell));
  head.position.y = 0.14;
  head.scale.set(0.88, 1.14, 0.96);
  const visorPivot = new Group();
  visorPivot.position.copy(head.position);
  visorPivot.scale.copy(head.scale);
  headPivot.add(visorPivot);
  const visor = add(visorPivot, new Mesh(new SphereGeometry(0.1335, 48, 8, Math.PI / 2 - 0.95, 1.9, Math.PI * 0.44, Math.PI * 0.12), visorMat));
  visor.castShadow = false;

  // Shoulder caps ride the spine; arm segments are placed in figure space by the IK.
  const shoulderAnchors = [-1, 1].map((side) => {
    const a = new Object3D();
    a.position.set(side * 0.245, 0.55, 0);
    spine.add(a);
    const cap = add(spine, new Mesh(new SphereGeometry(0.08, 24, 18), jacket));
    cap.position.copy(a.position);
    cap.scale.set(1, 0.8, 0.92);
    return a;
  });
  type Arm = { upper: Mesh; fore: Mesh; elbowJoint: Mesh; hand: Mesh; finger: Mesh; s: Vector3; e: Vector3; h: Vector3; target: Vector3 };
  const arms: Arm[] = [0, 1].map(() => {
    const hand = add(figure, new Mesh(new SphereGeometry(0.05, 24, 18), shell));
    hand.scale.set(0.82, 1.25, 0.58); // a rounded mitt
    return {
      upper: add(figure, new Mesh(new CapsuleGeometry(0.058, UPPER_ARM - 0.06, 8, 18), jacket)),
      fore: add(figure, new Mesh(new CapsuleGeometry(0.05, FOREARM - 0.05, 8, 18), jacket)),
      elbowJoint: add(figure, new Mesh(new SphereGeometry(0.056, 16, 12), jacket)),
      hand,
      finger: add(figure, new Mesh(new CapsuleGeometry(0.016, 0.06, 4, 10), shell)),
      s: new Vector3(),
      e: new Vector3(),
      h: new Vector3(),
      target: new Vector3(),
    };
  });
  // Index 0 = figure's left (screen left, x < 0), 1 = right.

  // ── Points and the pointing beam ───────────────────────────────────────────────────────
  type Marker = { group: Group; core: Mesh; halo: Sprite; ring: Mesh; pulse: number };
  const markers: Marker[] = POINT_LAYOUT.slice(0, pointCount).map((p) => {
    const group = new Group();
    group.position.copy(p);
    const core = new Mesh(new SphereGeometry(0.055, 20, 16), new MeshBasicMaterial({ color: "#F0F0F2" }));
    const halo = new Sprite(new SpriteMaterial({ map: glow, color: colors.glow, transparent: true, opacity: 0.55, depthWrite: false, blending: AdditiveBlending }));
    halo.scale.setScalar(0.42);
    const ring = new Mesh(new TorusGeometry(0.11, 0.008, 8, 48), new MeshBasicMaterial({ color: colors.glow, transparent: true, opacity: 0.8 }));
    group.add(core, halo, ring);
    scene.add(group);
    return { group, core, halo, ring, pulse: 0 };
  });
  const beamGeo = new BufferGeometry();
  beamGeo.setAttribute("position", new BufferAttribute(new Float32Array(6), 3));
  const beamMat = new LineBasicMaterial({ color: colors.glow, transparent: true, opacity: 0.55 });
  const beam = new Line(beamGeo, beamMat);
  beam.frustumCulled = false;
  scene.add(beam);

  // ── State ────────────────────────────────────────────────────────────────────────────────
  let width = 1;
  let height = 1;
  let time = 0;
  let paused = reducedMotion;
  let running = false;
  let raf = 0;
  let last = 0;
  let active = 0;
  let hover: number | null = null;
  let cycle = 0;
  let pointer: { x: number; y: number } | null = null;
  const look = { yaw: 0, pitch: 0, spineYaw: 0 };
  const tmp = new Vector3();
  const tip = new Vector3();
  const q = new Quaternion();
  let snap = true; // first frame lands every damped value at once

  function restTarget(side: number, out: Vector3) {
    // A relaxed hand beside the hip (elbow softly bent), swinging a little with the breath.
    return out.set(side * 0.29, 0.98 + Math.sin(time * 1.2 + side) * 0.008, 0.03);
  }

  function update(dt: number) {
    if (!paused) {
      time += dt;
      if (hover === null && !reducedMotion) {
        cycle += dt;
        if (cycle > 3.2) {
          cycle = 0;
          active = (active + 1) % markers.length;
          onActive(active);
        }
      }
    }
    const current = hover ?? active;
    const k = (lambda: number) => (snap ? 1 : 1 - Math.exp(-lambda * dt));

    // Breath and weight shift.
    hips.position.x = Math.sin(time * 0.5) * 0.012;
    hips.rotation.z = Math.sin(time * 0.5) * 0.02;
    spine.scale.y = 1 + Math.sin(time * 1.7) * 0.006;

    // Look: at the pointer when it is near, otherwise at the active point.
    const mp = markers[current]!.group.position;
    const pointYaw = Math.atan2(mp.x, 1.6);
    const pointPitch = (mp.y - 1.75) * 0.35;
    const wantYaw = pointer ? clamp(pointer.x * 0.75, -0.7, 0.7) : pointYaw * 0.8;
    const wantPitch = pointer ? clamp(-pointer.y * 0.35, -0.3, 0.3) : clamp(-pointPitch, -0.25, 0.25);
    look.yaw += (wantYaw - look.yaw) * k(5);
    look.pitch += (wantPitch - look.pitch) * k(5);
    look.spineYaw += ((pointer ? pointer.x * 0.22 : 0) + pointYaw * 0.18 - look.spineYaw) * k(3.5);
    headPivot.rotation.set(look.pitch, look.yaw, 0);
    spine.rotation.y = look.spineYaw;
    // The visor leads the head a little, like eyes ahead of a turn.
    visorPivot.rotation.set(clamp(look.pitch * 0.25, -0.08, 0.08), clamp(look.yaw * 0.3, -0.22, 0.22), 0);

    figure.updateMatrixWorld(true);

    // Arms: the arm on the active point's side points; the other relaxes.
    const pointSide = mp.x < 0 ? 0 : 1;
    arms.forEach((arm, i) => {
      const side = i === 0 ? -1 : 1;
      shoulderAnchors[i]!.getWorldPosition(arm.s);
      const pointing = i === pointSide;
      const want = pointing ? tmp.copy(mp) : restTarget(side, tmp);
      arm.target.lerp(want, k(pointing ? 7 : 9));
      const pole = pointing ? new Vector3(side * 0.25, -1, -0.45) : new Vector3(side * 0.35, 0.1, -1);
      solveArm(arm.s, arm.target, pole, pointing ? 0.97 : 1, arm.e, arm.h);
      span(arm.upper, arm.s, arm.e);
      span(arm.fore, arm.e, arm.h);
      arm.elbowJoint.position.copy(arm.e);
      // Mitt along the forearm; the pointing hand extends its index finger.
      const fdir = tmp.subVectors(arm.h, arm.e).normalize();
      q.setFromUnitVectors(UP, fdir);
      arm.hand.position.copy(arm.h).addScaledVector(fdir, 0.035);
      arm.hand.quaternion.copy(q);
      arm.finger.visible = pointing;
      arm.finger.position.copy(arm.h).addScaledVector(fdir, 0.115);
      arm.finger.quaternion.copy(q);
      if (pointing) tip.copy(arm.h).addScaledVector(fdir, 0.16);
    });

    // Beam from fingertip to the point.
    const arr = (beam.geometry.getAttribute("position") as BufferAttribute).array as Float32Array;
    arr.set([tip.x, tip.y, tip.z, mp.x, mp.y, mp.z]);
    beam.geometry.getAttribute("position").needsUpdate = true;
    beamMat.opacity = 0.5;

    // Markers: the active one glows and pulses; rings face the camera.
    markers.forEach((m, i) => {
      const on = i === current;
      m.pulse += ((on ? 1 : 0) - m.pulse) * k(6);
      const beat = reducedMotion || paused ? 0 : (Math.sin(time * 4) + 1) * 0.5;
      m.group.position.y = POINT_LAYOUT[i]!.y + (reducedMotion ? 0 : Math.sin(time * 1.3 + i * 1.7) * 0.03);
      m.core.scale.setScalar(1 + m.pulse * 0.35);
      (m.halo.material as SpriteMaterial).opacity = 0.35 + m.pulse * (0.45 + beat * 0.2);
      m.halo.scale.setScalar(0.38 + m.pulse * (0.3 + beat * 0.12));
      m.ring.quaternion.copy(camera.quaternion);
      m.ring.scale.setScalar(1 + m.pulse * (0.4 + beat * 0.35));
      (m.ring.material as MeshBasicMaterial).opacity = 0.35 + m.pulse * 0.55;
    });
    snap = false;
  }

  function fitCamera() {
    // Keep the figure and every point in frame at any aspect.
    const aspect = width / height;
    const halfH = 1.26;
    const halfW = 1.56;
    const t = Math.tan((FOV * Math.PI) / 360);
    const dist = Math.max(halfH / t, halfW / (t * aspect));
    camera.position.set(0, 1.35, dist);
    camera.lookAt(0, 1.12, 0);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }

  const projected: FigurePoint[] = markers.map(() => ({ x: 0, y: 0, visible: true }));
  function render() {
    renderer.render(scene, camera);
    markers.forEach((m, i) => {
      m.group.getWorldPosition(tmp).project(camera);
      const p = projected[i]!;
      p.x = (tmp.x * 0.5 + 0.5) * width;
      p.y = (-tmp.y * 0.5 + 0.5) * height;
      p.visible = tmp.z < 1;
    });
    onFrame(projected);
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - (last || now)) / 1000, 0.1);
    last = now;
    update(dt);
    render();
  }

  function renderStill() {
    update(1 / 60);
    render();
  }

  return {
    resize(w, h) {
      width = Math.max(1, w);
      height = Math.max(1, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2));
      renderer.setSize(width, height, false);
      fitCamera();
      snap = true;
      renderStill();
    },
    setPointer(p) {
      pointer = reducedMotion ? null : p;
    },
    setHover(index) {
      hover = index === null ? null : clamp(index, 0, markers.length - 1);
      if (index !== null) {
        active = hover ?? active;
        cycle = 0;
      }
      if (reducedMotion) {
        snap = true;
        renderStill();
      }
    },
    setPaused(p) {
      paused = p || reducedMotion;
    },
    setRunning(on) {
      if (on === running) return;
      running = on;
      if (running && !reducedMotion) {
        last = 0;
        raf = requestAnimationFrame(frame);
      } else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    dispose() {
      cancelAnimationFrame(raf);
      scene.traverse((o) => {
        const m = o as Mesh;
        m.geometry?.dispose();
        const mat = m.material as Material | Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      });
      glow.dispose();
      renderer.dispose();
    },
  };
}
