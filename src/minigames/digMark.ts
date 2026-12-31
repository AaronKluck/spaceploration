import { places, type Sight } from '../content/places'
import { stops, type Stop } from '../content/stops'
import { el, icon } from '../core/dom'
import { save } from '../save/save'
import { isStop, type PuzzleId } from './puzzleStars'

/** True where he can dig just for fun, next to the puzzle. */
export const hasSideDig = (id: PuzzleId): boolean => !!(isStop(id) ? (stops[id] as Stop).imagined.dig : (places[id] as Sight).dig)

/** A shovel for the maps: only an outline until he has won the dig there. */
export function digMark(id: PuzzleId): HTMLElement | undefined {
  if (!hasSideDig(id)) return undefined
  const isWon = save.dug.includes(id)
  return el('span', { class: isWon ? 'dig-mark won' : 'dig-mark', role: 'img', label: isWon ? 'You won the dig' : 'You can dig here' }, icon('shovel'))
}
