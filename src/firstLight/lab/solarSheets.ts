import {
  InstancedBufferGeometry,
  CustomBlending,
  type Data3DTexture,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicNodeMaterial,
  type Node,
  OneFactor,
  OneMinusSrcAlphaFactor,
  Vector3,
} from 'three/webgpu';
import {
  attribute,
  cameraPosition,
  instanceIndex,
  varying,
  mix,
  positionLocal,
  positionWorld,
  smoothstep,
  texture3D,
  uv,
  vec3,
} from 'three/tsl';
import { SeededRandom } from '../../game/generation/SeededRandom';
import { volumeSize } from './solarField';
import { arcades, jets } from './solarPlasma';

// Shared timing for the whole region. Stagger layers inside the transitions,
// keeping one full third of the active interval for the assembled arch.
export const stage = 0.3;

// Each region grows and drains on its own clock. Start with the study views active.
export function sheetRegions(seed: string, fountain: boolean) {
  const random = new SeededRandom(seed + (fountain ? ':sprays' : ':sheets'));
  return (fountain ? jets : arcades).map(([degrees, depth, span, height], index) => {
    const angle = (degrees * Math.PI) / 180;
    const radial = new Vector3(Math.cos(angle), Math.sin(angle), depth).normalize();
    const along = new Vector3(-Math.sin(angle), Math.cos(angle), 0);
    const period = fountain ? random.range(1.5, 3.3) : random.range(6.4, 10.8);
    const start = index === 0 ? 0.38 : random.random();
    const count = height > 0.13 ? 3 : 2;
    const stagger = fountain ? 0.055 : 0.035;
    const layers = Array.from({ length: count }, (_, i) => ({
      level: i / (count - 1),
      onset: i * stagger,
      end: stage * 3 - (count - 1 - i) * stagger,
      seed: random.range(0, 100),
    }));
    return { radial, along, span, height, period, start, layers };
  });
}

export function sheetGeometry(seed: string, fountain: boolean) {
  const positions: number[] = [],
    directions: number[] = [],
    shapes: number[] = [],
    cycles: number[] = [],
    coords: number[] = [],
    indices: number[] = [];
  const steps = fountain ? 40 : 88;
  const folds = fountain ? 10 : 18;
  for (const { radial, along, span, height, period, start, layers } of sheetRegions(
    seed,
    fountain
  )) {
    for (const layer of layers) {
      for (let j = 0; j <= steps; j++) {
        for (let k = 0; k <= folds; k++) {
          const a = positions.length / 3;
          positions.push(radial.x, radial.y, radial.z);
          directions.push(along.x, along.y, along.z);
          shapes.push(span, height, layer.level, layer.seed);
          cycles.push(period, start, layer.onset, layer.end);
          coords.push(j / steps, (2 * k) / folds - 1);
          if (j < steps && k < folds) {
            const b = a + folds + 1;
            indices.push(a, b, a + 1, a + 1, b, b + 1);
          }
        }
      }
    }
  }
  // Sample the thickness with five overlapping, progressively thinner slices.
  const geometry = new InstancedBufferGeometry();
  geometry.instanceCount = 5;
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('sheetDirection', new Float32BufferAttribute(directions, 3));
  geometry.setAttribute('sheetShape', new Float32BufferAttribute(shapes, 4));
  geometry.setAttribute('sheetCycle', new Float32BufferAttribute(cycles, 4));
  geometry.setAttribute('uv', new Float32BufferAttribute(coords, 2));
  geometry.setIndex(indices);
  return geometry;
}

