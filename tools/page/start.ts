import '../../src/main'
import './start.css'
import { places, type PlaceId, type Sight } from '../../src/content/places'
import type { StopId } from '../../src/content/stops'
import { el } from '../../src/core/dom'
import { go } from '../../src/core/router'
import { wakeSound } from '../../src/core/sound'
import { WARP_DRIVE } from '../../src/galaxy/unlock'
import { freshProgress, parseProgress, remember, save, store } from '../../src/save/save'
import { MOONS } from '../../src/travel/pieces'

/** Ways to start, so that far-away parts can be tried without playing for hours. Each keeps its own saved game. */
const WAYS: { key: string; name: string; about: string; pieces: number; to?: StopId }[] = [
  { key: '', name: 'Play from the start', about: 'The real game. It remembers where you are.', pieces: 0 },
  { key: '.open', name: 'All worlds open', about: 'Every planet reached, and 11 pieces of the star map.', pieces: 11 },
  { key: '.map', name: 'Star map ready', about: 'The same, with 12 pieces. Tap “Star map”!', pieces: 12 },
  { key: '.alpha', name: 'Alpha Centauri', about: 'Right to the nearest star, with the warp ship.', pieces: MOONS.length, to: 'alphaCentauri' },
]

/** On a phone there is no other way to see what went wrong. */
const problem = el('p', { class: 'problem' })
function report(what: unknown): void {
  problem.textContent = `Something broke: ${what}`
  document.body.append(problem)
}
addEventListener('error', (e) => report(e.message))
addEventListener('unhandledrejection', (e) => report(e.reason))

const ids = Object.keys(places) as PlaceId[]
const prize = (id: PlaceId) => (places[id] as Sight).puzzle!.reward

function ahead(pieces: number) {
  const done = ids.filter((id) => !MOONS.includes(id) || MOONS.indexOf(id) < pieces)
  return { ...freshProgress(), visited: ids, landed: ids.filter((id) => 'land' in places[id]), earned: done.map(prize) }
}

function start({ key, pieces, to }: (typeof WAYS)[number]): void {
  const name = `spaceploration.v1${key}`
  ;(globalThis as { saveKey?: string }).saveKey = name
  let text: string | null = null
  try {
    text = localStorage.getItem(name)
  } catch {
    // It still works, but forgets.
  }
  Object.assign(save, text || !pieces ? parseProgress(text) : ahead(pieces))
  if (to) remember(save.earned, WARP_DRIVE)
  store()
  menu.remove()
  if (!to) return go({ name: 'title' })
  wakeSound()
  go({ name: 'warp', to })
}

const menu = el(
  'div',
  { class: 'ways' },
  el('section', { class: 'panel' }, el('h2', {}, 'Which game?'), ...WAYS.map((way) => el('button', { class: way.pieces ? '' : 'go', onclick: () => start(way) }, el('b', {}, way.name), el('span', {}, way.about)))),
)
document.body.append(menu)
