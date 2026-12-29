import { PUZZLE_TOUR_LINES as LINES } from '../content/lines'
import { later } from '../core/engine'
import { say } from '../narration/narrator'
import './puzzleTour.css'
import { TOUR } from './tourTimes'

/**
 * Shows him on the map that every puzzle can be played again, for more stars, and where the way back to the other
 * stars is. What it talks about lights up: the name of the line is in `data-tour`. It stops once he taps something.
 */
export function puzzleTour(ui: HTMLElement, hasTapped: () => boolean): void {
  const canWinMore = !!ui.querySelector('.pin .star.empty')
  // First the map comes to rest, so that all the names are there.
  let wait = 2000
  for (const [step, seconds] of TOUR) {
    if (!canWinMore && (step === 'two' || step === 'three')) continue
    later(wait, () => {
      if (hasTapped()) return
      ui.dataset.tour = step
      say(LINES[step])
    })
    wait += seconds * 1000
  }
  // The way to the other stars stays lit until he taps.
  addEventListener('pointerdown', () => delete ui.dataset.tour, { once: true })
}
