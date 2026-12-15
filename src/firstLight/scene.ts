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
import { referenceClouds, type CloudProfile } from './cloudSettings';
import { giantReliefScale, globeDiameter, globeDistance } from './relief';
import { giantShell } from './giantShell';
import { initialCamera, moonDistance, moonRadius } from './geometry';
import { giantViews, type GiantView } from './views';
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
export type Relief = 'actuel' | 'enveloppe' | 'adaptatif';

export function observe(
  canvas: HTMLCanvasElement,
  forceWebGL: boolean,
  ready: (backend: string) => void,
  failed: (message: string) => void,
  onProjection: (diameter: number, scale: number) => void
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
  let view: GiantView = 'ouverture';
  let relief: Relief = 'actuel';
  let limb = true;
  let profile = referenceClouds;
  let scale = 1;
  let focalLength = 0;
  let applyRelief = () => {};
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

  function projectClouds() {
    // The view offset only changes the framing. Use the vertical scale of
    // the actual projection in CSS pixels, independently of the GPU buffer.
    const diameter = globeDiameter(controls.getDistance(), focalLength);
    const next =
      relief === 'adaptatif' && clouds.mode.value > 0
        ? giantReliefScale(diameter, profile.veil.top)
        : 1;
    if (scale !== next) {
      scale = next;
      clouds.apply(profile, scale);
      applyRelief();
    }
    onProjection(Math.round(diameter), scale);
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
    if (active === 'giant') {
      focalLength = (height * camera.projectionMatrix.elements[5]) / 2;
      controls.minDistance = Math.max(2.1, Math.min(4, globeDistance(700, focalLength)));
      controls.maxDistance = Math.max(60, globeDistance(280, focalLength));
      const far = Math.max(150, controls.maxDistance + 3, controls.getDistance() + 3);
      if (camera.far !== far) {
        camera.far = far;
        camera.updateProjectionMatrix();
      }
      projectClouds();
    }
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
    else camera.position.copy(giantViews[view]);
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
    const reference = giantMaterial(cloudBase, decks, clouds);
    const bed = giantMaterial(cloudBase, decks, clouds, true);
    const giant = new Mesh(sphere, reference);
    giant.rotation.set(inclination, 0, tilt, 'ZXY');
    // A child shares the giant's frame, so both decks keep their winds and masks.
    const atmosphere = giantShell(cloudBase, decks, clouds);
    const envelope = new Mesh(sphere, atmosphere.material);
    envelope.renderOrder = 2;
    giant.add(envelope);
    applyRelief = () => {
      giant.material = relief === 'actuel' ? reference : bed;
      envelope.visible = relief !== 'actuel' && clouds.mode.value > 0;
      // Room for the highest column of the veil and its soft top.
      envelope.scale.setScalar(1 + clouds.veil.top.value + 0.004);
      atmosphere.limb.value = limb ? 1 : 0;
    };
    applyRelief();
    const ice = new Mesh(
      plateGeometry(iceSeed, maps.ice.plateCount),
      glossyIceMaterial(iceColor, iceDetail, true)
    );
    ice.scale.setScalar(moonRadius);
    ice.position.z = moonDistance;
    const ring = new RingGeometry(inner, outer, 512);
    const farRing = new Mesh(ring, ringMaterial('far'));
    const nearRing = new Mesh(ring, ringMaterial('near'));
    farRing.renderOrder = 1;
    nearRing.renderOrder = 3;
    for (const half of [farRing, nearRing]) {
      half.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), ringAxis);
    }
    scene.add(giant, ice, farRing, nearRing);
    resources.push(
      sphere,
      ice.geometry,
      ring,
      reference,
      bed,
      atmosphere.material,
      ice.material,
      farRing.material,
      nearRing.material,
      cloudBase,
      decks,
      iceColor,
      iceDetail
    );
    focus(active);
    resize();
    // Compile both giant materials and the shell before the first comparison.
    const shown = { relief, mode: clouds.mode.value };
    relief = 'enveloppe';
    clouds.mode.value = 2;
    applyRelief();
    await renderer.compileAsync(scene, camera);
    relief = shown.relief;
    clouds.mode.value = shown.mode;
    applyRelief();
    await renderer.compileAsync(scene, camera);
    if (disposed || lost) return;
    // Apply the requested profile, phase and relief before the first frame.
    ready(backend);
    initialized = true;
    draw();
    syncMotion();
    controls.addEventListener('change', draw);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', syncMotion);
  }

  start().catch((error) => {
    worker.terminate();
    report(error);
  });
  return {
    focus,
    setDiameter(diameter: number) {
      if (active !== 'giant' || !focalLength) return;
      camera.position.setLength(globeDistance(diameter, focalLength));
      controls.update();
    },
    setCloudProfile(next: CloudProfile) {
      profile = next;
      clouds.apply(profile, scale);
      applyRelief();
      draw();
    },
    setWeather(mode: number, animate: boolean) {
      clouds.mode.value = mode;
      playing = animate;
      applyRelief();
      syncMotion();
      draw();
    },
    setRelief(next: Relief, withLimb: boolean) {
      relief = next;
      limb = withLimb;
      applyRelief();
      draw();
    },
    // Seconds on the 16 s loop of the winds. The blend repeats every 8 s.
    setPhase(seconds: number) {
      clouds.phase.value = (((seconds / 16) % 1) + 1) % 1;
      draw();
    },
    setView(next: GiantView) {
      view = next;
      if (active === 'giant') focus('giant');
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
