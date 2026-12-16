import {
  AdditiveBlending,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  type Node,
  MeshBasicNodeMaterial,
  Vector3,
} from 'three/webgpu';
import { attribute, smoothstep, mix, positionLocal, uniform, uv, vec3 } from 'three/tsl';
import { SeededRandom } from '../../game/generation/SeededRandom';

// Azimuth on the opening disk, depth, width and height in stellar radii, strand count.
// Positive depth brings the footpoints onto the visible face at the opening.
const arcades = [
  [39, 0.22, 0.39, 0.24, 32],
  [215, 0.32, 0.16, 0.09, 12],
  [112, -0.05, 0.17, 0.08, 10],
  [283, 0.68, 0.23, 0.12, 12],
  [140, -0.72, 0.35, 0.19, 24],
  [328, -0.52, 0.26, 0.17, 18],
] as const;
const jets = [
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

export function strands(seed: string, fountain: boolean) {
  const random = new SeededRandom(seed + (fountain ? ':jets' : ':arches'));
  const positions: number[] = [],
    tangents: number[] = [],
    parameters: number[] = [],
    coords: number[] = [],
    indices: number[] = [];
  const segments = 48;
  for (const [degrees, depth, span, height, count] of fountain ? jets : arcades) {
    const angle = (degrees * Math.PI) / 180;
    const radial = new Vector3(Math.cos(angle), Math.sin(angle), depth).normalize();
    const along = new Vector3(-Math.sin(angle), Math.cos(angle), 0);
    const across = radial.clone().cross(along);
    for (let i = 0; i < count; i++) {
      const phase = random.range(0, Math.PI * 2);
      const width = random.range(0.009, 0.026);
      const rise = height * random.range(0.55, 1.15);
      // A minimum lateral reach keeps falling jets from folding back along their rising edge.
      const reach =
        span * (fountain ? (i % 2 ? -1 : 1) * random.range(0.39, 1.08) : random.range(0.82, 1.08));
      const tilt = random.range(-0.45, 0.45);
      const gap = random.range(-0.022, 0.022);
      const points: Vector3[] = [];
      for (let j = 0; j <= segments; j++) {
        const t = j / segments;
        const arch = Math.sin(Math.PI * t);
        const s = fountain ? t * (0.25 + 0.75 * t) : (1 - Math.cos(t * Math.PI)) * 0.5 - 0.5;
        const point = radial
          .clone()
          .addScaledVector(
            along,
            reach * s + gap + (fountain ? 0.001 : 0.006) * arch * Math.sin(t * 7 + phase)
          )
          .addScaledVector(across, tilt * rise * arch + gap + span * s * 0.32)
          .normalize();
        points.push(
          point.multiplyScalar(0.993 + rise * arch * (1 + 0.04 * Math.sin(9 * t + phase)))
        );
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
  geometry.setIndex(indices);
  return geometry;
}

export function plasma(seed: string, fountain: boolean, clock: Node<'float'>) {
  const geometry = strands(seed, fountain);
  const material = new MeshBasicNodeMaterial({
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  material.forceSinglePass = true;
  const intensity = uniform(1);
  const eye = uniform(new Vector3());
  const info = attribute('strandData', 'vec3');
  const tangent = attribute('strandDirection', 'vec3');
  const t = uv().x;
  const phase = info.x;
  const pulse = clock.mul(fountain ? 0.41 : 0.18).add(phase);
  const envelope = t.mul(Math.PI).sin();
  const lift = positionLocal.length().sub(1).max(0);
  const height = lift.mul(intensity.sub(1).add(pulse.sin().mul(0.09)));
  const cross = eye.sub(positionLocal).normalize().cross(tangent);
  const side = cross.div(cross.length().max(0.25));
  const bend = pulse
    .add(t.mul(7))
    .sin()
    .mul(fountain ? 0.0015 : 0.006)
    .mul(envelope);
  material.positionNode = positionLocal
    .add(positionLocal.normalize().mul(height))
    .add(side.mul(info.y.mul(info.z).add(bend)));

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
  material.opacityNode = ribbon.mul(fade).mul(life).mul(intensity.min(1)).mul(0.7);
  material.colorNode = mix(vec3(1, 0.026, 0.055), vec3(1, 0.43, 0.15), hot).mul(hot.add(0.36));
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return { mesh, eye, intensity };
}
