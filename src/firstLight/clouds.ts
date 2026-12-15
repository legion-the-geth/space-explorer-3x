import type { DataTexture, Node } from 'three/webgpu';
import {
  dot,
  float,
  length,
  mix,
  modelWorldMatrixInverse,
  normalWorld,
  smoothstep,
  texture,
  uniform,
  vec2,
} from 'three/tsl';
import { overflowScale } from './cloudCoverage';
import { referenceClouds, type CloudDeck, type CloudProfile } from './cloudSettings';

const tau = 2 * Math.PI;

function layerControls(id: CloudDeck) {
  const initial = referenceClouds[id];
  const base = uniform(initial.base / 1000);
  const top = uniform(initial.top / 1000);
  const opacity = uniform(initial.opacity / 100);
  const shift = uniform(0);
  return {
    base,
    top,
    opacity,
    shift,
    shadow: opacity.div(initial.opacity / 100),
    apply(profile: CloudProfile, curve: Float32Array, scale: number) {
      const layer = profile[id];
      base.value = (layer.base * scale) / 1000;
      top.value = (layer.top * scale) / 1000;
      opacity.value = layer.opacity / 100;
      // The reference percentages round to whole numbers in the inspector.
      const offset = curve[layer.coverage];
      if (offset === undefined) throw new RangeError('Invalid cloud coverage');
      shift.value = layer.coverage === initial.coverage ? 0 : offset;
    },
  };
}

export function cloudControls() {
  const banks = layerControls('banks');
  const veil = layerControls('veil');
  const warm = uniform(referenceClouds.palette.warm.clone());
  const cool = uniform(referenceClouds.palette.cool.clone());
  const cream = uniform(referenceClouds.palette.veil.clone());
  let curves: Record<CloudDeck, Float32Array>;
  return {
    phase: uniform(0),
    mode: uniform(2),
    banks,
    veil,
    palette: { warm, cool, veil: cream },
    setCoverageCurves(value: typeof curves) {
      curves = value;
    },
    apply(profile: CloudProfile, scale = 1) {
      banks.apply(profile, curves.banks, scale);
      veil.apply(profile, curves.veil, scale);
      warm.value.copy(profile.palette.warm);
      cool.value.copy(profile.palette.cool);
      cream.value.copy(profile.palette.veil);
    },
  };
}

// Intersect the camera or light ray with the next concentric deck. Heights
// are visual fractions of the giant's radius, independent of the simulation.
export function shell(
  origin: Node<'vec3'>,
  direction: Node<'vec3'>,
  radius: Node<'float'>,
  height: Node<'float'>
) {
  const cosine = dot(origin, direction).max(0);
  const distance = cosine
    .mul(cosine)
    .add(height.mul(radius.mul(2).add(height)))
    .sqrt()
    .sub(cosine);
  return origin.add(direction.mul(distance));
}

// Longitude and latitude in the giant's frame. A child mesh shares its rotation.
export function angles(point: Node<'vec3'>) {
  const local = point.transformDirection(modelWorldMatrixInverse);
  return vec2(local.x.atan(local.z), local.y.clamp(-1, 1).asin());
}

export const deckScale = vec2(1 / tau, 1 / Math.PI);
export const deckOffset = vec2(0.25, 0.5);

// Read one moving deck at any point above the giant. Density keeps the filtered
// reference mask. Extent adds the unclipped overflow, so cores keep their domes.
export function windField(decks: DataTexture, controls: ReturnType<typeof cloudControls>) {
  const { banks, veil } = controls;
  // Crossfade two bounded backtraces. Each resets only while invisible,
  // so persistent jets can keep moving without stretching the vortex.
  const a = controls.phase.add(0.5).fract().sub(0.5);
  const b = controls.phase.sub(0.5);
  const weight = controls.phase.mul(tau).cos().mul(0.5).add(0.5);
  return function sample(point: Node<'vec3'>, layer: 'r' | 'g', level: Node<'float'>) {
    const p = angles(point);
    const eye = p.sub(vec2(0.51, 0.41)).mul(vec2(0.63, 1));
    const swirl = dot(eye, eye).mul(-23).exp();
    const jet = p.y.mul(19).sin().mul(0.65).add(0.35).mul(swirl.oneMinus());
    const spin = vec2(eye.y.mul(-1 / 0.63), eye.x)
      .mul(swirl)
      .mul(8);
    const wind = spin.add(vec2(jet, 0)).mul(layer === 'r' ? 0.044 : 0.106);
    const uv = p.mul(deckScale).add(deckOffset);
    const drift = wind.mul(deckScale);
    const shift = layer === 'r' ? banks.shift : veil.shift;
    function read(phase: Node<'float'>) {
      const packed = texture(decks, uv.sub(drift.mul(phase))).level(level);
      const overflow = (layer === 'r' ? packed.b : packed.a).mul(255).sub(128).div(overflowScale);
      // At zero shift use the original filtered mask exactly. Limit overflow
      // to the shift so expanding a cloud never erases a filtered edge.
      const limit = shift.abs();
      const original = packed[layer];
      const shifted = original.add(overflow.clamp(limit.negate(), limit)).add(shift);
      // Overcast skies still have thinner valleys. Keep this ceiling above
      // both the dense-area threshold and the unmodified reference mask.
      const ceiling = original.add(overflow).mul(0.25).add(0.75).clamp(0.5, 1).max(original);
      return { density: shifted.clamp(0, ceiling), extent: original.add(overflow).add(shift) };
    }
    const first = read(b);
    const second = read(a);
    // Blending two uncorrelated fields lowers their contrast by up to 1/√2 at
    // mid-cycle. Restore it around the dense threshold for the column heights,
    // so the crests sink less every 8 s. The reference look keeps the plain mix.
    const spread = weight.mul(weight).add(weight.oneMinus().mul(weight.oneMinus())).sqrt();
    return {
      density: mix(first.density, second.density, weight),
      extent: mix(first.extent, second.extent, weight).sub(0.5).div(spread).add(0.5),
    };
  };
}

