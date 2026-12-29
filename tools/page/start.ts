import '../../src/main'
import './start.css'
import { WARP_DRIVE } from '../../src/content/place'
import { places, type PlaceId, type Sight } from '../../src/content/places'
import { stops, type Stop, type StopId } from '../../src/content/stops'
import { el } from '../../src/core/dom'
import { go } from '../../src/core/router'
import { wakeSound } from '../../src/core/sound'
import { freshProgress, parseProgress, remember, save, store } from '../../src/save/save'
import { CROSSING_FOUND, MOONS } from '../../src/travel/pieces'
import { STAR_MAP_SEEN } from '../../src/travel/starMap'

interface Way {
  /** Ends the name of its saved game. */
  key: string
  name: string
  about: string
  /** How many pieces of the star map he has. */
  pieces: number
  /** What he knows already. */
  told?: string[]
  /** Starts at the ruins, instead of on the title screen. */
  isThere?: boolean
  /** Starts with a warp to this star. */
  to?: StopId
  /** He has won the jar there already. */
  hasJar?: boolean
  /** He has been to every star, and flies home from the last one. */
  fliesHome?: boolean
}

/** He has found where the lines cross, so his dish hears the ruins. */
const HEARD = [STAR_MAP_SEEN, CROSSING_FOUND]

/** Some ways to start, so that far-away parts can be tried without playing for hours. Each keeps its own saved game. */
const WAYS: Way[] = [
  { key: '', name: 'Play from the start', about: 'The real game. It remembers where you are.', pieces: 0 },
  { key: '.open', name: 'All worlds open', about: 'Every planet reached, and 11 pieces of the star map.', pieces: 11 },
  { key: '.map', name: 'Star map ready', about: 'The same, with 12 pieces. Tap “Star map”!', pieces: 12 },
  { key: '.ruins', name: 'Fly to the ruins', about: 'Something beeps past Pluto. Tap “???” on the map.', pieces: 12, told: HEARD },
  { key: '.door', name: 'Inside the ruins', about: 'Already there, with all 15 pieces for the secret door.', pieces: 15, told: HEARD, isThere: true },
  { key: '.alpha', name: 'Alpha Centauri', about: 'Right to the nearest star, with the warp ship.', pieces: MOONS.length, told: HEARD, isThere: true, to: 'alphaCentauri' },
  { key: '.trappist', name: 'TRAPPIST-1', about: 'New! Right to the seven planets, with the first jar of starlight.', pieces: MOONS.length, told: HEARD, isThere: true, to: 'trappist1' },
  { key: '.cancri', name: '55 Cancri', about: 'Right to the lava planet, with the first jar of starlight.', pieces: MOONS.length, told: HEARD, isThere: true, to: 'cancri' },
  { key: '.kepler16', name: 'Kepler-16', about: 'The planet with two suns, and its puzzle.', pieces: MOONS.length, told: HEARD, isThere: true, to: 'kepler16' },
  { key: '.betelgeuse', name: 'Betelgeuse', about: 'New! The giant star, and its puzzle.', pieces: MOONS.length, told: HEARD, isThere: true, to: 'betelgeuse' },
  { key: '.crab', name: 'The Crab pulsar', about: 'New! The spinning star in its glowing cloud, and the lighthouse puzzle.', pieces: MOONS.length, told: HEARD, isThere: true, to: 'crab' },
  { key: '.sagittarius', name: 'Sagittarius A*', about: 'New! The giant black hole, and its puzzle.', pieces: MOONS.length, told: HEARD, isThere: true, to: 'sagittariusA' },
  { key: '.duck', name: 'The duck and the black hole', about: 'New! The same place, with the jar won. Tap “Drop the duck!”', pieces: MOONS.length, told: HEARD, isThere: true, to: 'sagittariusA', hasJar: true },
  { key: '.home', name: 'The flight home', about: 'New! Past all his stars, and back to the planets.', pieces: MOONS.length, told: HEARD, isThere: true, fliesHome: true },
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

/** The ruins stay a secret, unless he starts there. The puzzle there is always still to do. */
function ahead({ pieces, told = [], isThere }: Way) {
  const been = ids.filter((id) => isThere || !(places[id] as Sight).secret)
  const done = ids.filter((id) => !(places[id] as Sight).secret && (!MOONS.includes(id) || MOONS.indexOf(id) < pieces))
  return { ...freshProgress(), visited: been, earned: done.map(prize), told }
}

function start(way: Way): void {
  const { key, pieces, isThere, to, hasJar, fliesHome } = way
  const name = `spaceploration.v1${key}`
  ;(globalThis as { saveKey?: string }).saveKey = name
  let text: string | null = null
  try {
    text = localStorage.getItem(name)
  } catch {
    // It still works, but forgets.
  }
  Object.assign(save, text || !pieces ? parseProgress(text) : ahead(way))
  if (to) for (const prize of [WARP_DRIVE, ...((stops[to] as Stop).requires ?? [])]) remember(save.earned, prize)
  if (to && hasJar) remember(save.earned, stops[to].imagined.puzzle.reward)
  if (fliesHome) {
    for (const [id, { imagined }] of Object.entries(stops)) {
      remember(save.stops, id as StopId)
      remember(save.earned, imagined.puzzle.reward)
    }
    remember(save.earned, WARP_DRIVE)
  }
  store()
  menu.remove()
  if (fliesHome) {
    wakeSound()
    return go({ name: 'flightHome' })
  }
  if (!to) return go(isThere ? { name: 'place', id: 'ruins' } : { name: 'title' })
  wakeSound()
  go({ name: 'warp', to })
}

const menu = el(
  'div',
  { class: 'ways' },
  el('section', { class: 'panel' }, el('h2', {}, 'Which game?'), ...WAYS.map((way) => el('button', { class: way.pieces ? '' : 'go', onclick: () => start(way) }, el('b', {}, way.name), el('span', {}, way.about)))),
)
document.body.append(menu)
