import '@fontsource/andika/400.css'
import '@fontsource/andika/700.css'
import '../../src/style.css'
import '../../src/galaxy/galaxy.css'
import './demo.css'
import type { StopId } from '../../src/content/stops'
import { el } from '../../src/core/dom'
import { run, show, step } from '../../src/core/engine'
import { wakeSound } from '../../src/core/sound'
import { lighthouseScreen } from '../../src/minigames/lighthouse'
import type { DeckRules } from '../../src/minigames/lighthouseDeal'

/** The lighthouse puzzle as a small page of its own, to find out if it is fun. */
const LEVELS: DeckRules[][] = [
  [
    { rings: 3, beams: 1, rocks: 7, holes: 3, steps: [5, 7], gentle: true },
    { rings: 3, beams: 1, rocks: 7, holes: 6, steps: [8, 11], gentle: true },
    { rings: 4, beams: 1, rocks: 9, holes: 9, steps: [10, 15], gentle: true },
  ],
  [
    { rings: 3, beams: 2, rocks: 6, holes: 5, steps: [7, 12], luck: 0.3 },
    { rings: 4, beams: 2, rocks: 9, holes: 8, steps: [10, 18], luck: 0.1 },
    { rings: 4, beams: 2, rocks: 10, holes: 11, steps: [14, 26], luck: 0.02 },
  ],
]

const problem = (what: unknown) => document.body.append(el('p', { class: 'problem' }, `Something broke: ${what}`))
addEventListener('error', (e) => problem(e.message))
addEventListener('unhandledrejection', (e) => problem(e.reason))
addEventListener('pointerdown', wakeSound)

const play = (stars: number): void =>
  show(() => {
    const screen = lighthouseScreen({ id: 'lighthouse-demo' as StopId }, LEVELS, stars, (ui) => ui.append(menu('You made it!')))
    return screen
  })

const menu = (title: string): HTMLElement =>
  el(
    'section',
    { class: 'panel reward' },
    el('h2', {}, title),
    el('p', {}, 'Three decks each. The orange robot is only a stand-in.'),
    el('div', { class: 'next' }, el('button', { class: 'big go', onclick: () => play(1) }, 'Easy: one star'), el('button', { class: 'big', onclick: () => play(2) }, 'Harder: two beams')),
  )

document.querySelector('#ui')!.append(menu('The lighthouse'))
document.querySelector('#veil')!.classList.remove('on')
run()
// For testing: run the clock by hand.
if (import.meta.env.DEV) Object.assign(window, { game: { step } })