// Sample the fixed bands at the same angular scale as a pixel on the sphere.
function bedSampler(
  base: DataTexture,
  decks: DataTexture,
  controls: ReturnType<typeof cloudControls>
) {
  const footprint = length(normalWorld.dFdx()).max(length(normalWorld.dFdy()));
  const mip = footprint
    .mul(base.image.width / tau)
    .max(1)
    .log2();
  const bed = texture(base, angles(normalWorld).mul(deckScale).add(deckOffset)).level(mip).rgb;
  const field = windField(decks, controls);
  function sample(point: Node<'vec3'>, layer: 'r' | 'g', blur = 0) {
    return field(point, layer, mip.add(blur)).density;
  }
  return { bed, sample };
}

// Project shadows from the middle of each deck with the original strengths.
function shadedBed(
  { bed, sample }: ReturnType<typeof bedSampler>,
  controls: ReturnType<typeof cloudControls>,
  star: Node<'vec3'>
) {
  const { banks, veil } = controls;
  const radius = float(1);
  const bankHeight = banks.base.add(banks.top).mul(0.5);
  const veilHeight = veil.base.add(veil.top).mul(0.5);
  const shadows = controls.mode
    .sub(1)
    .clamp()
    .mul(smoothstep(-0.15, 0.22, dot(normalWorld, star)));
  const shadeLow = sample(shell(normalWorld, star, radius, bankHeight), 'r', 0.65).mul(
    banks.shadow
  );
  const shadeHigh = sample(shell(normalWorld, star, radius, veilHeight), 'g', 1.15).mul(
    veil.shadow
  );
  const diffuse = bed
    .mul(shadeLow.mul(0.55).mul(shadows).oneMinus())
    .mul(shadeHigh.mul(0.48).mul(shadows).oneMinus());
  return { bankHeight, veilHeight, shadows, diffuse };
}

// The bands alone, darkened by the decks that now float in their own shell.
export function bedColor(
  base: DataTexture,
  decks: DataTexture,
  controls: ReturnType<typeof cloudControls>,
  star: Node<'vec3'>
) {
  return shadedBed(bedSampler(base, decks, controls), controls, star).diffuse;
}

export function cloudColor(
  base: DataTexture,
  decks: DataTexture,
  controls: ReturnType<typeof cloudControls>,
  view: Node<'vec3'>,
  star: Node<'vec3'>
) {
  const { banks, veil, palette } = controls;
  const radius = float(1);
  const sampler = bedSampler(base, decks, controls);
  const { bed, sample } = sampler;

  const layers = controls.mode.clamp();
  // Trace the same moving mask at two depths. Only dense cores reach
  // the bright summit, leaving softer, darker flanks at grazing angles.
  function deck(layer: typeof banks, channel: 'r' | 'g') {
    const bottom = sample(shell(normalWorld, view, radius, layer.base), channel);
    const summit = sample(shell(normalWorld, view, radius, layer.top), channel);
    const crest = smoothstep(0.35, 1, summit);
    const coverage = mix(bottom.mul(0.72), 1, crest);
    return { crest, opacity: coverage.mul(layer.opacity).mul(layers) };
  }
  const low = deck(banks, 'r');
  const high = deck(veil, 'g');

  const { bankHeight, veilHeight, shadows, diffuse } = shadedBed(sampler, controls, star);
  const bank = shell(normalWorld, view, radius, bankHeight);
  const shadeBank = sample(
    shell(bank, star, radius.add(bankHeight), veilHeight.sub(bankHeight)),
    'g',
    0.85
  ).mul(veil.shadow);
  const cold = smoothstep(0, 0.18, bed.b.sub(bed.r));
  const tint = mix(palette.warm, palette.cool, cold);
  const lower = mix(bed, tint, 0.58)
    .mul(low.crest.mul(0.44).add(0.64))
    .mul(shadeBank.mul(0.51).mul(shadows).oneMinus());
  const upper = palette.veil.mul(high.crest.mul(0.3).add(0.7));
  return mix(mix(diffuse, lower, low.opacity), upper, high.opacity);
}
