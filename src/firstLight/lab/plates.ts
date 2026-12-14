import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three/webgpu';
import { SeededRandom } from '../../game/generation/SeededRandom';

// Clip a tangent plane against the spherical Voronoi bisectors. A ray through
// a point on a shared edge belongs to both neighbours, regardless of tilt.
function outline(center: Vector3, sites: Vector3[]) {
  const east = new Vector3(center.z, 0, -center.x).normalize();
  const north = center.clone().cross(east);
  let corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([x = 0, y = 0]) => center.clone().addScaledVector(east, x).addScaledVector(north, y));
  for (const site of sites) {
    if (site === center) continue;
    const bisector = center.clone().sub(site);
    const output: Vector3[] = [];
    let a = corners.at(-1);
    if (!a) throw new Error('Empty plate');
    for (const b of corners) {
      const da = a.dot(bisector),
        db = b.dot(bisector);
      const aInside = da >= 0;
      if (aInside !== db >= 0) output.push(a.clone().lerp(b, da / (da - db)));
      if (db >= 0) output.push(b);
      a = b;
    }
    corners = output;
  }
  return corners;
}

export function plateGeometry(seed: string, count: number) {
  const rng = new SeededRandom(seed + ':slabs');
  const sites = Array.from({ length: count }, (_, i) => {
    const y = (2 * i + 1) / count - 1;
    const r = Math.sqrt(1 - y * y),
      angle = i * Math.PI * (3 - Math.sqrt(5));
    return new Vector3(r * Math.cos(angle), y, r * Math.sin(angle))
      .add(new Vector3(rng.range(-0.09, 0.09), rng.range(-0.09, 0.09), rng.range(-0.09, 0.09)))
      .normalize();
  });
  const positions: number[] = [],
    lips: number[] = [];
  function triangle(a: Vector3, b: Vector3, c: Vector3, la: number, lb: number, lc: number) {
    for (const p of [a, b, c]) positions.push(p.x, p.y, p.z);
    lips.push(la, lb, lc);
  }
  for (const center of sites) {
    const summit = center.clone().multiplyScalar(1 - 1 / count + rng.range(-0.009, 0.009));
    const normal = center
      .clone()
      .add(
        new Vector3(rng.range(-0.065, 0.065), rng.range(-0.065, 0.065), rng.range(-0.065, 0.065))
      )
      .normalize();
    const corners = outline(center, sites).map((ray) => {
      const point = ray.multiplyScalar(normal.dot(summit) / normal.dot(ray));
      return {
        top: point.clone().lerp(summit, 0.023),
        bevel: point.clone().multiplyScalar(0.994),
        foot: point.clone().setLength(0.9),
      };
    });
    let a = corners.at(-1);
    if (!a) throw new Error('Missing plate corners');
    for (const b of corners) {
      triangle(summit, a.top, b.top, 0, 0, 0);
      triangle(a.top, a.bevel, b.bevel, 0, 1, 1);
      triangle(a.top, b.bevel, b.top, 0, 1, 0);
      triangle(a.bevel, a.foot, b.foot, 1, 0, 0);
      triangle(a.bevel, b.foot, b.bevel, 1, 0, 1);
      a = b;
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('lip', new Float32BufferAttribute(lips, 1));
  geometry.computeVertexNormals();
  return geometry;
}
