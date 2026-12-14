import {
  Data3DTexture,
  LinearFilter,
  Mesh,
  NoColorSpace,
  PerspectiveCamera,
  RepeatWrapping,
  Scene,
  SphereGeometry,
  Vector3,
  WebGPURenderer,
} from 'three/webgpu';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { firstLight, surfaceInputs } from '../../simulation/firstLight';
import { surfaceTexture } from '../materials';
import { slopeSize } from '../ocean';
import { oceanMaterial } from '../oceanMaterial';
import { oceanClouds } from '../oceanClouds';
import type { weatherMap } from '../oceanWeather';

function find<T extends Element>(selector: string) {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error('Missing ' + selector);
  return element;
}

const canvas = find<HTMLCanvasElement>('canvas');
const status = find('#status');
const form = find<HTMLFormElement>('form');
const motion = find<HTMLButtonElement>('#motion');
const params = new URLSearchParams(location.search);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const worker = new Worker(new URL('./ocean.worker.ts', import.meta.url), { type: 'module' });

function bake() {
  return new Promise<{
    map: Uint8Array;
    slopes: Uint8Array;
    weather: ReturnType<typeof weatherMap>;
  }>((resolve, reject) => {
    worker.onmessage = ({ data }) => resolve(data);
    worker.onerror = reject;
    worker.postMessage(surfaceInputs(firstLight.bodies, 'ocean').surfaceSeed);
  }).finally(() => worker.terminate());
}

