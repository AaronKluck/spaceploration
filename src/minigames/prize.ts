import { thumbnail } from '../builder/thumbnails'
import { PUZZLE_STAR_LINES, STAR_MAP_LINES } from '../content/lines'
import type { Prize, Sight } from '../content/place'
import { puzzleLines } from '../content/script'
import { TRUTH } from '../content/truth'
import { el } from '../core/dom'
import { later } from '../core/engine'
import { go } from '../core/router'
import { play } from '../core/sound'
import { say, speakingTime, type Line } from '../narration/narrator'
import { remember, save } from '../save/save'
import { ENOUGH, hidesPiece, MOONS, piecesFound, piecesWanted } from '../travel/pieces'
import { mostStarsAt, starsAfter, starsAt, winStarsAt } from './puzzleStars'
import { starButton, starRow } from './starPicker'

/**
 * The end of every puzzle: keeps the prize and the stars he played for, and shows them. The first star also tells the
 * story of the prize, line by line. `ui` is the puzzle's own screen.
 */
export function givePrize(ui: HTMLElement, place: Sight, prize: Prize, wonAgain: string, stars = 1): void {
  const isNew = !save.earned.includes(prize.reward)
  const isMore = winStarsAt(place.id, stars)
  remember(save.earned, prize.reward)
  play('fanfare')
  if (stars > 1) return showStars(ui, place, isMore ? `${stars} stars!` : wonAgain, isMore, stars)
  const lines = prize.steps.map((text) => el('li', {}, text))
  const picture = el('img')
  picture.src = thumbnail(prize.reward)
  picture.alt = ''
  const title = isNew && prize.rewardName ? `You earned: ${prize.rewardName}!` : wonAgain
  ui.append(el('section', { class: 'panel reward', 'data-reward': prize.reward }, el('h2', {}, title), picture, el('ol', {}, ...lines), ...(isNew && hidesPiece(place.id) ? [pieceButton(ui, place)] : nextButtons(place, stars))))
  tell(place, lines, 0)
}

/** He has the prize already, so this is all about the stars. */
function showStars(ui: HTMLElement, place: Sight, title: string, isMore: boolean, stars: number): void {
  const { again, all, more } = PUZZLE_STAR_LINES
  const line = !isMore ? again : hasMore(place) ? more : all
  ui.append(el('section', { class: 'panel reward' }, el('h2', {}, title), starRow(place.id), el('p', {}, line.text), ...nextButtons(place, stars)))
  say(line)
}

const hasMore = ({ id }: Sight): boolean => starsAt(id) < mostStarsAt(id)

function nextButtons(place: Sight, stars: number): HTMLElement[] {
  const next = starsAfter(place.id, stars)
  const leave = el('button', { class: 'big go', onclick: () => go({ name: 'place', id: place.id }) }, 'Keep exploring!')
  if (!next) return [leave]
  return [el('div', { class: 'next' }, starButton(place.id, next), leave)]
}

/** Under what he dug up is something that nobody expected. */
const pieceButton = (ui: HTMLElement, place: Sight): HTMLElement => el('button', { class: 'big go', onclick: () => showPiece(ui, place) }, 'Wait, what’s that?')

function showPiece(ui: HTMLElement, place: Sight): void {
  const line = pieceLine(piecesFound())
  const { icon, label } = TRUTH.madeUp
  ui.querySelector('.reward')!.replaceWith(
    el(
      'section',
      { class: 'panel reward' },
      el('h2', {}, 'A strange piece!'),
      el('img', { class: 'piece-picture', alt: '' }),
      el('p', { class: 'badge', 'data-level': 'madeUp' }, el('span', { class: 'icon' }, icon), label),
      el('p', {}, line.text),
      el('p', {}, el('b', {}, `${piecesFound()} of ${piecesWanted()} pieces`)),
      el('div', { class: 'next' }, el('button', { class: 'big go', onclick: () => go({ name: 'starMap' }) }, 'Star map'), el('button', { class: 'big', onclick: () => go({ name: 'place', id: place.id }) }, 'Keep exploring!')),
    ),
  )
  play('sparkle')
  say(line)
}

function pieceLine(found: number): Line {
  if (found === 1) return STAR_MAP_LINES.first
  if (found === ENOUGH) return STAR_MAP_LINES.enough
  return found === MOONS.length ? STAR_MAP_LINES.last : STAR_MAP_LINES.another
}

/** Each line lights up while it is read out. */
function tell(place: Sight, lines: HTMLElement[], i: number): void {
  if (!lines[0]?.isConnected) return
  if (i >= lines.length) return void (hasMore(place) && say(PUZZLE_STAR_LINES.first))
  const step = puzzleLines(place)!.steps[i]
  lines[i].classList.add('on')
  say(step)
  later(speakingTime(step.text), () => tell(place, lines, i + 1))
}
