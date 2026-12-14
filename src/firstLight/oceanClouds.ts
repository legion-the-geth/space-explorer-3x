import {
  type DataTexture,
  Matrix3,
  Matrix4,
  MeshBasicNodeMaterial,
  type Node,
  Vector3,
  Vector4,
} from 'three/webgpu';
import {
  Break,
  Fn,
  If,
  Loop,
  cameraPosition,
  dot,
  float,
  int,
  length,
  mix,
  normalWorld,
  positionWorld,
  smoothstep,
  texture,
  uniform,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import { cycloneAxis, cycloneCore, cycloneEdge } from './oceanWeather';

const tau = 2 * Math.PI;
const base = 1.004;
const eye = new Vector3(...cycloneAxis);
const stepsPerTurn = 24;
const shearStep = tau / stepsPerTurn;

// Inverse rotations for sampling the baked map. Spin in the drifting frame
// so the eye travels with the fronts, even across the longitude seam.
export function weatherMotion() {
  const sky = new Matrix3();
  const cyclone = new Matrix3();
  const rotation = new Matrix4();
  const flow = new Vector4(0, 0, 0, 0);
  let drift = 0;
  let spin = 0;
  let shear = 0;
  let acceleration = 1;

  // X tracks the full turn of the wall relative to the arms. Between them
  // Y/Z carry two offsets 15 degrees apart, W fades to the next before wrap.
  function updateFlow() {
    if (acceleration === 1) {
      flow.set(0, 0, 0, 0);
      return;
    }
    const phase = (shear * stepsPerTurn) % 1;
    flow.set(
      tau * shear,
      phase * shearStep,
      (phase - 1) * shearStep,
      phase * phase * (3 - 2 * phase)
    );
  }

  function setAcceleration(factor: number) {
    acceleration = factor;
    updateFlow();
  }

  function advance(seconds: number, speed: number, period: number) {
    drift = (drift + (seconds * speed) / 1200) % 1;
    if (period > 0) {
      const turns = seconds / period;
      spin = (spin + turns) % 1;
      shear = (shear + turns * (acceleration - 1)) % 1;
      updateFlow();
    }
    sky.setFromMatrix4(rotation.makeRotationY(-tau * drift));
    cyclone.setFromMatrix4(rotation.makeRotationAxis(eye, tau * spin));
  }

  function reset() {
    drift = spin = shear = 0;
    sky.identity();
    cyclone.identity();
    updateFlow();
  }

  return { sky, cyclone, flow, advance, setAcceleration, reset };
}

export function oceanClouds(map: DataTexture, direction: Vector3) {
  const star = vec3(direction);
  const thickness = uniform(0.02);
  const shift = uniform(0);
  const motion = weatherMotion();
  const sky = uniform(motion.sky);
  const cyclone = uniform(motion.cyclone);
  const flow = uniform(motion.flow);
  const shadows = uniform(1);
  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false });

  function lookup(n: Node<'vec3'>, mip: Node<'float'>) {
    const u = n.z.atan(n.x.negate()).div(tau);
    const v = n.y.clamp(-1, 1).asin().div(Math.PI).add(0.5);
    return texture(map, vec2(u, v)).level(mip);
  }

  // The wall gets the full boost. It falls to zero before the outer arms
  // meet the drifting sky. Keep this sampling common to all light rays.
  function innerFlow(n: Node<'vec3'>, alignment: Node<'float'>, mip: Node<'float'>) {
    const centre = vec3(eye).mul(alignment);
    const spoke = n.sub(centre);
    const tangent = vec3(eye).cross(spoke);
    const radius = length(spoke);
    function advect(angle: Node<'float'>) {
      return lookup(centre.add(spoke.mul(angle.cos())).add(tangent.mul(angle.sin())), mip);
    }
    const boost = smoothstep(0.055, 0.3, radius).oneMinus();
    const arms = mix(advect(flow.y.mul(boost)), advect(flow.z.mul(boost)), flow.w).toVar();
    // Let the wall complete real revolutions without stretching the spiral.
    If(radius.lessThan(0.135), () => {
      arms.assign(mix(advect(flow.x), arms, smoothstep(0.047, 0.135, radius)));
    });
    return arms;
  }

  function sample(p: Node<'vec3'>, mip: Node<'float'>) {
    const n = sky.mul(p.normalize()).toVar();
    const alignment = dot(n, vec3(eye));
    const field = vec4(0).toVar();
    If(alignment.greaterThan(cycloneEdge), () => {
      const rotated = cyclone.mul(n).toVar();
      If(alignment.greaterThan(cycloneCore).and(flow.x.greaterThan(0)), () => {
        field.assign(innerFlow(rotated, alignment, mip));
      }).Else(() => {
        field.assign(lookup(rotated, mip));
        If(alignment.lessThan(cycloneCore), () => {
          const weight = smoothstep(cycloneEdge, cycloneCore, alignment);
          field.assign(mix(lookup(n, mip), field, weight));
        });
      });
    }).Else(() => {
      field.assign(lookup(n, mip));
    });
    const mask = field.r.add(shift);
    const core = smoothstep(0.425, 0.84, mask);
    const top = core.mul(field.g.mul(0.85).add(0.18)).add(0.105).clamp();
    return {
      top,
      density: smoothstep(0.315, 0.765, mask).pow(1.75),
      detail: field.b.add(field.a).sub(1),
    };
  }

  // Trace the star ray through the same varying column heights as the shell.
  const incidence = dot(normalWorld, star);
  const shadow = Fn(() => {
    const shade = float(0).toVar();
    If(shadows.greaterThan(0).and(incidence.greaterThan(0)), () => {
      Loop(5, ({ i }) => {
        const level = float(i).add(0.5).div(5);
        const radius = thickness.mul(level).add(base);
        const t = incidence.mul(incidence).add(radius.mul(radius)).sub(1).sqrt().sub(incidence);
        const column = sample(normalWorld.add(star.mul(t)), float(0.9));
        shade.addAssign(smoothstep(-0.09, 0.09, column.top.sub(level)).mul(column.density));
      });
    });
    return shade
      .mul(-1.25)
      .exp()
      .oneMinus()
      .mul(smoothstep(0, 0.1, incidence));
  })();

  material.colorNode = Fn(() => {
    // Start at the outside of the shell. Rays missing the sea may see the
    // far shoulder of a bank, even beyond the silhouette of the planet.
    const ray = positionWorld.sub(cameraPosition).normalize();
    const mid = dot(positionWorld, ray).negate();
    const nearestSq = dot(positionWorld, positionWorld).sub(mid.mul(mid));
    const seaHit = mid.sub(nearestSq.oneMinus().max(0).sqrt());
    const distance = nearestSq.lessThan(1).select(seaHit, mid.mul(2)).max(0);
    const count = distance.mul(240).ceil().clamp(12, 64);
    const step = distance.div(count);
    const lod = length(positionWorld.dFdx())
      .max(length(positionWorld.dFdy()))
      .mul(map.image.width / tau)
      .max(1)
      .log2()
      .min(2);
    const opacity = float(0).toVar();
    const depth = float(0).toVar();
    Loop(int(count), ({ i }) => {
      const t = float(i).add(0.5).mul(step);
      const p = positionWorld.add(ray.mul(t));
      const height = length(p).sub(base).div(thickness);
      const column = sample(p, lod);
      const fog = smoothstep(-0.06, 0.075, column.top.sub(height))
        .mul(smoothstep(-0.025, 0.045, height))
        .mul(column.density);
      const absorbed = fog
        .mul(step.div(thickness))
        .mul(-11)
        .exp()
        .oneMinus()
        .mul(opacity.oneMinus())
        .toVar();
      depth.addAssign(t.mul(absorbed));
      opacity.addAssign(absorbed);
      If(opacity.greaterThan(0.998), () => {
        Break();
      });
    });

    // Shade the optical centre of the visible cloud, with short, progressively
    // softer samples along the light ray to pick out lobes and shadowed flanks.
    const point = positionWorld.add(ray.mul(depth.div(opacity.max(0.0001))));
    const height = length(point).sub(base).div(thickness).clamp();
    const local = sample(point, lod);
    function occlusion(offset: number, blur: number) {
      const p = point.add(star.mul(thickness.mul(offset)));
      const h = length(p).sub(base).div(thickness);
      const other = sample(p, lod.add(blur));
      return smoothstep(-0.1, 0.18, other.top.sub(h)).mul(other.density);
    }
    const blocked = occlusion(0.17, 0)
      .mul(0.46)
      .add(occlusion(0.43, 0.4).mul(0.34))
      .add(occlusion(0.94, 1).mul(0.2));
    const sun = dot(point.normalize(), star);
    const horizon = length(point).sub(1).max(0).mul(2).sqrt();
    const lit = smoothstep(-0.015, 0.18, sun.add(horizon));
    const dusk = smoothstep(-0.09, 0.45, sun);
    const ambient = mix(vec3(0.004, 0.011, 0.033), vec3(0.1, 0.16, 0.29), dusk).mul(
      height.mul(0.64).add(0.58)
    );
    const direct = mix(vec3(1, 0.5, 0.25), vec3(0.84, 0.84, 0.77), dusk)
      .mul(lit)
      .mul(blocked.mul(0.94).oneMinus())
      .mul(height.mul(0.7).add(0.43))
      .mul(local.detail.mul(0.17).add(1));
    return vec4(ambient.add(direct), opacity.mul(1.003).clamp());
  })();

  return { material, shadow, motion, shift, shadows, thickness, base };
}
