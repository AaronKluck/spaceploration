import { thumbnail } from '../builder/thumbnails'
import { DUCK_LINES } from '../content/duckLines'
import { PUZZLE_STAR_LINES, STAR_MAP_LINES } from '../content/lines'
import type { Prize } from '../content/place'
import { places, type PlaceId } from '../content/places'
import { imaginedLines } from '../content/galaxyLines'
import { puzzleLines } from '../content/script'
import { jarPicture } from '../content/starlight'
import { stops, type Stop, type StopId } from '../content/stops'
import { el } from '../core/dom'
import { later } from '../core/engine'
import { go } from '../core/router'
import { play } from '../core/sound'
import { say, speakingTime, type Line } from '../narration/narrator'
import { remember, save } from '../save/save'
import { ENOUGH, hidesPiece, MOONS, piecesFound, piecesWanted } from '../travel/pieces'
import { isStop, mostStarsAt, starsAfter, starsAt, winStarsAt, type PuzzleId } from './puzzleStars'
import { starButton, starRow } from './starPicker'

/** What he has seen, once he has watched the finale. */
export const FINALE_SEEN = 'finale'

/** Where the puzzle is: a place near our Sun, or a stop at another star. */
type Where = { id: PuzzleId }

/**
 * The end of every puzzle: keeps the prize and the stars he played for, and shows them. The first star also tells the
 * story of the prize, line by line. `ui` is the puzzle's own screen.
 */
export function givePrize(ui: HTMLElement, place: Where, prize: Prize, wonAgain: string, stars = 1): void {
  const isNew = !save.earned.includes(prize.reward)
  const isMore = winStarsAt(place.id, stars)
  remember(save.earned, prize.reward)
  play('fanfare')
  if (stars > 1) return showStars(ui, place, isMore ? `${stars} stars!` : wonAgain, isMore, stars)
  const lines = told(place).map(({ text, by }) => el('li', by ? { class: by } : {}, text))
  const picture = el('img')
  picture.src = isStop(place.id) ? jarPicture(place.id) : thumbnail(prize.reward)
  picture.alt = ''
  const title = isNew && prize.rewardName ? `You earned: ${prize.rewardName}!` : wonAgain
  ui.append(el('section', { class: 'panel reward', 'data-reward': prize.reward }, el('h2', {}, title), picture, el('ol', {}, ...lines), ...(isNew && !isStop(place.id) && hidesPiece(place.id) ? [pieceButton(ui, place.id)] : nextButtons(place, stars))))
  readOut(told(place), lines, () => {
    if (surpriseAt(place)) say(DUCK_LINES.invite)
    else if (hasMore(place)) say(PUZZLE_STAR_LINES.first)
  })
}

/** The story of the prize. */
const told = ({ id }: Where): Line[] => (isStop(id) ? imaginedLines(stops[id]).steps : puzzleLines(places[id])!.steps)

/** He has the prize already, so this is all about the stars. */
function showStars(ui: HTMLElement, place: Where, title: string, isMore: boolean, stars: number): void {
  const { again, all, more } = PUZZLE_STAR_LINES
  const line = !isMore ? again : hasMore(place) ? more : all
  ui.append(el('section', { class: 'panel reward' }, el('h2', {}, title), starRow(place.id), el('p', {}, line.text), ...nextButtons(place, stars)))
  say(line)
}

/** What waits for him after this prize, until he has watched it. */
const surpriseAt = ({ id }: Where): string | undefined => (isStop(id) && !save.told.includes(FINALE_SEEN) ? (stops[id] as Stop).finale?.surprise : undefined)

const hasMore = ({ id }: Where): boolean => starsAt(id) < mostStarsAt(id)

function nextButtons(place: Where, stars: number): HTMLElement[] {
  const surprise = surpriseAt(place)
  if (surprise) return [el('button', { class: 'big go', onclick: () => go({ name: 'finale', id: place.id as StopId }) }, surprise)]
  const next = starsAfter(place.id, stars)
  const leave = el('button', { class: 'big go', onclick: () => go(isStop(place.id) ? { name: 'imagined', id: place.id } : { name: 'place', id: place.id }) }, 'Keep exploring!')
  if (!next) return [leave]
  return [el('div', { class: 'next' }, starButton(place.id, next), leave)]
}

/** Under what he dug up is something that nobody expected. */
const pieceButton = (ui: HTMLElement, id: PlaceId): HTMLElement => el('button', { class: 'big go', onclick: () => showPiece(ui, id) }, 'Wait, what’s that?')

function showPiece(ui: HTMLElement, id: PlaceId): void {
  const line = pieceLine(piecesFound())
  ui.querySelector('.reward')!.replaceWith(
    el(
      'section',
      { class: 'panel reward' },
      el('h2', {}, 'A strange piece!'),
      el('img', { class: 'piece-picture', alt: '' }),
      el('p', {}, line.text),
      el('p', {}, el('b', {}, `${piecesFound()} of ${piecesWanted()} pieces`)),
      el('div', { class: 'next' }, el('button', { class: 'big go', onclick: () => go({ name: 'starMap' }) }, 'Star map'), el('button', { class: 'big', onclick: () => go({ name: 'place', id }) }, 'Keep exploring!')),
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
export function readOut(steps: Line[], lines: HTMLElement[], done?: () => void, i = 0): void {
  if (!lines[0]?.isConnected) return
  if (i >= lines.length) return done?.()
  lines[i].classList.add('on')
  say(steps[i])
  later(speakingTime(steps[i].text), () => readOut(steps, lines, done, i + 1))
}
