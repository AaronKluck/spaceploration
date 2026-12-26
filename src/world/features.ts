import { MathUtils, Vector3 } from 'three'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'

/** Shapes for describing what is where on a world: spots, ovals, stripes, craters and noise. */

const perlin = new ImprovedNoise()

export function fbm(p: Vector3, scale: number, octaves: number, offset = 0): number {
  let sum = 0
  let amp = 0.5
  let f = scale
  for (let i = 0; i < octaves; i++) {
    sum += amp * perlin.noise(p.x * f + offset, p.y * f + offset, p.z * f + offset)
    amp *= 0.5
    f *= 2
  }
  return sum
}

/** Unit direction for a latitude and longitude in degrees. Matches SphereGeometry's texture layout. */
export function latLon(lat: number, lon: number, out = new Vector3()): Vector3 {
  const a = MathUtils.degToRad(lat)
  const b = MathUtils.degToRad(lon)
  return out.set(Math.cos(a) * Math.cos(b), Math.sin(a), -Math.cos(a) * Math.sin(b))
}

export const toLat = (d: Vector3) => MathUtils.radToDeg(Math.asin(MathUtils.clamp(d.y, -1, 1)))
export const toLon = (d: Vector3) => MathUtils.radToDeg(Math.atan2(-d.z, d.x))

/** A round feature, with its size in degrees. */
export interface Spot {
  at: Vector3
  size: number
}
export const spot = (lat: number, lon: number, size: number): Spot => ({ at: latLon(lat, lon), size })

/** A round storm, or an oval one that is `wide` times as wide as it is tall. */
export interface Storm extends Spot {
  wide: number
}

/** 0 in the middle of the spot, 1 at its edge. */
export const within = (d: Vector3, s: Spot): number =>
  MathUtils.radToDeg(Math.acos(MathUtils.clamp(d.dot(s.at), -1, 1))) / s.size

/** True on stripes that run from the middle of a spot outward. A higher `gap` makes them thinner. */
export function stripes(d: Vector3, s: Spot, count: number, gap = 0.1): boolean {
  const [east, north] = offset(d, s)
  return Math.sin(Math.atan2(north, east) * count) > gap
}

export function scatterCraters(count: number, smallest: number, biggest: number, seed: number): Spot[] {
  const golden = Math.PI * (3 - Math.sqrt(5))
  return Array.from({ length: count }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / count
    const r = Math.sqrt(1 - y * y)
    const a = golden * i + Math.sin(i * 91.7 + seed) * 0.4
    const chance = Math.abs(Math.sin(i * 12.9898 + seed) * 43758.5453) % 1
    return { at: new Vector3(Math.cos(a) * r, y, Math.sin(a) * r), size: smallest + chance ** 3 * (biggest - smallest) }
  })
}

export function craterAt(d: Vector3, craters: Spot[]): number {
  let nearest = 9
  for (const c of craters) {
    // Cheap test first: most craters are nowhere near.
    if (d.dot(c.at) < 0.97) continue
    nearest = Math.min(nearest, within(d, c))
  }
  return nearest
}

/** A long, narrow valley between two directions. `wide` is half its width, in degrees. */
export interface Trench {
  axis: Vector3
  middle: Vector3
  reach: number
  wide: number
}
export function trench(from: Vector3, to: Vector3, wide: number): Trench {
  const middle = from.clone().add(to).normalize()
  return { axis: new Vector3().crossVectors(from, to).normalize(), middle, reach: middle.dot(from), wide }
}

/** 0 in the middle of the nearest valley, 1 at its edge. */
export function trenchAt(d: Vector3, trenches: Trench[], wobble: number): number {
  const near = trenches.filter(({ middle, reach }) => d.dot(middle) >= reach)
  return Math.min(9, ...near.map(({ axis, wide }) => Math.abs(MathUtils.radToDeg(Math.asin(d.dot(axis))) + wobble * 7) / wide))
}

export const bump = (x: number): number => Math.exp(-x * x)

/** Like `within`, for an oval. */
export function inStorm(d: Vector3, s: Storm): number {
  if (d.dot(s.at) < 0.9) return 9
  const [east, north] = offset(d, s)
  return Math.hypot(east / s.wide, north) / s.size
}

/** East and north of a spot, in degrees. */
export function offset(d: Vector3, s: Spot): [number, number] {
  const east = new Vector3(0, 1, 0).cross(s.at).normalize()
  const north = new Vector3().crossVectors(s.at, east)
  return [MathUtils.radToDeg(d.dot(east)), MathUtils.radToDeg(d.dot(north))]
}
