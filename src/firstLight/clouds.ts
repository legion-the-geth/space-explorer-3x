import type { DataTexture, Node } from 'three/webgpu';
import {
  dot,
  length,
  mix,
  modelWorldMatrixInverse,
  normalWorld,
  smoothstep,
  texture,
  uniform,
  vec2,
  vec3,
} from 'three/tsl';

const tau = 2 * Math.PI;
const banks = { base: 0.006, top: 0.014, channel: 'r', opacity: 0.75 } as const;
const veil = { base: 0.017, top: 0.025, channel: 'g', opacity: 0.68 } as const;

export function cloudControls() {
  return { phase: uniform(0), mode: uniform(2) };
}

// Intersect the camera or light ray with the next concentric deck. Heights
// are visual fractions of the giant's radius, independent of the simulation.
function shell(origin: Node<'vec3'>, direction: Node<'vec3'>, radius: number, height: number) {
  const cosine = dot(origin, direction).max(0);
  const distance = cosine
    .mul(cosine)
    .add(height * (2 * radius + height))
    .sqrt()
    .sub(cosine);
  return origin.add(direction.mul(distance));
}

function angles(point: Node<'vec3'>) {
  const local = point.transformDirection(modelWorldMatrixInverse);
  return vec2(local.x.atan(local.z), local.y.clamp(-1, 1).asin());
}

export function cloudColor(
  base: DataTexture,
  decks: DataTexture,
  controls: ReturnType<typeof cloudControls>,
  view: Node<'vec3'>,
  star: Node<'vec3'>
) {
  const footprint = length(normalWorld.dFdx()).max(length(normalWorld.dFdy()));
  const mip = footprint
    .mul(base.image.width / tau)
    .max(1)
    .log2();
  const scale = vec2(1 / tau, 1 / Math.PI);
  const offset = vec2(0.25, 0.5);
  const bed = texture(base, angles(normalWorld).mul(scale).add(offset)).level(mip).rgb;

  // Crossfade two bounded backtraces. Each resets only while invisible,
  // so persistent jets can keep moving without stretching the vortex.
  const a = controls.phase.add(0.5).fract().sub(0.5);
  const b = controls.phase.sub(0.5);
  const weight = controls.phase.mul(tau).cos().mul(0.5).add(0.5);
  function sample(point: Node<'vec3'>, layer: 'r' | 'g', blur = 0) {
    const p = angles(point);
    const eye = p.sub(vec2(0.51, 0.41)).mul(vec2(0.63, 1));
    const swirl = dot(eye, eye).mul(-23).exp();
    const jet = p.y.mul(19).sin().mul(0.65).add(0.35).mul(swirl.oneMinus());
    const spin = vec2(eye.y.mul(-1 / 0.63), eye.x)
      .mul(swirl)
      .mul(8);
    const wind = spin.add(vec2(jet, 0)).mul(layer === 'r' ? 0.044 : 0.106);
    const uv = p.mul(scale).add(offset);
    const drift = wind.mul(scale);
    const level = mip.add(blur);
    return mix(
      texture(decks, uv.sub(drift.mul(b))).level(level)[layer],
      texture(decks, uv.sub(drift.mul(a))).level(level)[layer],
      weight
    );
  }

  const layers = controls.mode.clamp();
  // Trace the same moving mask at two depths. Only dense cores reach
  // the bright summit, leaving softer, darker flanks at grazing angles.
  function deck(layer: typeof banks | typeof veil) {
    const bottom = sample(shell(normalWorld, view, 1, layer.base), layer.channel);
    const summit = sample(shell(normalWorld, view, 1, layer.top), layer.channel);
    const crest = smoothstep(0.35, 1, summit);
    const coverage = mix(bottom.mul(0.72), 1, crest);
    return { crest, opacity: coverage.mul(layer.opacity).mul(layers) };
  }
  const low = deck(banks);
  const high = deck(veil);

  // Project shadows from the middle of each deck with the original strengths.
  const bankHeight = (banks.base + banks.top) / 2;
  const veilHeight = (veil.base + veil.top) / 2;
  const bank = shell(normalWorld, view, 1, bankHeight);
  const shadows = controls.mode
    .sub(1)
    .clamp()
    .mul(smoothstep(-0.15, 0.22, dot(normalWorld, star)));
  const shadeLow = sample(shell(normalWorld, star, 1, bankHeight), banks.channel, 0.65);
  const shadeHigh = sample(shell(normalWorld, star, 1, veilHeight), veil.channel, 1.15);
  const shadeBank = sample(
    shell(bank, star, 1 + bankHeight, veilHeight - bankHeight),
    veil.channel,
    0.85
  );
  const diffuse = bed
    .mul(shadeLow.mul(0.55).mul(shadows).oneMinus())
    .mul(shadeHigh.mul(0.48).mul(shadows).oneMinus());
  const cold = smoothstep(0, 0.18, bed.b.sub(bed.r));
  const tint = mix(vec3(0.94, 0.65, 0.41), vec3(0.075, 0.41, 0.55), cold);
  const lower = mix(bed, tint, 0.58)
    .mul(low.crest.mul(0.44).add(0.64))
    .mul(shadeBank.mul(0.51).mul(shadows).oneMinus());
  const upper = vec3(1, 0.89, 0.73).mul(high.crest.mul(0.3).add(0.7));
  return mix(mix(diffuse, lower, low.opacity), upper, high.opacity);
}
