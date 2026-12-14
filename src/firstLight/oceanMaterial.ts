import {
  type Data3DTexture,
  type DataTexture,
  MeshBasicNodeMaterial,
  type Node,
  Vector3,
} from 'three/webgpu';
import {
  cameraPosition,
  dot,
  length,
  mix,
  normalWorld,
  positionLocal,
  positionWorld,
  smoothstep,
  texture,
  texture3D,
  uniform,
  vec3,
} from 'three/tsl';

export function oceanMaterial(
  map: DataTexture,
  volume: Data3DTexture,
  lightDirection: Vector3,
  shadow: Node<'float'>
) {
  const material = new MeshBasicNodeMaterial();
  const currents = uniform(1);
  const reflection = uniform(1);
  const shimmer = uniform(1);
  const fineness = uniform(1);
  const phase = uniform(0);
  const star = vec3(lightDirection);
  const view = cameraPosition.sub(positionWorld).normalize();
  const globe = normalWorld;
  const incidence = dot(globe, star);
  const horizon = smoothstep(-0.09, 0.12, incidence);
  const day = incidence.clamp().pow(0.65);
  const rim = dot(globe, view).clamp().oneMinus();
  const footprint = length(globe.dFdx()).max(length(globe.dFdy()));
  const mip = footprint
    .mul(map.image.width / (2 * Math.PI))
    .max(1)
    .log2();
  const water = texture(map).level(mip);

  const dye = water.r.sub(0.31).mul(currents).add(0.31).clamp();
  const ink = vec3(0.003, 0.012, 0.057);
  const cobalt = vec3(0.009, 0.086, 0.265);
  const petrol = vec3(0.018, 0.42, 0.55);
  const sea = mix(mix(ink, cobalt, dye), petrol, dye.pow(3.2));
  const light = vec3(0.012, 0.022, 0.055)
    .add(vec3(0.15, 0.21, 0.29).mul(smoothstep(-0.35, 0.35, incidence)))
    .add(vec3(0.97, 0.86, 0.78).mul(day));

  // Sample local slopes independently of the currents and diffuse light.
  const frequency = vec3(108, 192, 116).mul(fineness);
  const uvw = positionLocal.normalize().mul(frequency).div(volume.image.width);
  const fine = texture3D(volume, uvw).rgb.mul(2).sub(1);
  // Fade subpixel slopes towards the mean instead of letting the limb sparkle
  // at random as the camera moves. Keep the original map intact at ×1.
  const resolved = smoothstep(1, 5, footprint.mul(frequency.z)).oneMinus();
  const slopes = mix(water.gba.mul(2).sub(1), fine.mul(resolved), fineness.sub(1).clamp());
  // Rotate in XY, then YZ. Orthogonal axes preserve the perturbation length
  // and avoid a periodic stretch of the whole reflection.
  const x = slopes.x.mul(phase.cos()).add(slopes.y.mul(phase.sin()));
  const perpendicular = slopes.y.mul(phase.cos()).sub(slopes.x.mul(phase.sin()));
  const cross = phase.mul(1.5);
  const y = perpendicular.mul(cross.cos()).add(slopes.z.mul(cross.sin()));
  const z = slopes.z.mul(cross.cos()).sub(perpendicular.mul(cross.sin()));
  const normal = globe.add(vec3(x, y, z).mul(shimmer.mul(0.105))).normalize();
  const half = star.add(view).normalize();
  // Spread the glints along the limb as the star approaches the horizon.
  const across = dot(normal, star.cross(view));
  const alignment = dot(normal, half).add(across.mul(across).mul(0.436)).clamp();
  const fresnel = dot(view, half).clamp().oneMinus().pow(4);
  const envelope = horizon.mul(reflection).mul(fresnel.mul(2.4).add(0.96));
  const sheen = dot(globe, half).clamp().pow(26).mul(0.11);
  const shine = alignment.pow(200).mul(0.57).add(alignment.pow(1730).mul(4.1));
  const gold = vec3(1, 0.55, 0.22).mul(shine.add(sheen).mul(envelope));
  const reflected = gold.div(gold.add(1));

  const edge = vec3(0.014, 0.16, 0.34)
    .mul(rim.pow(4))
    .add(vec3(0.19, 0.46, 0.71).mul(rim.pow(18)))
    .mul(horizon.add(0.055));
  material.colorNode = sea
    .mul(light)
    .mul(shadow.mul(0.75).oneMinus())
    .add(reflected.mul(shadow.oneMinus()))
    .add(edge);
  return { material, currents, reflection, shimmer, phase, fineness };
}
