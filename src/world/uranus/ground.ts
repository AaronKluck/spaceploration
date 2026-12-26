import { MathUtils, Vector3 } from 'three'
import { fbm, latLon, toLat, toLon } from '../features'
import type { Surface } from '../worlds'

/** Up close, he first sees the half that we know. */
export const FROM_BELOW = -0.45

/** Shapes that several of Uranus's moons share: long canyons, and the half that nobody has seen. */

/** A long crack or cliff from one spot to another. */
export interface Canyon {
  from: Vector3
  /** Along the canyon, and across it. */
  along: Vector3
  across: Vector3
  /** In degrees. */
  length: number
  /** Degrees from the middle to the edge. */
  size: number
}

export function canyon(lat: number, lon: number, endLat: number, endLon: number, size: number): Canyon {
  const [from, to] = [latLon(lat, lon), latLon(endLat, endLon)]
  const across = new Vector3().crossVectors(from, to).normalize()
  return { from, across, along: new Vector3().crossVectors(across, from), length: MathUtils.radToDeg(from.angleTo(to)), size }
}

/** How far across a canyon this is: 0 in the middle, and 1 or -1 at the edges. It is 9 past either end. */
export function acrossCanyon(d: Vector3, { from, along, across, length, size }: Canyon, wobble: number): number {
  const t = MathUtils.radToDeg(Math.atan2(d.dot(along), d.dot(from))) / length
  if (t < 0 || t > 1) return 9
  const off = MathUtils.radToDeg(Math.asin(MathUtils.clamp(d.dot(across), -1, 1))) + Math.sin(t * 11 + size) * 0.9 + wobble * 4
  // Thinner toward both ends.
  return off / (size * Math.min(1, 0.25 + 4 * t * (1 - t)))
}

/** How far across the nearest of these canyons this is, from 0 in the middle to 1 at the edge. */
export const inCanyons = (d: Vector3, canyons: Canyon[], wobble: number): number =>
  Math.min(9, ...canyons.map((c) => Math.abs(acrossCanyon(d, c, wobble))))

/**
 * Only one robot ever flew by, and the north halves were dark then. So nobody knows what is there, and we do not make it up.
 * https://en.wikipedia.org/wiki/Miranda_(moon)
 */
export function unseen(d: Vector3): Surface | undefined {
  const edge = toLat(d) + fbm(d, 3, 3, 71.3) * 14
  if (edge < 19) return undefined
  if (edge < 21.5) return { color: '#7fa6d6', height: 0 }
  // The empty squares of a map that nobody has filled in yet.
  const lat = toLat(d)
  const far = (n: number, step: number) => Math.abs(n - Math.round(n / step) * step)
  const line = far(lat, 15) < 0.45 || (lat < 75.4 && far(toLon(d), 30) * Math.cos(MathUtils.degToRad(lat)) < 0.45)
  return { color: line ? '#6f9ad0' : '#2c3a58', height: 0 }
}
