import { membersOf, type PlaceId } from '../content/places'
import { el, icon } from '../core/dom'
import { digMark } from '../minigames/digMark'
import { mostStarsAt } from '../minigames/puzzleStars'
import { starRow } from '../minigames/starPicker'
import { save } from '../save/save'
import type { BodyId } from './bodies'
import { finished, isPlace } from './goals'
import { hasPiece, hidesPiece, piecesFound } from './pieces'

/** What goes under a world's name on the map: his stars, the piece from a moon, or a check mark once he is done there. A shovel shows if he can dig there for fun. */
export function progressOn(id: BodyId): HTMLElement | undefined {
  if (id === 'belt') return membersOf('belt').every(finished) ? done() : undefined
  if (!isPlace(id) || !save.visited.includes(id)) return undefined
  const marks = [puzzleMark(id), digMark(id)].filter((mark) => !!mark)
  return marks.length ? el('span', { class: 'marks' }, ...marks) : undefined
}

function puzzleMark(id: PlaceId): HTMLElement | undefined {
  if (hidesPiece(id)) return pieceMark(id)
  if (mostStarsAt(id) > 1) return starRow(id)
  return finished(id) ? done() : undefined
}

const done = (): HTMLElement => el('span', { class: 'done-mark', role: 'img', label: 'All done' }, icon('check'))

/** Before the first piece turns up, nobody knows that anything is hiding there. */
function pieceMark(id: PlaceId): HTMLElement | undefined {
  if (hasPiece(id)) return el('span', { class: 'piece-mark found', role: 'img', label: 'You found its piece' }, icon('piece'), icon('check'))
  return piecesFound() ? el('span', { class: 'piece-mark', role: 'img', label: 'A piece is still hiding here' }, icon('piece')) : undefined
}
