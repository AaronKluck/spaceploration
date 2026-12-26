import { expect, it } from 'vitest'
import { stops } from '../content/stops'
import { jumpLength, rounded } from './distance'

/** All seven planned stops, from docs/GALAXY.md. Directions were worked out from where they are in the sky. */
const PLAN = [
  { lightYears: 4.37, direction: { around: 315.7, up: -0.7 } },
  { lightYears: 40.5, direction: { around: 69.7, up: -56.6 } },
  { lightYears: 41, direction: { around: 196.8, up: 37.7 } },
  { lightYears: 245, direction: { around: 82.8, up: 17.4 } },
  { lightYears: 700, direction: { around: 199.8, up: -9 } },
  { lightYears: 6500, direction: { around: 184.6, up: -5.8 } },
  { lightYears: 27000, direction: { around: 359.9, up: 0 } },
]

it('knows how long every jump is, not only how far each star is from home', () => {
  expect(PLAN.map((stop, i) => rounded(jumpLength(PLAN[i - 1], stop)))).toEqual(['4.4', '42', '77', '250', '840', '5,800', '33,000'])
})

it('starts from home the first time', () => {
  expect(jumpLength(undefined, stops.alphaCentauri)).toBe(stops.alphaCentauri.lightYears)
})

it('is no jump at all to a star he is at', () => {
  expect(jumpLength(PLAN[3], PLAN[3])).toBe(0)
})
