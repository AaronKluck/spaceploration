import { expect, it } from 'vitest'
import { PUZZLE_TOUR_LINES } from '../content/lines'
import { secondsOf } from '../narration/secondsOf'
import { TOUR } from './tourTimes'

it('lets every line end, with a little rest after it', () => {
  for (const [step, seconds] of TOUR) {
    const rest = seconds - secondsOf(PUZZLE_TOUR_LINES[step])
    expect(rest, step).toBeGreaterThan(0.4)
    expect(rest, step).toBeLessThan(1.5)
  }
})
