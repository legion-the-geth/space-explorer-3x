import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  PerspectiveCamera,
  Points,
  PointsNodeMaterial,
  Scene,
  SphereGeometry,
  Vector3,
  WebGPURenderer,
} from 'three/webgpu';
import { uniform } from 'three/tsl';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SeededRandom } from '../../game/generation/SeededRandom';
import { firstLight, surfaceInputs } from '../../simulation/firstLight';
import { globeDiameter } from '../relief';
import { solarMaterial } from './solarMaterial';
import { plasma } from './solarPlasma';
import { solarSheets } from './solarSheets';

function find<T extends Element>(selector: string) {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error('Missing ' + selector);
  return element;
}

const seed = surfaceInputs(firstLight.bodies, 'star').surfaceSeed;
const params = new URLSearchParams(location.search);
const status = find('#status');
const canvas = find<HTMLCanvasElement>('canvas');
const form = find<HTMLFormElement>('form');
const timeline = find<HTMLElement>('#timeline');
const phase = find<HTMLInputElement>('#phase');
const time = find<HTMLOutputElement>('output[for="phase"]');
const motion = find<HTMLButtonElement>('#motion');
const rotation = find<HTMLInputElement>('#rotation');
const activity = form.querySelectorAll<HTMLButtonElement>('[data-plasma]');
const absorb = find<HTMLInputElement>('#absorb');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const worker = new Worker(new URL('./solar.worker.ts', import.meta.url), { type: 'module' });

