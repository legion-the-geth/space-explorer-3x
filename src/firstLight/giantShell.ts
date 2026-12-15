import { type DataTexture, MeshBasicNodeMaterial, type Node } from 'three/webgpu';
import {
  Break,
  Fn,
  If,
  Loop,
  cameraPosition,
  dot,
  float,
  length,
  mix,
  positionWorld,
  smoothstep,
  texture,
  uniform,
  vec3,
  vec4,
} from 'three/tsl';
import { angles, deckOffset, deckScale, shell, windField, type cloudControls } from './clouds';
import { daylight, hazeColor, nightFill, ringShadow, star, starColor } from './materials';

const tau = 2 * Math.PI;
const maxSteps = 160;

// Both decks of Auréon as height fields in one transparent shell, after the
// ocean clouds of Nérée. The giant is a unit sphere at the world origin. The
// shell is its child, so the masks keep the giant's frame. Heights stay visual.
export function giantShell(
  base: DataTexture,
  decks: DataTexture,
  controls: ReturnType<typeof cloudControls>
) {
  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  const limb = uniform(1);
  const field = windField(decks, controls);
  const { banks, veil, palette } = controls;
  const shadows = controls.mode.sub(1).clamp();
  type Layer = typeof banks;
  type Deck = { layer: Layer; channel: 'r' | 'g' };

  // The column rises with the unclipped density. Cores above one keep a dome
  // instead of a flat plateau. Thin wisps stay close to the base of their deck.
  function column({ channel }: Deck, point: Node<'vec3'>, level: Node<'float'>) {
    const sample = field(point, channel, level);
    return { density: sample.density, top: smoothstep(0, 1.3, sample.extent) };
  }

  function height({ layer }: Deck, point: Node<'vec3'>) {
    return length(point).sub(1).sub(layer.base).div(layer.top.sub(layer.base));
  }

  material.colorNode = Fn(() => {
    // Enter at the outside of the shell. Rays missing the bands may still cross
    // the shoulder of a crest beyond the silhouette of the giant.
    const ray = positionWorld.sub(cameraPosition).normalize();
    const mid = dot(positionWorld, ray).negate();
    const nearestSq = dot(positionWorld, positionWorld).sub(mid.mul(mid));
    const hits = nearestSq.lessThan(1);
    // The bands are a cloud floor, not a solid ground with clear air above it.
    // Beyond the silhouette, extend them up to the base of the banks.
    const floor = banks.base.add(1);
    const grounded = nearestSq.lessThan(floor.mul(floor)).and(hits.not());
    const floorHit = mid.sub(floor.mul(floor).sub(nearestSq).max(0).sqrt());
    // Nothing below the banks absorbs light. Stop there even on rays that hit
    // the opaque disk. A grazing ray may cross both decks a second time.
    const distance = nearestSq.lessThan(floor.mul(floor)).select(floorHit, mid.mul(2)).max(0);
    const bankRadius = banks.top.add(1);
    const bankHalf = bankRadius.mul(bankRadius).sub(nearestSq).max(0).sqrt();
    const enter = mid.sub(bankHalf);
    const exit = mid.add(bankHalf);
    // Filter by the lateral size of a pixel, not by the stretched footprint of
    // the shell, which would blur the decks exactly where they meet the sky.
    const spread = length(ray.dFdx()).max(length(ray.dFdy()));
    const lod = length(positionWorld.sub(cameraPosition))
      .mul(spread)
      .mul(decks.image.width / tau)
      .max(1)
      .log2();

    // Short vertical steps inside the decks, longer ones along the limb.
    const thinnest = banks.top.sub(banks.base).min(veil.top.sub(veil.base));
    const rise = thinnest.div(7);
    const reach = distance.div(maxSteps - 20).max(0.0035);
    // Even a very thin veil must leave enough steps for the banks. Reserve
    // two shorter steps exactly at their boundaries, plus rounding headroom.
    const minStep = distance.div(maxSteps - 4);
    const t = float(0).toVar();
    // Per deck: its own opacity, its visible share and the depth of that share.
    function accumulate(layer: Layer, channel: 'r' | 'g') {
      const zero = () => float(0).toVar();
      return { layer, channel, own: zero(), alpha: zero(), depth: zero() };
    }
    const low = accumulate(banks, 'r');
    const high = accumulate(veil, 'g');
    type Accumulator = typeof low;

    function absorb(
      deck: Accumulator,
      other: Accumulator,
      p: Node<'vec3'>,
      dt: Node<'float'>,
      slope: Node<'float'>
    ) {
      const { density, top } = column(deck, p, lod);
      const thickness = deck.layer.top.sub(deck.layer.base);
      // Integrate the column over the height spanned by the step. This keeps
      // the opacity continuous in the column top, without terraces.
      const centre = height(deck, p);
      const half = slope.mul(dt).div(thickness).mul(0.5).max(0.04);
      // The banks keep crisp domes. The veil is a high haze: its top fades out
      // and its base reaches down across the clear gap above the banks. A box
      // filter of the edges keeps the same opacity for a vertical ray.
      const soft = deck === high;
      const crown = soft ? half.max(top.mul(0.5)) : half;
      const foot = soft ? half.max(veil.base.sub(banks.top).div(thickness)) : half;
      const below = top.sub(centre.sub(crown)).div(crown.mul(2)).clamp();
      const above = centre.add(foot).div(foot.mul(2)).clamp();
      const fog = below.mul(above).mul(density);
      // Low wisps behave as a film. They absorb across their vertical extent
      // only, so seen edge-on they do not build a ring floating above the limb.
      // The veil keeps this patchy look at the limb, as when seen from above.
      const film = soft ? float(1) : smoothstep(0.12, 0.42, top).oneMinus();
      const path = mix(dt, dt.mul(slope), film);
      const absorbed = fog
        .mul(path.div(thickness))
        .mul(-3.6)
        .exp()
        .oneMinus()
        .mul(deck.own.oneMinus());
      // Each deck keeps its maximum opacity. A deck in front dims the next one.
      const visible = absorbed
        .mul(deck.layer.opacity)
        .mul(other.own.mul(other.layer.opacity).oneMinus());
      deck.own.addAssign(absorbed);
      deck.alpha.addAssign(visible);
      deck.depth.addAssign(t.add(dt.mul(0.5)).mul(visible));
    }

    Loop(maxSteps, () => {
      If(t.greaterThanEqual(distance), () => {
        Break();
      });
      const here = positionWorld.add(ray.mul(t));
      const slope = dot(ray, here.normalize()).abs().toVar();
      const before = t.lessThan(enter);
      const inside = before.not().and(t.lessThan(exit));
      const stop = before.select(enter, inside.select(exit, distance)).min(distance);
      const dt = rise
        .div(slope.max(rise.div(reach)))
        .max(minStep)
        .min(stop.sub(t))
        .toVar();
      const p = here.add(ray.mul(dt.mul(0.5))).toVar();
      If(inside, () => {
        absorb(low, high, p, dt, slope);
      }).Else(() => {
        absorb(high, low, p, dt, slope);
      });
      t.addAssign(dt);
    });

    // Light each deck at the optical centre of its own visible part. A shared
    // centre could fall in the clear gap between the banks and the veil.
    function shade(deck: Accumulator) {
      const weight = deck.alpha;
      const point = positionWorld.add(ray.mul(deck.depth.div(weight.max(0.00001))));
      const normal = point.normalize();
      const altitude = length(point).sub(1).max(0);
      const crest = height(deck, point).clamp();
      // Crests still see the star after the bands below have entered the night.
      const sun = dot(normal, star);
      const day = daylight(sun.add(altitude.mul(2).sqrt()), ringShadow(point));
      const dusk = smoothstep(-0.12, 0.32, sun);
      const tint = mix(vec3(1.8, 0.86, 0.4), starColor, dusk);

      // Short probes towards the star separate lit faces from shadowed flanks.
      const thickness = deck.layer.top.sub(deck.layer.base);
      const span = thickness.mul(2).max(0.012);
      function occlusion(offset: number, blur: number) {
        const q = point.add(star.mul(span.mul(offset)));
        const other = column(deck, q, lod.add(blur));
        return smoothstep(-0.1, 0.18, other.top.sub(height(deck, q))).mul(other.density);
      }
      const blocked = occlusion(0.17, 0)
        .mul(0.46)
        .add(occlusion(0.43, 0.4).mul(0.34))
        .add(occlusion(0.94, 1).mul(0.2))
        .mul(shadows);

      let albedo: Node<'vec3'>;
      let cast: Node<'float'> = float(0);
      if (deck === low) {
        const bed = texture(base, angles(normal).mul(deckScale).add(deckOffset)).level(lod).rgb;
        const cold = smoothstep(0, 0.18, bed.b.sub(bed.r));
        albedo = mix(bed, mix(palette.warm, palette.cool, cold), 0.58).mul(
          crest.mul(0.44).add(0.64)
        );
        // The veil shades the banks from the middle of its own deck.
        const veilMiddle = veil.base.add(veil.top).mul(0.5);
        const through = shell(point, star, length(point), veilMiddle.sub(altitude).max(0));
        cast = field(through, 'g', lod.add(0.85)).density.mul(veil.shadow).mul(0.51).mul(shadows);
      } else {
        albedo = palette.veil.mul(crest.mul(0.3).add(0.7));
      }
      const light = nightFill.add(
        tint.mul(day).mul(blocked.mul(0.85).oneMinus()).mul(cast.oneMinus())
      );
      const rim = dot(normal, ray).abs().oneMinus();
      const haze = hazeColor.mul(rim.pow(4)).mul(day.add(0.02));
      return albedo.mul(light).add(haze).mul(weight);
    }

    // Behind the decks, the extended floor takes the colour and light of the bands.
    const ground = positionWorld.add(ray.mul(distance));
    const across = ground.normalize();
    const bands = texture(base, angles(across).mul(deckScale).add(deckOffset)).level(lod).rgb;
    const floorDay = daylight(dot(across, star), ringShadow(ground));
    const floorColor = bands
      .mul(nightFill.add(starColor.mul(floorDay)))
      .add(hazeColor.mul(floorDay.add(0.02)));
    const decksAlpha = low.alpha.add(high.alpha).clamp();
    const decksColor = shade(low).add(shade(high));
    const behind = grounded.select(decksAlpha.oneMinus(), 0);
    const opacity = decksAlpha.add(behind).mul(hits.select(1, limb));
    const color = decksColor.add(floorColor.mul(behind)).div(decksAlpha.add(behind).max(0.00001));
    return vec4(color, opacity.clamp());
  })();

  return { material, limb };
}
