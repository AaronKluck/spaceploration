import { expect, it } from 'vitest'
import { stops } from '../content/stops'
import { secondsOf } from '../narration/secondsOf'
import { CUES, JARS, ON_THE_WAY, ONE_STAR, PARTS, type Cues } from './homeCues'

it('flies past every other star, the farthest first', () => {
  expect([...JARS].sort()).toEqual(Object.keys(stops).sort())
  const far = JARS.map((id) => stops[id].lightYears)
  expect(far).toEqual([...far].sort((a, b) => b - a))
})

it('says goodbye to every star while it is there', () => {
  expect(CUES.past.lines.map(([at]) => Math.floor(at / ONE_STAR))).toEqual(ON_THE_WAY.map((_, i) => i))
})

it('lets every line end before the next one starts, and before the next part', () => {
  for (const part of PARTS) {
    const { lines, long }: Cues = CUES[part]
    lines.forEach(([at, line], i) => expect(at + secondsOf(line), line.id).toBeLessThan(lines[i + 1]?.[0] ?? long))
  }
})

it('only waits for him where he can do something', () => {
  expect(PARTS.filter((part) => CUES[part].long === Infinity)).toEqual(['night', 'end'])
})