function sky() {
  const rng = new SeededRandom(seed + ':sky');
  const coords: number[] = [];
  const colors: number[] = [];
  for (let i = 0; i < 24000; i++) {
    const point = new Vector3().setFromSphericalCoords(
      84,
      Math.acos(rng.range(-1, 1)),
      rng.range(0, 2 * Math.PI)
    );
    coords.push(...point.toArray());
    const strength = 0.075 + 0.78 * rng.random() ** 4;
    colors.push(strength * 0.56, strength * 0.79, strength);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(coords, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  return new Points(
    geometry,
    new PointsNodeMaterial({ size: 1, sizeAttenuation: false, vertexColors: true })
  );
}

async function start() {
  const forced = params.has('webgl');
  const renderer = new WebGPURenderer({ canvas, antialias: true, forceWebGL: forced });
  const data = new Promise<Uint8Array>((resolve, reject) => {
    worker.onmessage = ({ data }) => resolve(data);
    worker.onerror = reject;
    worker.postMessage(seed);
  });
  const [bytes] = await Promise.all([data, renderer.init()]);
  worker.terminate();
  const scene = new Scene();
  renderer.setClearColor(0x02060d, 1);
  const camera = new PerspectiveCamera(12, 1, 0.1, 150);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minDistance = 3.2;
  controls.maxDistance = 40;
  controls.rotateSpeed = 0.32;
  controls.zoomSpeed = 0.52;
  const projectionClock = uniform(0);
  const convectionClock = uniform(0);
  const star = solarMaterial(bytes, convectionClock);
  const arches = plasma(seed, 'arches', projectionClock);
  const filaments = plasma(seed, 'threads', projectionClock, arches.intensity);
  const jets = plasma(seed, 'jets', projectionClock, arches.intensity);
  const sheets = solarSheets(
    seed,
    false,
    star.volume,
    projectionClock,
    arches.intensity,
    filaments.absorption
  );
  const sprays = solarSheets(
    seed,
    true,
    star.volume,
    projectionClock,
    jets.intensity,
    filaments.absorption
  );
  const globe = new Mesh(new SphereGeometry(1, 256, 160), star.surface);
  const shell = new Mesh(new SphereGeometry(1.65, 128, 80), star.corona);
  const body = new Group();
  body.add(globe, shell, arches.mesh, filaments.mesh, jets.mesh, sheets, sprays);
  const stars = sky();
  scene.add(stars, body);

  const settings = {
    granules: star.granules,
    ivory: star.ivory,
    shimmer: star.shimmer,
    spots: star.spots,
    spotCount: star.spotCount,
    spotSize: star.spotSize,
    glow: star.glow,
    arches: arches.intensity,
    jets: jets.intensity,
    convectionSpeed: uniform(1),
    speed: uniform(1),
  };
  const hemera: Partial<Record<keyof typeof settings, number>> = {
    granules: 120,
    ivory: 90,
    shimmer: 20,
    jets: 50,
    convectionSpeed: 110,
    speed: 15,
  };
  const profiles = form.querySelectorAll<HTMLButtonElement>('[data-profile]');
  const shortcuts = form.querySelectorAll<HTMLButtonElement>('[data-shimmer]');
  const sliders = Object.entries(settings).map(([id, node]) => {
    const input = find<HTMLInputElement>('#' + id);
    return {
      input,
      output: find<HTMLOutputElement>('output[for="' + id + '"]'),
      node,
      valueFor: (active: boolean) => {
        const initial = input.defaultValue;
        return active ? String(hemera[id as keyof typeof settings] ?? initial) : initial;
      },
      percent: id !== 'spotCount',
    };
  });
  const diameter = find<HTMLOutputElement>('#diameter');
  const views = form.querySelectorAll<HTMLButtonElement>('[data-view]');
  let plasmaMode = 'base';
  let playing = !params.has('still');
  let frame = 0;
  let previous = 0;
  let lost = false;
  let focal = 0;
  let offset = 0;
  let vertical = 0;
  function report(error: unknown) {
    lost = true;
    cancelAnimationFrame(frame);
    fail(error);
  }
  renderer.onDeviceLost = report;
  function draw() {
    if (lost || !focal) return;
    stars.position.copy(camera.position);
    star.eye.value.copy(camera.position).applyAxisAngle(body.up, -body.rotation.y);
    for (const layer of [arches, filaments, jets]) {
      layer.eye.value.copy(star.eye.value);
    }
    const curtains = plasmaMode === 'nappes';
    arches.mesh.visible = plasmaMode === 'base' && arches.intensity.value > 0;
    filaments.mesh.visible = plasmaMode === 'fils' && arches.intensity.value > 0;
    jets.mesh.visible = !curtains && jets.intensity.value > 0;
    sheets.visible = curtains && arches.intensity.value > 0;
    sprays.visible = curtains && jets.intensity.value > 0;
    shell.visible = star.glow.value > 0;
    diameter.value = Math.round(globeDiameter(controls.getDistance(), focal)) + ' px';
    try {
      renderer.render(scene, camera);
    } catch (error) {
      report(error);
    }
  }

  function tick(now: number) {
    const dt = (now - previous) / 1000;
    previous = now;
    // Integrate each rate to preserve both phases when a slider moves.
    convectionClock.value += dt * settings.convectionSpeed.value;
    projectionClock.value += dt * settings.speed.value;
    if (rotation.checked) body.rotation.y += (dt * Math.PI) / 600;
    draw();
    if (!lost) frame = requestAnimationFrame(tick);
  }
  function showPhase() {
    phase.style.setProperty('--fill', (phase.valueAsNumber / Number(phase.max)) * 100 + '%');
    time.value = phase.value + ' s';
  }
  function syncMotion() {
    cancelAnimationFrame(frame);
    timeline.hidden = playing && !reduced.matches;
    if (!timeline.hidden) {
      phase.max = String(Math.max(12, Math.ceil(projectionClock.value / 12) * 12));
      phase.valueAsNumber = projectionClock.value;
      showPhase();
    }
    motion.disabled = reduced.matches;
    motion.textContent = reduced.matches ? 'Mouvement réduit' : playing ? 'Pause' : 'Animer';
    if (lost || !playing || document.hidden || reduced.matches) return;
    previous = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio, Math.sqrt(4_000_000 / (w * h))));
    renderer.setSize(w, h, false);
    camera.fov = 12 / Math.min(1, w / h);
    camera.setViewOffset(w, h, offset * Math.min(w, h), vertical * Math.min(w, h), w, h);
    focal = (h * camera.projectionMatrix.elements[5]) / 2;
    draw();
  }
  function pointAt(view: string) {
    const arc = view === 'arc',
      jet = view === 'jet',
      disc = view === 'disque';
    offset = arc ? 0.58 : jet ? -0.84 : disc ? 0.1 : 0;
    vertical = arc ? -0.48 : jet ? -0.12 : disc ? -0.74 : 0;
    camera.position.set(0, 0, arc ? 6.7 : jet ? 5.7 : disc ? 4.25 : 13.6);
    if (disc) camera.position.applyAxisAngle(new Vector3(1, 0, 0), -0.25);
    if (arc || jet || disc)
      camera.position.applyAxisAngle(body.up, body.rotation.y + (disc ? 1.21 : 0));
    controls.update();
    for (const button of views)
      button.setAttribute('aria-pressed', String(button.dataset.view === view));
    resize();
  }
  function adjust() {
    for (const { input, output, node, percent } of sliders) {
      node.value = input.valueAsNumber / (percent ? 100 : 1);
      input.style.setProperty(
        '--fill',
        (100 * (input.valueAsNumber - Number(input.min))) /
          (Number(input.max) - Number(input.min)) +
          '%'
      );
      output.value = input.value + (percent ? ' %' : '');
    }
    const calm = !arches.intensity.value && !jets.intensity.value;
    const low =
      plasmaMode === 'nappes' && arches.intensity.value === 0.2 && jets.intensity.value === 0.2;
    const selected = calm ? 'calme' : low ? 'rasant' : plasmaMode;
    for (const button of activity)
      button.setAttribute('aria-pressed', String(button.dataset.plasma === selected));
    absorb.disabled =
      plasmaMode === 'base' || calm || (plasmaMode === 'fils' && arches.intensity.value === 0);
    filaments.absorption.value = absorb.checked ? 1 : 0;
    for (const button of shortcuts)
      button.setAttribute(
        'aria-pressed',
        String(Number(button.dataset.shimmer) === settings.shimmer.value * 100)
      );
    for (const button of profiles) {
      const active = button.dataset.profile === 'hemera';
      const matches = sliders.every(({ input, valueFor }) => input.value === valueFor(active));
      button.setAttribute(
        'aria-pressed',
        String(matches && plasmaMode === (active ? 'fils' : 'base') && (!active || absorb.checked))
      );
    }
    draw();
  }
  function applyProfile(active: boolean) {
    for (const { input, valueFor } of sliders) input.value = valueFor(active);
    plasmaMode = active ? 'fils' : 'base';
    absorb.checked = active;
    adjust();
  }
  function choosePlasma(mode: string) {
    const low = mode === 'rasant';
    const calm = mode === 'calme';
    plasmaMode = low || calm ? 'nappes' : mode;
    find<HTMLInputElement>('#arches').value = calm ? '0' : low ? '20' : '100';
    find<HTMLInputElement>('#jets').value = calm ? '0' : low ? '20' : '50';
    absorb.checked = mode !== 'base';
    adjust();
  }
  for (const button of activity)
    button.addEventListener('click', () => choosePlasma(button.dataset.plasma ?? 'base'));
  for (const button of profiles)
    button.addEventListener('click', () => applyProfile(button.dataset.profile === 'hemera'));
  for (const button of shortcuts)
    button.addEventListener('click', () => {
      find<HTMLInputElement>('#shimmer').value = button.dataset.shimmer ?? '0';
      adjust();
    });
  for (const button of views)
    button.addEventListener('click', () => pointAt(button.dataset.view ?? 'globe'));
  controls.addEventListener('change', () => {
    for (const button of views) button.setAttribute('aria-pressed', 'false');
    draw();
  });
  form.addEventListener('input', (event) => {
    if (event.target === phase) {
      projectionClock.value = phase.valueAsNumber;
      showPhase();
      draw();
    } else adjust();
  });
  form.addEventListener('reset', (event) => {
    event.preventDefault();
    rotation.checked = true;
    convectionClock.value = 0;
    projectionClock.value = 0;
    body.rotation.y = 0;
    applyProfile(false);
    syncMotion();
    pointAt('globe');
  });
  motion.addEventListener('click', () => {
    playing = !playing;
    syncMotion();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') find('main').classList.remove('clean');
    if (
      event.key.toLowerCase() === 'h' &&
      !event.repeat &&
      !event.ctrlKey &&
      !event.altKey &&
      !event.metaKey
    )
      find('main').classList.toggle('clean');
  });
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  document.addEventListener('visibilitychange', syncMotion);
  reduced.addEventListener('change', syncMotion);
  window.addEventListener('pagehide', (event) => {
    if (event.persisted) return;
    cancelAnimationFrame(frame);
    observer.disconnect();
    controls.dispose();
    document.removeEventListener('visibilitychange', syncMotion);
    reduced.removeEventListener('change', syncMotion);
    for (const object of [
      globe,
      shell,
      arches.mesh,
      filaments.mesh,
      jets.mesh,
      sheets,
      sprays,
      stars,
    ]) {
      object.geometry.dispose();
      object.material.dispose();
    }
    star.volume.dispose();
    renderer.dispose();
  });
  for (const field of form.querySelectorAll('fieldset')) field.disabled = false;
  const seconds = Number(params.get('t'));
  if (Number.isFinite(seconds) && seconds >= 0 && seconds <= 86400) {
    convectionClock.value = seconds;
    projectionClock.value = seconds;
    body.rotation.y = (seconds * Math.PI) / 600;
  }
  const variant = Array.from(activity).find(
    (button) => button.dataset.plasma === params.get('plasma')
  );
  applyProfile(params.get('profil') === 'hemera' || (!!variant && !params.has('profil')));
  if (variant && !params.has('profil')) {
    find<HTMLInputElement>('#spotCount').value = '10';
    find<HTMLInputElement>('#spotSize').value = '80';
  }
  const shimmer = params.get('scintillement');
  if (shimmer && ['0', '20', '40'].includes(shimmer))
    find<HTMLInputElement>('#shimmer').value = shimmer;
  if (params.get('fils') === '0') plasmaMode = 'base';
  if (variant?.dataset.plasma) choosePlasma(variant.dataset.plasma);
  if (params.get('absorption') === '0') absorb.checked = false;
  adjust();
  pointAt(params.get('vue') ?? 'globe');
  syncMotion();
  if (!lost)
    status.textContent =
      'isWebGPUBackend' in renderer.backend ? 'WebGPU' : forced ? 'WebGL 2 forcé' : 'Repli WebGL 2';
}

function fail(error: unknown) {
  worker.terminate();
  console.error('First Light · Photosphère', error);
  status.setAttribute('role', 'alert');
  status.textContent = 'Rendu indisponible. Vérifie la console et le support WebGL 2.';
}
start().catch(fail);
