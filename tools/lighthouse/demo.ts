import '@fontsource/andika/400.css'
import '@fontsource/andika/700.css'
import '../../src/style.css'
import '../../src/galaxy/galaxy.css'
import './demo.css'
import { stops, type LighthouseRules } from '../../src/content/stops'
import { el } from '../../src/core/dom'
import { run, show, step } from '../../src/core/engine'
import { wakeSound } from '../../src/core/sound'
import { flumbrella } from '../../src/galaxy/flumbrella'
import { glintback } from '../../src/galaxy/glintback'
import { rollipod } from '../../src/galaxy/rollipod'
import { stiltberry } from '../../src/galaxy/stiltberry'
import { lighthouseScreen } from '../../src/minigames/lighthouse'
import type { DeckRules } from '../../src/content/stops'
import { lineup } from './lineup'

/** The lighthouse puzzle as a small page of its own, to find out if it is fun, and to choose who crosses the deck. */
const LEVELS: DeckRules[][] = [
  [
    { rings: 3, beams: 1, walls: 7, gaps: 3, steps: [5, 7], gentle: true },
    { rings: 3, beams: 1, walls: 7, gaps: 6, steps: [8, 11], gentle: true },
    { rings: 4, beams: 1, walls: 9, gaps: 9, steps: [10, 15], gentle: true },
  ],
  [
    { rings: 3, beams: 2, walls: 6, gaps: 4, steps: [6, 9], luck: 0.4 },
    { rings: 4, beams: 2, walls: 9, gaps: 8, steps: [10, 16], luck: 0.1 },
    { rings: 4, beams: 2, walls: 10, gaps: 12, steps: [16, 28], luck: 0.01 },
  ],
  [
    { rings: 3, beams: 1, walls: 5, gaps: 6, carts: 1, steps: [7, 13], luck: 0.4 },
    { rings: 3, beams: 2, walls: 4, gaps: 6, carts: 2, steps: [9, 18], luck: 0.1 },
    { rings: 4, beams: 2, walls: 7, gaps: 10, carts: 2, steps: [12, 22], luck: 0.05 },
  ],
]

/** The order on the page. */
const IDEAS = [
  { name: 'Glintback', make: glintback },
  { name: 'Flumbrella', make: flumbrella },
  { name: 'Rollipod', make: rollipod },
  { name: 'Stiltberry', make: stiltberry },
]
let chosen = 0

const problem = (what: unknown) => document.body.append(el('p', { class: 'problem' }, `Something broke: ${what}`))
addEventListener('error', (e) => problem(e.message))
addEventListener('unhandledrejection', (e) => problem(e.reason))
addEventListener('pointerdown', wakeSound)

const play = (stars: number): void => show(() => lighthouseScreen(stops.crab, { ...(stops.crab.imagined.puzzle as LighthouseRules), levels: LEVELS }, stars, IDEAS[chosen].make(), (ui) => ui.append(menu('You made it!'))))

const animals = (): void =>
  show(() =>
    lineup(IDEAS, (i) => {
      chosen = i
      document.querySelector('#ui')!.append(menu(IDEAS[i].name))
    }),
  )

const menu = (title: string): HTMLElement =>
  el(
    'section',
    { class: 'panel reward' },
    el('h2', {}, title),
    el('p', {}, 'Three decks each.'),
    el(
      'div',
      { class: 'choices' },
      el('button', { class: 'go', onclick: () => play(1) }, 'One star'),
      el('button', { onclick: () => play(2) }, 'Two stars: two beams'),
      el('button', { onclick: () => play(3) }, 'Three stars: walls you push'),
      el('button', { onclick: animals }, 'See the four animals'),
    ),
  )

document.querySelector('#ui')!.append(menu('The lighthouse'))
document.querySelector('#veil')!.classList.remove('on')
run()
// For testing: run the clock by hand.
if (import.meta.env.DEV) Object.assign(window, { game: { step, animals, play, pick: (i: number) => (chosen = i) } })
