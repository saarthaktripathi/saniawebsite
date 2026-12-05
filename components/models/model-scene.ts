import * as THREE from "three";
import { BUILDERS, type ModelVariant } from "./builders";

/**
 * Stage shared by every partnership and platform model: a SpotLight from above aimed at the model,
 * with a visible soft cone and a pool of light on the floor, key and rim lights, a damped lean
 * toward the pointer (add-mouse-driven-orbit), a one-time entrance and gentle idle motion.
 * One WebGL context; it renders only while running.
 */

export type ModelScene = {
  resize(width: number, height: number): void;
  setPointer(x: number, y: number): void;
  setPaused(paused: boolean): void;
  setRunning(running: boolean): void;
  dispose(): void;
};

const FOV = 30;

function poolTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, "rgba(255,255,255,0.85)");
  grad.addColorStop(0.45, "rgba(255,255,255,0.28)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createModelScene(opts: { canvas: HTMLCanvasElement; variant: ModelVariant; accent: string; reducedMotion: boolean; coarse: boolean }): ModelScene {
  const { canvas, variant, accent, reducedMotion, coarse } = opts;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);

  scene.add(new THREE.HemisphereLight("#ADB4E6", "#0B0E23", 0.9));
  const key = new THREE.DirectionalLight("#F0F0F2", 1.3);
  key.position.set(-4, 4, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight("#868FDA", 2.4);
  rim.position.set(5, 2, -6);
  scene.add(rim);

  // The spotlight: a real SpotLight on the model, a visible cone and a pool of light beneath it.
  const spot = new THREE.SpotLight("#FBFBFE", 140, 16, 0.46, 0.65, 1.6);
  spot.position.set(0, 7.5, 2.2);
  scene.add(spot);
  scene.add(spot.target);

  const coneMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color("#ADB4E6") }, uAccent: { value: new THREE.Color(accent) } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vUv = uv; vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform vec3 uAccent; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){
        float along = smoothstep(0.0, 1.0, vUv.y);           // bright at the lamp, fading toward the floor
        float edge = pow(abs(dot(vN, vV)), 1.4);              // soft sides
        vec3 col = mix(uAccent, uColor, along);
        gl_FragColor = vec4(col, along * edge * 0.16);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 3.3, 8.6, 48, 1, true), coneMat);
  cone.position.set(0, 3.2, 1);
  cone.rotation.x = -0.2;
  scene.add(cone);

  const pool = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 7),
    new THREE.MeshBasicMaterial({ map: poolTexture(), color: accent, transparent: true, opacity: 0.32, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  pool.rotation.x = -Math.PI / 2;
  scene.add(pool);

  const built = BUILDERS[variant]();
  const holder = new THREE.Group();
  holder.add(built.group);
  scene.add(holder);
  // Floor sits just under the model's lowest point.
  const box = new THREE.Box3().setFromObject(built.group);
  pool.position.y = Number.isFinite(box.min.y) ? box.min.y - 0.02 : -1.4;
  spot.target.position.set(0, (box.min.y + box.max.y) / 2, 0);

  let width = 1;
  let height = 1;
  let time = 0;
  let enter = reducedMotion ? 1 : 0;
  let paused = reducedMotion;
  let raf = 0;
  let last = 0;
  const pointerTarget = new THREE.Vector2();
  const pointer = new THREE.Vector2();
  const look = new THREE.Vector3(0, 0, 0);

  function place() {
    const aspect = width / height;
    const fit = built.fit * 1.12;
    const dist = fit / (Math.tan((FOV * Math.PI) / 360) * Math.min(aspect, 1));
    const lean = dist / 10;
    camera.position.set(-pointer.x * 0.5 * lean, 1.25 + pointer.y * 0.3 * lean, dist);
    look.set(camera.position.x * 0.42, 0.05 + (camera.position.y - 1.25) * 0.42, 0);
    camera.lookAt(look);
  }

  function update(dt: number) {
    if (!paused) time += dt;
    enter = Math.min(1, enter + dt / 1.6);
    const k = 1 - Math.exp(-3.3 * dt);
    pointer.x += (pointerTarget.x - pointer.x) * k;
    pointer.y += (pointerTarget.y - pointer.y) * k;
    // The model turns toward the pointer; its entrance settles it from below.
    const e = 1 - Math.pow(1 - enter, 3);
    holder.rotation.y = pointer.x * 0.45 + (paused ? 0 : Math.sin(time * 0.25) * 0.08);
    holder.rotation.x = pointer.y * 0.12;
    holder.position.y = (1 - e) * -0.35;
    holder.scale.setScalar(0.88 + 0.12 * e);
    built.update(time, dt, enter);
    place();
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - (last || now)) / 1000, 1 / 30);
    last = now;
    update(dt);
    renderer.render(scene, camera);
  }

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
    setPointer(x, y) {
      pointerTarget.set(THREE.MathUtils.clamp(x, -1, 1), THREE.MathUtils.clamp(y, -1, 1));
    },
    setPaused(p) {
      paused = p;
    },
    setRunning(on) {
      if (on && !raf) {
        last = 0;
        raf = requestAnimationFrame(frame);
      } else if (!on && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    dispose() {
      cancelAnimationFrame(raf);
      raf = 0;
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mats = (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) as THREE.Material[];
        for (const mat of mats) {
          for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose();
          mat.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
