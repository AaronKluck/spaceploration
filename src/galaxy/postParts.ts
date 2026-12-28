import { Vector2, type Mesh } from 'three'

/** The colors of whoever built the watching post. */
export const [STONE, DARK, GOLD, TEAL, PINK] = ['#6a5f94', '#3b3560', '#e0a63a', '#3fb7ae', '#d9487a']

/** Lays a ring on the floor. */
export const flat = (ring: Mesh): Mesh => {
  ring.rotation.x = Math.PI / 2
  return ring
}

/** Points for a turned shape, from the middle outward. */
export const line = (...points: [number, number][]): Vector2[] => points.map(([x, y]) => new Vector2(Math.max(x, 0.0001), y))
