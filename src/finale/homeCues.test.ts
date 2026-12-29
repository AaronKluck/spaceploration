import { expect, it } from 'vitest'
import { stops } from '../content/stops'
import { CUES, JARS, ON_THE_WAY, ONE_STAR, PARTS, timesOf } from './homeCues'

it('flies past every other star, the farthest first', () => {
  expect([...JARS].sort()).toEqual(Object.keys(stops).sort())
  const far = JARS.map((id) => stops[id].lightYears)
  expect(far).toEqual([...far].sort((a, b) => b - a))
})

it('says goodbye to every star while it is there', () => {
  timesOf('past').starts.forEach((at, i) => expect(Math.floor(at / ONE_STAR)).toBe(i))
  expect(timesOf('past').long).toBe(ON_THE_WAY.length * ONE_STAR)
})

it('only waits for him where he can do something', () => {
  expect(PARTS.filter((part) => CUES[part].long === Infinity)).toEqual(['night', 'end'])
})
