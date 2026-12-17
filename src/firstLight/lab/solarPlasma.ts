import {
  AdditiveBlending,
  BufferGeometry,
  CustomBlending,
  OneFactor,
  OneMinusSrcAlphaFactor,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  type Node,
  MeshBasicNodeMaterial,
  Vector3,
} from 'three/webgpu';
import {
  attribute,
  cameraPosition,
  positionWorld,
  smoothstep,
  mix,
  positionLocal,
  uniform,
  uv,
  vec3,
} from 'three/tsl';
import { SeededRandom } from '../../game/generation/SeededRandom';

// Azimuth on the opening disk, depth, width and height in stellar radii, strand count.
// Positive depth brings the footpoints onto the visible face at the opening.
export const arcades = [
  [39, 0.22, 0.39, 0.24, 32],
  [215, 0.32, 0.16, 0.09, 12],
  [112, -0.05, 0.17, 0.08, 10],
  [283, 0.68, 0.23, 0.12, 12],
  [140, -0.72, 0.35, 0.19, 24],
  [328, -0.52, 0.26, 0.17, 18],
] as const;
export const jets = [
  [172, 0.11, 0.225, 0.156, 35],
  [64, 0.09, 0.105, 0.067, 15],
  [249, 0.18, 0.13, 0.08, 14],
  [316, 0.14, 0.13, 0.075, 20],
  [14, 0.32, 0.12, 0.072, 12],
  [109, 0.46, 0.14, 0.07, 12],
  [20, -0.85, 0.26, 0.14, 24],
  [236, -0.54, 0.17, 0.095, 18],
  [76, -0.4, 0.12, 0.07, 12],
] as const;

type PlasmaKind = 'arches' | 'jets' | 'threads';

