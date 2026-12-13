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
  normalWorld,
  positionWorld,
  smoothstep,
  texture,
  vec3,
} from 'three/tsl';
import { sunlight } from './geometry';

export const tilt = 0.39;
export const inclination = 0.19;
export const ringAxis = new Vector3(
  -Math.sin(tilt) * Math.cos(inclination),
  Math.cos(tilt) * Math.cos(inclination),
  Math.sin(inclination)
);
export const inner = 1.16;
export const outer = 1.94;
const star = vec3(...sunlight);
const axis = vec3(ringAxis);
const incidence = dot(normalWorld, star);
const view = cameraPosition.sub(positionWorld).normalize();
const rim = dot(normalWorld, view).clamp().oneMinus();

export function surfaceTexture(bytes: Uint8Array) {
  const width = Math.sqrt(bytes.length / 2);
  const map = new DataTexture(bytes, width, width / 2);
  map.wrapS = RepeatWrapping;
  map.colorSpace = SRGBColorSpace;
  map.generateMipmaps = true;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}

// One radial profile for the ring itself and its shadow on the clouds.
function density(radius: Node<'float'>) {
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

export function giantMaterial(map: DataTexture) {
  const material = new MeshBasicNodeMaterial();
  const t = dot(positionWorld, axis).negate().div(dot(star, axis));
  const crossing = positionWorld.add(star.mul(t));
  const shadow = density(length(crossing))
    .mul(smoothstep(0, 0.04, t))
    .mul(0.85);
  const day = smoothstep(-0.69, 0.45, incidence).mul(shadow.oneMinus());
  const fill = vec3(0.03, 0.04, 0.053);
  const light = fill.add(vec3(1.75, 1.48, 1.14).mul(day));
  const haze = vec3(1, 0.57, 0.21).mul(rim.pow(4)).mul(day.add(0.02));
  material.colorNode = texture(map).rgb.mul(light).add(haze);
  return material;
}

export function iceMaterial(map: DataTexture) {
  const material = new MeshBasicNodeMaterial();
  const ice = texture(map);
  const day = smoothstep(-0.065, 0.52, incidence);
  const light = vec3(0.007, 0.017, 0.055).add(vec3(1.43, 1.25, 1.1).mul(day));
  const glow = vec3(0.005, 0.43, 0.61)
    .mul(ice.a)
    .mul(smoothstep(-0.9, 0.05, incidence));
  const reflected = vec3(0.018, 0.061, 0.15).mul(rim.pow(3));
  material.colorNode = ice.rgb.mul(light).add(glow).add(reflected);
  return material;
}

export function ringMaterial() {
  const material = new MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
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
  material.opacityNode = density(radius);
  return material;
}
