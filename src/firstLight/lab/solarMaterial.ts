import {
  AdditiveBlending,
  BackSide,
  Data3DTexture,
  LinearFilter,
  MeshBasicNodeMaterial,
  type Node,
  RepeatWrapping,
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
  texture3D,
  uniform,
  vec3,
} from 'three/tsl';
import { cellCount, volumeSize } from './solarField';

export function solarMaterial(bytes: Uint8Array, clock: Node<'float'>) {
  const volume = new Data3DTexture(bytes, volumeSize, volumeSize, volumeSize);
  volume.wrapS = volume.wrapT = volume.wrapR = RepeatWrapping;
  volume.minFilter = volume.magFilter = LinearFilter;
  volume.needsUpdate = true;
  const granules = uniform(1);
  const ivory = uniform(0.48);
  const shimmer = uniform(1);
  const spots = uniform(1);
  const spotCount = uniform(6);
  const spotSize = uniform(1);
  const glow = uniform(1);
  const eye = uniform(new Vector3());
  const sample = (p: Node<'vec3'>) => texture3D(volume, p.div(volumeSize));
  const noise = (p: Node<'vec3'>) => sample(p).b.sub(0.5);
  const surface = new MeshBasicNodeMaterial();
  const p = positionLocal.normalize();
  const view = cameraPosition.sub(positionWorld).normalize();
  const rim = dot(view, normalWorld).clamp().oneMinus();
  const footprint = length(p.dFdx()).max(length(p.dFdy()));
  const time = clock.mul(0.24);
  // A slow evolving flow in the star's frame keeps the convection independent of the camera.
  const drift = vec3(time.sin(), time.mul(0.81).cos(), time.mul(0.47).sin());
  const weather = sample(p.mul(5).add(drift.mul(0.35)));
  const flow = sample(p.mul(17).add(drift.mul(0.7)));
  const fineFlow = sample(p.mul(61).add(drift));
  const twist = vec3(flow.ba, weather.b)
    .sub(0.5)
    .mul(1.25)
    .add(vec3(fineFlow.ab, flow.b).sub(0.5).mul(0.46));
  const frequency = granules.mul(31);
  // Local eddies rotate the sampling coordinates themselves. The influence vanishes
  // before the edge of each tile, including at the poles and on the hidden face.
  const tile = p.mul(4.5);
  const local = tile.fract().sub(0.5);
  const seed = sample(tile.floor().add(0.5));
  const axis = vec3(seed.ba, seed.r).sub(0.5);
  const swirl = smoothstep(0.03, 0.49, length(local).mul(granules.max(1)))
    .oneMinus()
    .mul(seed.b.sub(0.5))
    .mul(time.add(seed.a.mul(6.28)).sin().mul(1.7).add(3));
  const offset = p.cross(local).mul(swirl).mul(axis.length()).mul(frequency).div(4.5);
  const q = p.mul(frequency).add(twist).add(offset);
  const cells = texture3D(volume, q.div(cellCount));
  const subCells = texture3D(volume, q.mul(2.42).add(drift.mul(0.45)).div(cellCount));
  const resolved = smoothstep(0.25, 1.05, footprint.mul(frequency)).oneMinus();
  const detail = smoothstep(0.15, 0.56, footprint.mul(frequency)).oneMinus();
  const lane = smoothstep(0.03, 0.43, cells.r);
  const small = smoothstep(0.02, 0.44, subCells.r);
  const flicker = sample(q.mul(6).add(clock.mul(0.78))).a.sub(0.5);
  const pulse = clock.mul(0.63).add(flow.a.mul(6.28)).sin();
  const heat = lane
    .sub(0.56)
    .mul(0.23)
    .add(cells.g.sub(0.54).mul(-0.49))
    .mul(resolved)
    .add(small.sub(0.56).mul(0.17).add(subCells.g.sub(0.54).mul(-0.24)).mul(detail))
    .add(flicker.mul(0.33).mul(shimmer).mul(detail))
    .add(weather.a.sub(0.5).mul(0.29))
    .add(flow.b.sub(0.5).mul(0.23))
    .add(pulse.mul(0.064))
    .add(0.55)
    .clamp();

  // Shared local spot groups, with a ragged umbra and radial penumbra.
  const field = (index: number, x: number, y: number, z: number, size: number) => {
    const delta = p.sub(vec3(x, y, z).normalize());
    const distance = length(delta).div(spotSize.mul(size));
    const strands = noise(delta.normalize().mul(25).add(p.mul(13)));
    const radius = distance.add(strands.mul(0.23)).add(fineFlow.a.sub(0.5).mul(0.48));
    const core = smoothstep(0.39, 0.75, radius).oneMinus();
    const fringe = smoothstep(0.45, 1.7, radius).oneMinus().mul(strands.mul(0.62).add(0.48));
    return core.mul(0.62).add(fringe).mul(spotCount.sub(index).clamp());
  };
  const mask = field(0, -0.46, -0.23, 0.86, 0.087)
    .add(field(1, -0.34, -0.25, 0.91, 0.046))
    .add(field(2, -0.39, -0.31, 0.9, 0.025))
    .add(field(3, 0.71, 0.43, 0.54, 0.091))
    .add(field(4, 0.77, 0.34, 0.54, 0.048))
    .add(field(5, -0.5, 0.2, -0.84, 0.083))
    .add(field(6, 0.23, -0.57, 0.79, 0.052))
    .add(field(7, 0.3, -0.53, 0.79, 0.029))
    .add(field(8, -0.66, 0.37, 0.65, 0.068))
    .add(field(9, 0.83, -0.18, -0.51, 0.075))
    .mul(spots)
    .clamp();
  const amber = vec3(0.83, 0.132, 0.018);
  const gold = vec3(1, 0.56, 0.135);
  const pearl = mix(vec3(1, 0.75, 0.28), vec3(1, 1, 0.96), ivory);
  const honey = mix(amber, gold, smoothstep(0.03, 0.66, heat));
  const light = mix(honey, pearl, smoothstep(0.48, 1, heat));
  const limb = vec3(1, 0.68, 0.38).mul(rim.pow(8)).mul(0.62);
  surface.colorNode = mix(
    light.mul(vec3(1, 1, 1).sub(vec3(0.23, 0.68, 0.78).mul(rim.pow(0.77)))),
    vec3(0.19, 0.035, 0.009).add(heat.mul(vec3(0.162, 0.038, 0.006))),
    mask
  ).add(limb);

  // The far shell is depth-tested against the disk. Measure the closest point of the
  // viewing ray in stellar radii, so the coloured fringe remains attached at any zoom.
  const corona = new MeshBasicNodeMaterial({
    side: BackSide,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const ray = positionLocal.sub(eye).normalize();
  const tangent = eye.sub(ray.mul(dot(ray, eye)));
  const altitude = length(tangent).sub(1).max(0);
  const direction = tangent.normalize();
  const cycle = clock.mul(0.12);
  const activity = noise(
    direction.mul(6).add(vec3(cycle.sin(), cycle.mul(0.7).cos(), cycle.mul(1.1).sin()))
  ).add(0.5);
  const sweep = direction.mul(35).add(altitude.mul(13)).add(clock.mul(0.035));
  const plume = noise(sweep).add(0.5);
  const hair = noise(direction.mul(255).add(plume.mul(2)).add(altitude.mul(13)).add(time)).add(0.5);
  const height = hair.pow(3).mul(0.065).add(0.006).mul(plume.add(0.5));
  const spicules = smoothstep(0, 1, altitude.div(height)).oneMinus();
  const depth = altitude.div(activity.mul(0.066).add(0.031));
  const aura = depth.mul(-1.6).exp().mul(0.32).add(altitude.mul(-47).exp().mul(0.57));
  const rays = plume.mul(hair.add(0.12)).mul(activity).mul(depth.mul(-1.75).exp()).mul(0.7);
  corona.colorNode = vec3(1, 0.27, 0.13)
    .mul(aura)
    .add(vec3(1, 0.54, 0.28).mul(spicules))
    .add(vec3(1, 0.36, 0.26).mul(rays))
    .mul(glow)
    .mul(smoothstep(0.38, 0.58, altitude).oneMinus());
  return {
    surface,
    corona,
    volume,
    eye,
    granules,
    ivory,
    shimmer,
    spots,
    spotCount,
    spotSize,
    glow,
  };
}
