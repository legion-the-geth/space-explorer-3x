import {
  type BufferGeometry,
  Mesh,
  NoColorSpace,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  WebGPURenderer,
} from 'three/webgpu';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { iceMaterial, surfaceTexture } from '../materials';
import { glossyIceMaterial } from '../glossyIce';
import { plateGeometry } from '../plates';
import type { IceMode, studyMap } from './study';

const descriptions = {
  A: 'La première lune de First Light, avec un relief de glace aux jonctions douces.',
  B: 'Plaques inclinées, arêtes fines et reflets blancs plus francs.',
  C: 'De longues fractures blanchies coupent la glace bleutée. La transparence est suggérée par la couleur.',
  D: 'La glace de C alterne entre des plaines lisses et des régions où les blocs de B se soulèvent.',
  E: 'La géométrie dessine les plaques sur la glace fissurée de C. First Light utilise ×2, soit le double de la surface moyenne de B.',
};
const names = ['first-light-v1:ice', 'banquise:02', 'banquise:03'] as const;
const factors = [2, 6, 8, 12] as const;
const modes: IceMode[] = ['A', 'B', 'C', 'D', 'E'];
function find<T extends Element>(selector: string) {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error('Missing ' + selector);
  return element;
}
const canvas = find<HTMLCanvasElement>('canvas');
const output = find<HTMLOutputElement>('output');
const input = find<HTMLInputElement>('#seed');
const sizes = find<HTMLElement>('#sizes');
const nav = document.querySelectorAll<HTMLButtonElement>('nav button');
const seeds = document.querySelectorAll<HTMLButtonElement>('#seeds button');
const area = factors.map((factor) => {
  const button = document.createElement('button');
  button.textContent = '×' + factor;
  sizes.append(button);
  return button;
});

function error(e: unknown) {
  console.error(e);
  output.textContent = 'Échec du rendu. Vérifie la console et le support WebGL 2.';
}
async function start() {
  const params = new URLSearchParams(location.search);
  const renderer = new WebGPURenderer({
    canvas,
    alpha: true,
    antialias: true,
    forceWebGL: params.has('webgl'),
  });
  await renderer.init();
  const backend = 'isWebGPUBackend' in renderer.backend ? 'WebGPU' : 'WebGL 2';
  const scene = new Scene();
  const camera = new PerspectiveCamera(6.7, 1, 0.1, 100);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minDistance = 7;
  controls.maxDistance = 60;
  controls.rotateSpeed = 0.32;
  controls.zoomSpeed = 0.46;
  const sphere = new SphereGeometry(1, 192, 128);
  function createMoon(data: ReturnType<typeof studyMap>) {
    const color = surfaceTexture(data.color);
    const detail = surfaceTexture(data.detail, NoColorSpace);
    const materials = {
      original: iceMaterial(color, detail),
      smooth: glossyIceMaterial(color, detail),
      flat: glossyIceMaterial(color, detail, true),
    };
    const moon = new Mesh<BufferGeometry>(sphere, materials.original);
    scene.add(moon);
    return { moon, materials, color, detail };
  }
  let resources: ReturnType<typeof createMoon> | undefined;
  let mode = modes.find((m) => m === params.get('mode')) ?? 'A';
  let seed: string = names[0];
  let factor = factors.find((value) => value === Number(params.get('factor'))) ?? 8;
  let worker: Worker | undefined;
  let current: { seed: string; mode: IceMode; count: number } | undefined;
  const reset = () => {
    camera.position.set(0.46, 0.08, 0.71).normalize().multiplyScalar(22);
    controls.update();
  };
  reset();
  function draw() {
    if (current) renderer.render(scene, camera);
  }
  controls.addEventListener('change', draw);
  find('button#reset').addEventListener('click', reset);
  const resize = new ResizeObserver(() => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = 6.7 / Math.min(1, camera.aspect);
    camera.updateProjectionMatrix();
    draw();
  });
  resize.observe(canvas);

  function show(count: number) {
    if (!resources) throw new Error('Missing ice maps');
    const { moon, materials } = resources;
    const flat = mode === 'E';
    const faces = Math.round(count / factor);
    const previous = moon.geometry;
    moon.geometry = flat ? plateGeometry(seed, faces) : sphere;
    if (previous !== sphere) previous.dispose();
    moon.material = flat ? materials.flat : mode === 'A' ? materials.original : materials.smooth;
    current = { seed, mode, count };
    draw();
    output.textContent = [backend, mode, flat ? faces + ' plaques' : seed]
      .filter(Boolean)
      .join(' · ');
  }
  function generate() {
    worker?.terminate();
    worker = undefined;
    nav.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    seeds.forEach((b, i) => b.setAttribute('aria-pressed', String(names[i] === seed)));
    area.forEach((b, i) => b.setAttribute('aria-pressed', String(factors[i] === factor)));
    sizes.hidden = mode !== 'E';
    find('#info').textContent = descriptions[mode];
    input.value = seed;
    // Resizing E's slabs only changes the mesh. Its maps are distinct from C's.
    if (current?.seed === seed && current.mode === mode) {
      show(current.count);
      return;
    }
    output.textContent = 'Calcul de la surface…';
    const task = new Worker(new URL('./study.worker.ts', import.meta.url), { type: 'module' });
    worker = task;
    task.onerror = (e) => {
      task.terminate();
      if (worker === task) error(e);
    };
    task.onmessage = ({ data }: MessageEvent<ReturnType<typeof studyMap>>) => {
      task.terminate();
      if (worker !== task) return;
      try {
        if (!resources) resources = createMoon(data);
        else {
          const { color, detail } = resources;
          color.image.data = data.color;
          detail.image.data = data.detail;
          color.needsUpdate = detail.needsUpdate = true;
        }
        show(data.count);
      } catch (e) {
        error(e);
      }
    };
    task.postMessage({ seed, mode });
  }
  nav.forEach(
    (b, i) =>
      (b.onclick = () => {
        mode = modes[i] ?? 'A';
        generate();
      })
  );
  seeds.forEach(
    (b, i) =>
      (b.onclick = () => {
        seed = names[i] ?? names[0];
        generate();
      })
  );
  area.forEach(
    (b, i) =>
      (b.onclick = () => {
        factor = factors[i] ?? 8;
        generate();
      })
  );
  find('form').addEventListener('submit', (e) => {
    e.preventDefault();
    seed = input.value.trim() || names[0];
    generate();
  });
  window.addEventListener('pagehide', (e) => {
    if (e.persisted) return;
    worker?.terminate();
    resize.disconnect();
    controls.dispose();
    if (resources) {
      const { moon, color, detail, materials } = resources;
      if (moon.geometry !== sphere) moon.geometry.dispose();
      color.dispose();
      detail.dispose();
      Object.values(materials).forEach((m) => m.dispose());
    }
    sphere.dispose();
    renderer.dispose();
  });
  generate();
}
start().catch(error);
