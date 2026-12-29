import { expect, it } from 'vitest'
import { darkAngle, motionAt, SPOTS, TURN, turnsTo, WAYS, wayTable } from './bentLight'

const degrees = (angle: number): number => (angle * 180) / Math.PI

it('knows how big the dark ball looks for a ship that hovers', () => {
  // Synge's formula: sin² = 27/4 (r - 1) / r³. At 1.5 it is exactly half of the sky.
  expect(degrees(darkAngle(6, motionAt(6, 0)))).toBeCloseTo(degrees(Math.asin(Math.sqrt((6.75 * 5) / 216))), 1)
  expect(degrees(darkAngle(1.5001, motionAt(1.5001, 0)))).toBeCloseTo(90, 0)
  expect(degrees(darkAngle(1.05, motionAt(1.05, 0)))).toBeGreaterThan(140)
})

it('does not swallow the whole sky of somebody who falls in', () => {
  // At the edge, half of the angle has a tangent of 1 / 2.598.
  expect(degrees(darkAngle(1, motionAt(1, 1)))).toBeCloseTo(2 * degrees(Math.atan(1 / (Math.sqrt(27) / 2))), 1)
  expect(degrees(darkAngle(0.02, motionAt(0.02, 1)))).toBeGreaterThan(75)
  expect(degrees(darkAngle(0.02, motionAt(0.02, 1)))).toBeLessThan(90)
  // Nothing jumps on the way in.
  const all = Array.from({ length: 200 }, (_, i) => 4 - i * 0.0195).map((r) => degrees(darkAngle(r, motionAt(r, 1))))
  for (let i = 1; i < all.length; i++) expect(Math.abs(all[i] - all[i - 1])).toBeLessThan(2.5)
})

it('turns light the same way in the table and when it is worked out for the camera', () => {
  const close = new Float32Array(WAYS * SPOTS)
  const bend = new Float32Array(WAYS)
  wayTable((at, one, out) => {
    close[at] = one
    if (at < WAYS) bend[at] = out
  })
  const missOf = (i: number): number => {
    const s = ((i + 0.5) / WAYS) * 2 - 1
    const edge = Math.sqrt(27) / 2
    return s < 0 ? edge - edge * s * s : edge + (45 - edge) * s * s
  }
  for (const i of [40, 120, 200, 300, 360, 420, 480]) {
    const spot = 12
    const u = close[spot * WAYS + i]
    const [turn, left] = turnsTo(missOf(i), u)
    // Before its closest point, or the way back would have the same distance.
    if (u > 0.01 && u < 1 && u < close[(spot + 1) * WAYS + i]) expect(turn).toBeCloseTo((spot / (SPOTS - 1)) * TURN, 1)
    if (left) expect(2 * (turn + left)).toBeCloseTo(bend[i] + Math.PI, 1)
  }
  // Far away it bends by 2 / miss.
  expect(bend[WAYS - 1]).toBeCloseTo(2 / 45, 2)
})