export function solarSheets(
  seed: string,
  fountain: boolean,
  volume: Data3DTexture,
  clock: Node<'float'>,
  intensity: Node<'float'>,
  absorption: Node<'float'>
) {
  const material = new MeshBasicNodeMaterial({
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  });
  material.forceSinglePass = true;
  const shape = attribute('sheetShape', 'vec4');
  const cycle = attribute('sheetCycle', 'vec4');
  const span = shape.x,
    height = shape.y,
    level = shape.z,
    phase = shape.w;
  const depth = varying(instanceIndex.toFloat().mul(0.5).sub(1));
  const radial = positionLocal;
  const along = attribute('sheetDirection', 'vec3');
  const across = radial.cross(along);
  const t = uv().x,
    side = uv().y;
  const angle = t.mul(Math.PI);
  const arch = angle.sin().max(0);
  const age = clock.div(cycle.x).add(cycle.y).fract();
  const grow = smoothstep(cycle.z, stage, age);
  const drain = smoothstep(stage * 2, cycle.w, age);
  const life = grow.mul(drain.oneMinus());
  // Narrow the footpoint spacing for low activity without flattening the whole arch.
  const scale = fountain ? intensity.min(1) : intensity;
  const reach = span.mul(scale.sqrt()).mul(level.mul(0.27).add(0.76));
  const wind = clock.mul(fountain ? 0.83 : 0.29).add(phase);
  const curl = t.mul(8).add(wind).sin();
  const swell = t.mul(5).sub(wind.mul(0.77)).cos();
  const lean = curl.mul(0.08).add(swell.mul(0.073));
  const peak = height.mul(scale).mul(level.mul(0.38).add(0.66)).mul(life.mul(0.68).add(0.32));
  const width = reach
    .mul(fountain ? 0.29 : 0.235)
    .mul(arch.mul(0.8).add(0.2))
    .mul(swell.mul(0.22).add(1));
  const lateral = fountain
    ? t.mul(t.mul(0.65).add(0.35)).mul(level.mul(1.45).sub(0.72))
    : angle.cos().mul(-0.5).add(arch.mul(lean).mul(0.46));
  const fold = t.mul(7).add(side.mul(2.4)).add(wind.mul(0.63)).sin();
  const offset = side.sub(depth.mul(0.14)).mul(width);
  const thickness = depth.mul(width).mul(0.42);
  const x = reach.mul(lateral).sub(offset.mul(angle.cos()).mul(fountain ? 0.56 : 0.85));
  const z = x
    .mul(0.28)
    .add(peak.mul(arch).mul(lean.add(level.sub(0.5).mul(0.45))))
    .add(offset.mul(0.56))
    .add(width.mul(fold).mul(0.26))
    .add(thickness);
  const lift = peak
    .mul(arch)
    .mul(lean.add(1))
    .add(offset.mul(arch).mul(scale.min(1).sqrt()).mul(0.85));
  material.positionNode = radial
    .add(along.mul(x))
    .add(across.mul(z))
    .normalize()
    .mul(lift.add(0.996));

  // Advect the same periodic volume as the photosphere in coordinates carried
  // by the sheet. Stretch detail along the flow and erode both edges.
  const sample = (p: Node<'vec3'>) => texture3D(volume, p.div(volumeSize));
  const travel = clock.mul(fountain ? 2.7 : 0.86);
  const p = vec3(
    t.mul(9).sub(travel),
    side.mul(3.2),
    phase.add(travel.mul(0.21)).add(depth.mul(0.6))
  );
  const flow = sample(p).ba.sub(0.5);
  const warped = side.add(flow.x.mul(0.49)).add(flow.y.mul(0.24));
  const q = vec3(
    t.mul(27).sub(travel.mul(3)),
    warped.mul(11),
    phase.add(travel.mul(0.63)).add(depth.mul(0.8))
  );
  const wisps = sample(q).ba.sub(0.5);
  const lace = sample(q.mul(vec3(1.9, 3.8, 1.3)).add(wisps.x.mul(1.5))).b.sub(0.5);
  const bank = warped.abs().add(wisps.x.mul(0.33)).add(lace.mul(0.19));
  const envelope = smoothstep(0.03, 0.87, bank)
    .oneMinus()
    .mul(smoothstep(0.62, 1, side.abs()).oneMinus());
  const strands = wisps.y.mul(0.94).add(flow.y.mul(0.81)).add(lace.mul(0.62)).add(0.5);
  // The head reaches the far foot at full height. Only then can the
  // tail follow it back down, after the common hold.
  const front = grow.mul(1.4);
  const tail = drain.mul(1.4);
  const presence = fountain
    ? smoothstep(front.sub(0.4), front, t)
        .oneMinus()
        .mul(smoothstep(tail.sub(0.4), tail, t))
    : life.mul(smoothstep(0, 0.24, life.sub(arch.mul(0.45)).add(flow.y.mul(0.22))));
  // Suppress sharp lines where a fold turns edge-on and its two sides overlap.
  const ray = positionWorld.sub(cameraPosition).normalize();
  const normal = positionWorld.dFdx().cross(positionWorld.dFdy());
  const facing = normal.dot(ray).abs().div(normal.length().max(1e-12));
  const weight = depth.mul(depth).mul(-0.74).add(1).mul(0.32);
  const density = envelope
    .mul(weight)
    .mul(smoothstep(0, 0.28, facing))
    .mul(smoothstep(0.05, 0.93, strands))
    .mul(presence)
    .mul(intensity.mul(3).min(1))
    .mul(fountain ? intensity.max(1).mul(1.12) : 1);
  const heat = level.oneMinus().mul(0.68).add(strands.mul(0.47)).sub(arch.mul(0.18)).clamp();
  const tint = mix(vec3(1, 0.026, 0.009), vec3(1, 0.69, 0.14), heat.pow(2.5));
  const disk = smoothstep(0.985, 1, cameraPosition.cross(ray).length()).oneMinus();
  material.colorNode = tint.mul(density).mul(heat.mul(1.82).add(0.53));
  material.opacityNode = density.mul(disk).mul(absorption).mul(1.52).min(1);
  const mesh = new Mesh(sheetGeometry(seed, fountain), material);
  mesh.frustumCulled = false;
  return mesh;
}
