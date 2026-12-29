import { expect, it } from 'vitest'
import { secondsOf } from '../narration/secondsOf'
import { CUES, PARTS } from './duckCues'

/** From the drop to the end, everything runs by itself. */
function timeline(): { id: string; from: number; to: number }[] {
  let start = 0
  return PARTS.slice(1).flatMap((part) => {
    const { lines, long } = CUES[part]
    const said = lines.map(([at, line]) => ({ id: line.id, from: start + at, to: start + at + secondsOf(line) }))
    start += long
    return said
  })
}

it('lets every line end before the next one starts', () => {
  const said = timeline()
  expect(said.length).toBeGreaterThan(15)
  expect(said.slice(1).filter(({ from }, i) => from < said[i].to).map(({ id }) => id)).toEqual([])
})

it('counts down right to the edge', () => {
  const [at, line] = CUES.ride.lines[2]
  const early = CUES.ride.long - at - secondsOf(line)
  expect(early).toBeGreaterThanOrEqual(0)
  expect(early).toBeLessThan(0.5)
})
