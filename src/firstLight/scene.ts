import {
  Mesh,
  NoColorSpace,
  PerspectiveCamera,
  RingGeometry,
  Scene,
  SphereGeometry,
  WebGPURenderer,
  Vector3,
} from 'three/webgpu';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { firstLight, surfaceInputs } from '../simulation/firstLight';
import type { cloudMap, moonMap } from './surfaces';
import { glossyIceMaterial } from './glossyIce';
import { plateGeometry } from './plates';
import { cloudControls } from './clouds';
import type { CloudProfile } from './cloudSettings';
import { initialCamera, moonDistance, moonRadius } from './geometry';
import {
  giantMaterial,
  inclination,
  inner,
  outer,
  ringAxis,
  ringMaterial,
  surfaceTexture,
  tilt,
} from './materials';

export type Target = 'giant' | 'ice';

export function observe(
  canvas: HTMLCanvasElement,
  forceWebGL: boolean,
  ready: (backend: string) => void,
  failed: (message: string) => void
) {
  const scene = new Scene();
  const camera = new PerspectiveCamera(6.7, 1, 0.003, 150);
  const renderer = new WebGPURenderer({ canvas, forceWebGL, antialias: true, alpha: true });
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.rotateSpeed = 0.24;
  controls.zoomSpeed = 0.48;
  const worker = new Worker(new URL('./surfaces.worker.ts', import.meta.url), { type: 'module' });
  let active: Target = 'giant';
  let disposed = false;
  let initialized = false;
  let lost = false;
  const clouds = cloudControls();
  let playing = false;
  let frame = 0;
  let lastTime = 0;
  const resources: { dispose(): void }[] = [];

  function tick(now: number) {
    if (disposed || lost) return;
    clouds.phase.value = (clouds.phase.value + Math.max(0, now - lastTime) / 16000) % 1;
    lastTime = now;
    draw();
    frame = requestAnimationFrame(tick);
  }

  function syncMotion() {
    cancelAnimationFrame(frame);
    if (!initialized || !playing || active !== 'giant' || document.hidden || !clouds.mode.value)
      return;
    lastTime = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function report(error: unknown) {
    if (disposed) return;
    lost = true;
    console.error('First Light', error);
    failed(
      'Rendu indisponible. Vérifiez la prise en charge de WebGPU ou WebGL 2 et l’accélération graphique du navigateur.'
    );
  }

  function draw() {
    if (!initialized || disposed || lost) return;
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    const wide = width / height > 1.25;
    // Leave room for the rings on both sides when pulling back.
    const pullback = Math.max(0, Math.min(1, (controls.getDistance() - initialCamera[2]) / 19));
    const centerX = active === 'ice' ? 0.36 : 0.155 + 0.2 * pullback;
    camera.fov = wide ? Math.max(6.7, (10 * height) / width) : Math.max(9.3, (10 * height) / width);
    camera.setViewOffset(
      width,
      height,
      (0.5 - (wide ? centerX : 0.36)) * width,
      (wide ? (active === 'ice' ? 0 : -0.07) : 0.12) * height,
      width,
      height
    );
    renderer.render(scene, camera);
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height || disposed || lost) return;
    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio, 2, Math.sqrt(4_000_000 / (width * height)))
    );
    renderer.setSize(width, height, false);
    draw();
  }

  function focus(target: Target) {
    active = target;
    const ice = active === 'ice';
    controls.target.set(0, 0, ice ? moonDistance : 0);
    controls.minDistance = ice ? 0.22 : 4;
    controls.maxDistance = ice ? 4 : 60;
    if (ice) camera.position.set(0.46, 0.08, moonDistance + 0.71);
    else camera.position.set(...initialCamera);
    controls.update();
    syncMotion();
  }

  async function start() {
    const iceSeed = surfaceInputs(firstLight.bodies, 'ice').surfaceSeed;
    const textures = new Promise<{
      clouds: ReturnType<typeof cloudMap>;
      ice: ReturnType<typeof moonMap>;
    }>((resolve, reject) => {
      worker.onmessage = ({ data }) => resolve(data);
      worker.onerror = reject;
      worker.postMessage({
        giant: surfaceInputs(firstLight.bodies, 'giant').surfaceSeed,
        ice: iceSeed,
      });
    });
    const [, maps] = await Promise.all([renderer.init(), textures]);
    worker.terminate();
    if (disposed) return;
    // Three.js ignores a device lost with reason "destroyed". Some software
    // drivers also report this when they fail to present the first frame.
    if (
      'device' in renderer.backend &&
      typeof GPUDevice !== 'undefined' &&
      renderer.backend.device instanceof GPUDevice
    ) {
      renderer.backend.device.lost.then(report);
    } else {
      renderer.onDeviceLost = report;
    }
    const backend =
      'isWebGPUBackend' in renderer.backend
        ? 'WebGPU'
        : forceWebGL
          ? 'WebGL 2 forcé'
          : 'WebGL 2 · repli';
    console.info('First Light', backend);
    const cloudBase = surfaceTexture(maps.clouds.color);
    const decks = surfaceTexture(maps.clouds.decks, NoColorSpace);
    clouds.setCoverageCurves(maps.clouds.shifts);
    const iceColor = surfaceTexture(maps.ice.color);
    const iceDetail = surfaceTexture(maps.ice.detail, NoColorSpace);
    const sphere = new SphereGeometry(1, 192, 128);
    const giant = new Mesh(sphere, giantMaterial(cloudBase, decks, clouds));
    giant.rotation.set(inclination, 0, tilt, 'ZXY');
    const ice = new Mesh(
      plateGeometry(iceSeed, maps.ice.plateCount),
      glossyIceMaterial(iceColor, iceDetail, true)
    );
    ice.scale.setScalar(moonRadius);
    ice.position.z = moonDistance;
    const rings = new Mesh(new RingGeometry(inner, outer, 512), ringMaterial());
    rings.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), ringAxis);
    scene.add(giant, ice, rings);
    resources.push(
      sphere,
      ice.geometry,
      rings.geometry,
      giant.material,
      ice.material,
      rings.material,
      cloudBase,
      decks,
      iceColor,
      iceDetail
    );
    focus(active);
    resize();
    await renderer.compileAsync(scene, camera);
    if (disposed || lost) return;
    initialized = true;
    draw();
    controls.addEventListener('change', draw);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', syncMotion);
    ready(backend);
  }

  start().catch((error) => {
    worker.terminate();
    report(error);
  });
  return {
    focus,
    setCloudProfile(profile: CloudProfile) {
      clouds.apply(profile);
      draw();
    },
    setWeather(mode: number, animate: boolean) {
      clouds.mode.value = mode;
      playing = animate;
      syncMotion();
      draw();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', syncMotion);
      worker.terminate();
      controls.removeEventListener('change', draw);
      controls.dispose();
      window.removeEventListener('resize', resize);
      resources.forEach((resource) => resource.dispose());
      renderer.dispose();
    },
  };
}
