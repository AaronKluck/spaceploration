import { expect, it } from 'vitest'
import { insideAt, LAST_SECONDS, ownFall, seenClock, seenStep } from './falling'

it('never gets to the edge, seen from the ship, and its clock almost stops', () => {
  let r = 6.5
  const clocks = Array.from({ length: 6000 }, () => seenClock((r = seenStep(r, 0.02))))
  for (let i = 1; i < clocks.length; i++) expect(clocks[i]).toBeLessThanOrEqual(clocks[i - 1])
  expect(r).toBeGreaterThan(1)
  expect(r).toBeLessThan(1.01)
  expect(clocks.at(-1)).toBeLessThan(0.01)
})

it('falls right through the edge by its own clock, faster and faster', () => {
  expect(ownFall(7, 0)).toBeCloseTo(7)
  expect(ownFall(7, 1)).toBeCloseTo(1)
  expect(ownFall(7, 0.9) - ownFall(7, 1)).toBeGreaterThan(ownFall(7, 0) - ownFall(7, 0.1))
  expect(insideAt(LAST_SECONDS)).toBe(1)
  expect(insideAt(0)).toBe(0)
})
