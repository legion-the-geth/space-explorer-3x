import {
  type Node,
  DataTexture,
  DoubleSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshBasicNodeMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
} from 'three/webgpu';
import {
  cameraPosition,
  dot,
  length,
  mix,
  modelWorldMatrix,
  normalWorld,
  positionWorld,
  smoothstep,
  texture,
  vec3,
} from 'three/tsl';
import { sunlight } from './geometry';
import { bedColor, cloudColor, type cloudControls } from './clouds';

export const tilt = 0.39;
export const inclination = 0.19;
export const ringAxis = new Vector3(
  -Math.sin(tilt) * Math.cos(inclination),
  Math.cos(tilt) * Math.cos(inclination),
  Math.sin(inclination)
);
export const inner = 1.16;
export const outer = 1.94;
export const star = vec3(...sunlight);
const axis = vec3(ringAxis);
const incidence = dot(normalWorld, star);
const view = cameraPosition.sub(positionWorld).normalize();
const rim = dot(normalWorld, view).clamp().oneMinus();
export const nightFill = vec3(0.006, 0.012, 0.028);
export const starColor = vec3(1.75, 1.48, 1.14);
export const hazeColor = vec3(1, 0.57, 0.21);

export function surfaceTexture(bytes: Uint8Array, colorSpace: string = SRGBColorSpace) {
  const width = Math.sqrt(bytes.length / 2);
  const map = new DataTexture(bytes, width, width / 2);
  map.wrapS = RepeatWrapping;
  map.colorSpace = colorSpace;
  map.generateMipmaps = true;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}

// One radial profile for the ring itself and its shadow on the clouds.
export function density(radius: Node<'float'>) {
  const edge = smoothstep(inner, inner + 0.04, radius).mul(
    smoothstep(outer - 0.08, outer, radius).oneMinus()
  );
  const gap = smoothstep(0.012, 0.024, radius.sub(1.64).abs());
  // Fade frequencies that the current pixel footprint cannot resolve.
  const wave = (frequency: number) =>
    radius
      .mul(frequency)
      .sin()
      .mul(smoothstep(1.2, 3.14, radius.fwidth().mul(frequency)).oneMinus());
  const lines = wave(718).mul(0.16).add(wave(257).mul(0.15));
  return edge
    .mul(gap)
    .mul(lines.add(wave(67).mul(0.15)).add(0.46))
    .clamp();
}

// Shadow of the rings where the star ray from this point crosses their plane.
export function ringShadow(point: Node<'vec3'>) {
  const t = dot(point, axis).negate().div(dot(star, axis));
  const crossing = point.add(star.mul(t));
  return density(length(crossing))
    .mul(smoothstep(0, 0.04, t))
    .mul(0.85);
}

// Keep a narrow twilight band and let grazing light fall off across the disk.
export function daylight(incidence: Node<'float'>, shadow: Node<'float'>) {
  const horizon = smoothstep(-0.17, 0.23, incidence);
  const direct = incidence.clamp().pow(0.8).mul(0.83).add(0.17);
  return horizon.mul(direct).mul(shadow.oneMinus());
}

// In relief mode the decks float in their own shell above the shaded bands.
export function giantMaterial(
  map: DataTexture,
  decks: DataTexture,
  controls: ReturnType<typeof cloudControls>,
  relief = false
) {
  const material = new MeshBasicNodeMaterial();
  const day = daylight(incidence, ringShadow(positionWorld));
  const light = nightFill.add(starColor.mul(day));
  const haze = hazeColor.mul(rim.pow(4)).mul(day.add(0.02));
  const color = relief
    ? bedColor(map, decks, controls, star)
    : cloudColor(map, decks, controls, view, star);
  material.colorNode = color.mul(light).add(haze);
  return material;
}

export function iceMaterial(map: DataTexture, detailMap: DataTexture) {
  const material = new MeshBasicNodeMaterial();
  // UV derivatives diverge at the poles. Estimate a pixel's angular footprint
  // on the smooth sphere instead, and filter both maps at the same scale.
  const footprint = length(normalWorld.dFdx()).max(length(normalWorld.dFdy()));
  const mip = footprint
    .mul(map.image.width / (2 * Math.PI))
    .max(1)
    .log2();
  const ice = texture(map).level(mip);
  const detail = texture(detailMap).level(mip);
  const normal = detail.rgb.mul(2).sub(1).transformDirection(modelWorldMatrix);
  const roughness = detail.a;
  // Keep the horizon of the parent sphere even where a ridge faces the star.
  const horizon = smoothstep(-0.075, 0.13, incidence);
  const day = smoothstep(-0.16, 0.67, dot(normal, star)).mul(horizon);
  const twilight = vec3(0.08, 0.105, 0.19).mul(smoothstep(-0.18, 0.27, incidence));
  const light = vec3(0.007, 0.017, 0.055)
    .add(twilight)
    .add(vec3(1.36, 1.19, 1.02).mul(day));
  const halfVector = view.add(star).normalize();
  const gloss = roughness.oneMinus();
  const highlight = dot(normal, halfVector)
    .clamp()
    .pow(gloss.pow(3).mul(420).add(12))
    .mul(gloss.pow(2).mul(1.35).add(0.07))
    .mul(day);
  const glow = vec3(0.005, 0.43, 0.61)
    .mul(ice.a)
    .mul(smoothstep(-0.9, 0.05, incidence));
  const reflected = vec3(0.018, 0.061, 0.15).mul(rim.pow(3));
  material.colorNode = ice.rgb.mul(light.add(highlight)).add(glow).add(reflected);
  return material;
}

// The rings never cross the cloud shell, so each ring point lies entirely in front
// of it or behind it. Beyond the closest approach to the centre means behind.
// Draw the far half before the shell and the near half after it.
export function ringMaterial(half: 'far' | 'near') {
  const material = new MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
  const far = dot(positionWorld, positionWorld.sub(cameraPosition)).greaterThan(0);
  const keep = half === 'far' ? far : far.not();
  const radius = length(positionWorld);
  const behind = dot(positionWorld, star).negate();
  const impact = length(positionWorld.add(star.mul(behind)));
  const shadow = smoothstep(0.98, 1.02, impact)
    .oneMinus()
    .mul(smoothstep(0, 0.05, behind));
  const bronze = radius.mul(27).sin().mul(0.32).add(0.56);
  material.colorNode = mix(vec3(0.074, 0.086, 0.11), vec3(0.73, 0.42, 0.23), bronze).mul(
    shadow.mul(0.96).oneMinus()
  );
  material.opacityNode = keep.select(density(radius), 0);
  return material;
}