async function start() {
  const forced = params.has('webgl');
  const renderer = new WebGPURenderer({ canvas, alpha: true, antialias: true, forceWebGL: forced });
  const [data] = await Promise.all([bake(), renderer.init()]);
  const gpu = 'isWebGPUBackend' in renderer.backend;
  const scene = new Scene();
  const camera = new PerspectiveCamera(6.7, 1, 0.1, 100);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minDistance = 6;
  controls.maxDistance = 55;
  controls.rotateSpeed = 0.34;
  controls.zoomSpeed = 0.48;

  // A local, star-relative frame for this isolated world. Only the camera orbits.
  const star = new Vector3(0.84, 0.46, -0.29).normalize();
  const map = surfaceTexture(data.map, NoColorSpace);
  const volume = new Data3DTexture(data.slopes, slopeSize, slopeSize, slopeSize);
  volume.wrapS = volume.wrapT = volume.wrapR = RepeatWrapping;
  volume.minFilter = volume.magFilter = LinearFilter;
  volume.needsUpdate = true;
  const weather = surfaceTexture(data.weather.bytes, NoColorSpace);
  const clouds = oceanClouds(weather, star);
  const water = oceanMaterial(map, volume, star, clouds.shadow);
  const sphere = new SphereGeometry(1, 256, 160);
  const shell = new Mesh(sphere, clouds.material);
  scene.add(new Mesh(sphere, water.material), shell);
  let speed = 0;
  let period = 0;
  let playing = !params.has('still') && !reduced.matches;
  let frame = 0;
  let lastTime = 0;

  function draw() {
    renderer.render(scene, camera);
  }

  function tick(now: number) {
    const elapsed = Math.max(0, now - lastTime);
    water.phase.value = (water.phase.value + elapsed * 0.0016) % (4 * Math.PI);
    if (shell.visible) clouds.motion.advance(elapsed / 1000, speed, period);
    lastTime = now;
    draw();
    frame = requestAnimationFrame(tick);
  }

  function syncMotion() {
    cancelAnimationFrame(frame);
    const visible =
      (water.shimmer.value > 0 && water.reflection.value > 0) ||
      (shell.visible && (speed > 0 || period > 0));
    motion.disabled = !visible || reduced.matches;
    motion.textContent = reduced.matches
      ? 'Mouvement réduit'
      : !visible
        ? 'Fixe'
        : playing
          ? 'Pause'
          : 'Animer';
    if (!playing || motion.disabled || document.hidden) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(tick);
  }

  const views = { day: 36, initial: 88, crescent: 136 };
  const presets = document.querySelectorAll<HTMLButtonElement>('nav button');
  function selectView(id?: string) {
    for (const button of presets) button.setAttribute('aria-pressed', String(button.id === id));
  }

  function pointAt(angle: number) {
    const tangent = new Vector3(0, 0, 1).addScaledVector(star, -star.z).normalize();
    const radians = (angle * Math.PI) / 180;
    camera.position
      .copy(star)
      .multiplyScalar(Math.cos(radians))
      .addScaledVector(tangent, Math.sin(radians))
      .multiplyScalar(20);
    controls.update();
  }

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = 6.7 / Math.min(1, camera.aspect);
    camera.updateProjectionMatrix();
    draw();
  }

  const drift = find<HTMLInputElement>('#drift');
  const spin = find<HTMLInputElement>('#spin');
  const rigid = find<HTMLButtonElement>('#rigid');
  const differential = find<HTMLButtonElement>('#differential');
  let differentialMode = true;
  const modes = form.querySelectorAll<HTMLButtonElement>('[data-weather]');
  function setWeather(mode: string) {
    shell.visible = mode !== 'clear';
    clouds.shadows.value = mode === 'shadows' ? 1 : 0;
    for (const button of modes) {
      button.setAttribute('aria-pressed', String(button.dataset.weather === mode));
    }
  }
  for (const button of modes) {
    button.addEventListener('click', () => {
      const mode = button.dataset.weather;
      if (!mode) throw new Error('Missing weather mode');
      setWeather(mode);
      syncMotion();
      draw();
    });
  }
  const defaultScale = 4;
  const scales = form.querySelectorAll<HTMLButtonElement>('[data-scale]');
  function setScale(scale: number) {
    water.fineness.value = scale;
    for (const button of scales) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.scale) === scale));
    }
  }
  for (const button of scales) {
    button.addEventListener('click', () => {
      setScale(Number(button.dataset.scale));
      draw();
    });
  }
  function slider(
    name: string,
    format = (value: number) => value.toLocaleString('fr-FR') + ' %',
    disabled = false
  ) {
    const input = find<HTMLInputElement>('#' + name);
    const output = find<HTMLOutputElement>('output[for="' + name + '"]');
    const min = Number(input.min);
    const value = input.valueAsNumber;
    input.disabled = disabled;
    input.style.setProperty('--fill', ((value - min) / (Number(input.max) - min)) * 100 + '%');
    output.value = format(value);
    input.setAttribute('aria-valuetext', output.value);
    return value;
  }

  function adjust() {
    for (const name of ['currents', 'reflection', 'shimmer'] as const) {
      water[name].value = slider(name) / 100;
    }
    const shift = data.weather.shifts[slider('coverage')];
    if (shift === undefined) throw new RangeError('Invalid cloud coverage');
    clouds.shift.value = shift;
    clouds.thickness.value = slider('thickness') / 100;
    shell.scale.setScalar(clouds.base + clouds.thickness.value);

    rigid.setAttribute('aria-pressed', String(!differentialMode));
    differential.setAttribute('aria-pressed', String(differentialMode));
    const driftRate = slider('speed', (v) => (drift.checked ? v + ' %' : 'Arrêt'), !drift.checked);
    const outer = slider('period', (v) => (spin.checked ? v + ' s' : 'Arrêt'), !spin.checked);
    speed = drift.checked ? driftRate / 100 : 0;
    period = spin.checked ? outer : 0;
    const acceleration = slider(
      'acceleration',
      (value) => {
        if (!spin.checked) return 'Arrêt';
        const factor = differentialMode ? value : 1;
        return '×' + factor.toLocaleString('fr-FR') + ' · ' + Math.round(outer / factor) + ' s';
      },
      !differentialMode || !spin.checked
    );
    clouds.motion.setAcceleration(differentialMode ? acceleration : 1);
    syncMotion();
    draw();
  }

  for (const button of [rigid, differential]) {
    button.addEventListener('click', () => {
      differentialMode = button === differential;
      adjust();
    });
  }

  for (const [id, angle] of Object.entries(views)) {
    find('#' + id).addEventListener('click', () => {
      pointAt(angle);
      selectView(id);
    });
  }
  pointAt(views.initial);
  selectView('initial');
  controls.addEventListener('change', () => {
    selectView();
    draw();
  });
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  form.addEventListener('input', adjust);
  form.addEventListener('reset', (event) => {
    // Apply defaults before reading the sliders back into the shader uniforms.
    event.preventDefault();
    for (const input of form.querySelectorAll('input')) {
      if (input.type === 'checkbox') input.checked = input.defaultChecked;
      else input.value = input.defaultValue;
    }
    differentialMode = true;
    setScale(defaultScale);
    setWeather('shadows');
    clouds.motion.reset();
    water.phase.value = 0;
    adjust();
  });
  motion.addEventListener('click', () => {
    playing = !playing;
    syncMotion();
  });
  reduced.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  window.addEventListener('pagehide', (event) => {
    if (event.persisted) return;
    cancelAnimationFrame(frame);
    document.removeEventListener('visibilitychange', syncMotion);
    reduced.removeEventListener('change', syncMotion);
    observer.disconnect();
    controls.dispose();
    map.dispose();
    volume.dispose();
    weather.dispose();
    clouds.material.dispose();
    sphere.dispose();
    water.material.dispose();
    renderer.dispose();
  });
  for (const field of document.querySelectorAll('fieldset')) field.disabled = false;
  find<HTMLButtonElement>('button[type=reset]').disabled = false;
  setScale(defaultScale);
  setWeather('shadows');
  resize();
  adjust();
  status.textContent = gpu ? 'WebGPU' : forced ? 'WebGL 2 forcé' : 'Repli WebGL 2';
}

start().catch((error) => {
  worker.terminate();
  console.error('First Light · Océan', error);
  status.textContent = 'Échec du rendu. Vérifie la console et le support WebGL 2.';
});