export function strands(seed: string, kind: PlasmaKind) {
  const fountain = kind === 'jets';
  const threaded = kind === 'threads';
  const random = new SeededRandom(seed + (fountain ? ':jets' : ':arches'));
  const positions: number[] = [],
    tangents: number[] = [],
    parameters: number[] = [],
    warmth: number[] = [],
    coords: number[] = [],
    indices: number[] = [];
  const segments = threaded ? 80 : 48;
  for (const [degrees, depth, span, height, count] of fountain ? jets : arcades) {
    const angle = (degrees * Math.PI) / 180;
    const radial = new Vector3(Math.cos(angle), Math.sin(angle), depth).normalize();
    const along = new Vector3(-Math.sin(angle), Math.cos(angle), 0);
    const across = radial.clone().cross(along);
    // Keep neighbouring paths together in loose bundles of four. Their centre
    // lines fan out, with shorter, warmer loops inside the higher red arches.
    const bundles = Math.ceil(count / 4);
    const paths = Array.from({ length: threaded ? bundles : 0 }, (_, k) => {
      const level = (k + random.range(0.15, 0.85)) / bundles;
      return {
        rise: height * (0.46 + 0.68 * level),
        reach: span * (0.59 + 0.46 * level),
        tilt: random.range(-0.31, 0.31),
        gap: random.range(-0.024, 0.024),
        turns: random.range(0.58, 1.04),
        phase: random.range(0, 2 * Math.PI),
      };
    });
    for (let i = 0; i < count; i++) {
      const path = paths[Math.floor(i / 4)];
      const phase = random.range(0, Math.PI * 2);
      // Grade a strand by the summit of its bundle, never by the local altitude.
      const heat = path
        ? Math.max(0, Math.min(1, (1.16 - path.rise / height) / 0.71 + random.range(-0.1, 0.1)))
        : 0;
      const width = path
        ? (0.01 + 0.009 * heat) * random.range(0.58, 1.2)
        : random.range(0.009, 0.026);
      const peak = path?.rise ?? height * random.range(0.55, 1.15);
      // A minimum lateral reach keeps falling jets from folding back along their rising edge.
      const reach =
        path?.reach ??
        span * (fountain ? (i % 2 ? -1 : 1) * random.range(0.39, 1.08) : random.range(0.82, 1.08));
      const tilt = path?.tilt ?? random.range(-0.45, 0.45);
      const gap = path?.gap ?? random.range(-0.022, 0.022);
      const points: Vector3[] = [];
      for (let j = 0; j <= segments; j++) {
        const t = j / segments;
        const arch = Math.sin(Math.PI * t);
        const s = fountain ? t * (0.25 + 0.75 * t) : (1 - Math.cos(t * Math.PI)) * 0.5 - 0.5;
        const drift = path ? 0 : (fountain ? 0.001 : 0.006) * arch * Math.sin(t * 7 + phase);
        const ripple = path ? 0.045 * Math.sin(7 * t + path.phase) : 0.04 * Math.sin(9 * t + phase);
        const center = radial
          .clone()
          .addScaledVector(along, reach * s + gap + drift)
          .addScaledVector(across, tilt * peak * arch + gap + span * s * 0.32)
          .normalize()
          .multiplyScalar(0.993 + peak * arch * (1 + ripple));
        if (path) {
          const angle =
            path.phase +
            ((i % 4) * Math.PI) / 2 +
            t * path.turns * 2 * Math.PI +
            0.61 * Math.sin(t * 6 + phase) +
            0.14 * Math.sin(t * 16 + phase);
          const spread = span * 0.039 * arch * (1 + 0.32 * Math.sin(9 * t + phase));
          // Turn in the plane normal to the elliptical arch, fading to zero at both feet.
          const normal = along
            .clone()
            .multiplyScalar(-peak * Math.cos(Math.PI * t))
            .addScaledVector(radial, reach * 0.5 * arch)
            .normalize();
          center
            .addScaledVector(normal, spread * Math.sin(angle))
            .addScaledVector(across, spread * Math.cos(angle));
        }
        points.push(center);
      }
      const start = positions.length / 3;
      points.forEach((point, j) => {
        const tangent = (points[j + 1] ?? point)
          .clone()
          .sub(points[j - 1] ?? point)
          .normalize();
        for (const side of [-1, 1]) {
          positions.push(...point.toArray());
          tangents.push(...tangent.toArray());
          parameters.push(phase, width, side);
          if (path) warmth.push(heat);
          coords.push(j / segments, side);
        }
        const offset = start + j * 2;
        if (j < segments)
          indices.push(offset, offset + 1, offset + 2, offset + 2, offset + 1, offset + 3);
      });
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('strandDirection', new Float32BufferAttribute(tangents, 3));
  geometry.setAttribute('strandData', new Float32BufferAttribute(parameters, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(coords, 2));
  if (threaded) geometry.setAttribute('warmth', new Float32BufferAttribute(warmth, 1));
  geometry.setIndex(indices);
  return geometry;
}

export function plasma(
  seed: string,
  kind: PlasmaKind,
  clock: Node<'float'>,
  archHeight = uniform(1)
) {
  const fountain = kind === 'jets';
  const threaded = kind === 'threads';
  const geometry = strands(seed, kind);
  const material = new MeshBasicNodeMaterial({
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: threaded ? CustomBlending : AdditiveBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  });
  material.forceSinglePass = true;
  const intensity = fountain ? uniform(1) : archHeight;
  const absorption = uniform(1);
  const eye = uniform(new Vector3());
  const info = attribute('strandData', 'vec3');
  const tangent = attribute('strandDirection', 'vec3');
  const t = uv().x;
  const phase = info.x;
  const pulse = clock.mul(fountain ? 0.41 : 0.18).add(phase);
  const envelope = t.mul(Math.PI).sin();
  const lift = positionLocal.length().sub(1).max(0);
  // Jets can still be studied alone. Above 100% only their brightness increases.
  const scale = fountain
    ? intensity.min(1).min(archHeight.equal(0).select(1, archHeight))
    : intensity;
  const breathing = pulse.sin().mul(threaded ? 0.024 : 0.09);
  const height = lift.mul(scale.sub(1).add(breathing.mul(scale.min(1))));
  const cross = eye.sub(positionLocal).normalize().cross(tangent);
  const side = cross.div(cross.length().max(0.25));
  const bend = pulse
    .add(t.mul(7))
    .sin()
    .mul(fountain || threaded ? 0.0015 : 0.006)
    .mul(envelope);
  material.positionNode = positionLocal
    .add(positionLocal.normalize().mul(threaded ? height.add(bend) : height))
    .add(side.mul(threaded ? info.y.mul(info.z) : info.y.mul(info.z).add(bend)));

  const edge = uv().y.abs().oneMinus().clamp();
  const ribbon = edge.pow(2).mul(0.22).add(edge.pow(9).mul(0.82));
  const flow = t
    .mul(16)
    .sub(clock.mul(fountain ? 1.5 : 0.9))
    .add(phase.mul(4))
    .sin()
    .mul(0.5)
    .add(0.5);
  const hot = flow.pow(4).mul(0.8).add(0.2);
  const life = pulse.cos().mul(0.36).add(0.64);
  const fade = fountain
    ? smoothstep(0.38, 0.98, t).oneMinus()
    : t.mul(Math.PI).sin().mul(0.5).oneMinus();
  if (threaded) {
    const warmth = attribute('warmth', 'float');
    const tint = mix(vec3(1, 0.038, 0.012), vec3(1, 0.65, 0.105), warmth.pow(1.7));
    // Widen subpixel cores while conserving their integrated brightness.
    const width = uv().y.fwidth().mul(1.25).clamp(0.22, 1);
    const core = smoothstep(width.oneMinus(), 1, edge).mul(width.reciprocal().mul(0.198));
    const profile = core.add(edge.pow(2.8).mul(0.18));
    const wisps = t.mul(39).add(phase.mul(13)).sub(clock.mul(0.54)).sin().mul(0.18).add(0.82);
    const density = profile.mul(life.mul(0.68).add(0.32)).mul(intensity.min(1)).mul(wisps);
    const light = hot.mul(1.47).add(0.16).mul(warmth.mul(0.86).add(0.56));
    // Keep emission independent from extinction. Only attenuate rays hitting the disk.
    const ray = positionWorld.sub(cameraPosition).normalize();
    const impact = cameraPosition.cross(ray).length();
    const disk = smoothstep(0.99, 1, impact).oneMinus();
    material.colorNode = tint.mul(density).mul(light);
    material.opacityNode = density
      .mul(disk)
      .mul(absorption)
      .mul(0.78)
      .mul(smoothstep(0, 0.08, envelope));
  } else {
    material.opacityNode = ribbon
      .mul(fade)
      .mul(life)
      .mul(fountain ? intensity : intensity.min(1))
      .mul(0.7);
    material.colorNode = mix(vec3(1, 0.026, 0.055), vec3(1, 0.43, 0.15), hot).mul(hot.add(0.36));
  }
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return { mesh, eye, intensity, absorption };
}
