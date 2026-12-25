import type { PlaceId } from '../content/places'
import { el, icon, star } from '../core/dom'
import { go } from '../core/router'
import { mostStarsAt, nextStarAt, starsAt } from './puzzleStars'

/** The stars of a place's puzzle in a row, the ones he has won filled in. */
export function starRow(id: PlaceId): HTMLElement {
  const [won, most] = [starsAt(id), mostStarsAt(id)]
  return el('span', { class: 'star-row', role: 'img', label: `${won} of ${most} stars` }, ...rowOf(won, most))
}

/** One button for every way to play, from easy to hard. He can always go one further than he has won. */
export function starPicker(id: PlaceId): HTMLElement {
  return el('div', { class: 'star-picker' }, ...Array.from({ length: mostStarsAt(id) }, (_, i) => starButton(id, i + 1)))
}

/** Starts the puzzle for this many stars. */
export function starButton(id: PlaceId, stars: number): HTMLButtonElement {
  const [isWon, isOpen] = [stars <= starsAt(id), stars <= nextStarAt(id)]
  const button = el(
    'button',
    { class: isWon ? '' : isOpen ? 'go' : 'locked', label: `Play for ${stars} ${stars === 1 ? 'star' : 'stars'}`, onclick: () => go({ name: 'puzzle', id, stars }) },
    ...rowOf(isWon ? stars : 0, stars),
    !isOpen && icon('lock'),
  )
  button.disabled = !isOpen
  return button
}

const rowOf = (won: number, most: number): HTMLElement[] => Array.from({ length: most }, (_, i) => star(i < won))
