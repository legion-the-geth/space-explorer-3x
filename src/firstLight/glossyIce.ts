import { type DataTexture, MeshBasicNodeMaterial } from 'three/webgpu';
import {
  cameraPosition,
  dot,
  length,
  modelWorldMatrix,
  normalWorld,
  positionWorld,
  positionLocal,
  smoothstep,
  texture,
  vec2,
  vec3,
  attribute,
} from 'three/tsl';
import { sunlight } from './geometry';
const star = vec3(...sunlight);
const view = cameraPosition.sub(positionWorld).normalize();
export function glossyIceMaterial(map: DataTexture, detailMap: DataTexture, slabs = false) {
  const material = new MeshBasicNodeMaterial();
  const radial = positionLocal.normalize();
  const globe = slabs ? radial.transformDirection(modelWorldMatrix) : normalWorld;
  const incidence = dot(globe, star);
  const rim = dot(globe, view).clamp().oneMinus();
  // UV derivatives diverge at the poles. Estimate a pixel's angular footprint
  // on the smooth sphere instead, and filter both maps at the same scale.
  const footprint = length(globe.dFdx()).max(length(globe.dFdy()));
  const mip = footprint
    .mul(map.image.width / (2 * Math.PI))
    .max(1)
    .log2();
  // Project the same ice over the entire crust without seams between facets.
  const uv = slabs
    ? vec2(radial.z.atan(radial.x.negate()).div(2 * Math.PI), radial.y.asin().div(Math.PI).add(0.5))
    : undefined;
  const ice = texture(map, uv).level(mip);
  const detail = texture(detailMap, uv).level(mip);
  const mapped = detail.rgb.mul(2).sub(1).transformDirection(modelWorldMatrix);
  const normal = slabs ? normalWorld.add(mapped.sub(globe)).normalize() : mapped;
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
    .pow(gloss.pow(3).mul(740).add(23))
    .mul(gloss.pow(2).mul(5.2).add(0.1))
    .mul(day);
  const glow = vec3(0.005, 0.43, 0.61)
    .mul(ice.a)
    .mul(smoothstep(-0.9, 0.05, incidence));
  const reflected = vec3(0.018, 0.061, 0.15).mul(rim.pow(3));
  const shine = dot(normal, halfVector).clamp().pow(24).mul(gloss).mul(0.52).mul(day);
  const sheen = dot(normal, view).clamp().oneMinus().pow(4).mul(horizon).mul(gloss);
  material.colorNode = ice.rgb
    .mul(light)
    .add(glow)
    .add(reflected)
    .add(vec3(0.44, 0.8, 1).mul(sheen.mul(0.58).add(shine)))
    .add(vec3(1, 0.99, 0.97).mul(highlight.div(highlight.mul(0.85).add(1))));
  if (slabs) {
    const frost = attribute('lip', 'float');
    material.colorNode = material.colorNode.add(
      vec3(0.44, 0.8, 0.99).mul(frost).mul(horizon.mul(0.48).add(0.022))
    );
  }
  return material;
}
