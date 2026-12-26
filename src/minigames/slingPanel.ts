import type { Sight } from '../content/places'
import { el, icon } from '../core/dom'
import { go } from '../core/router'
import type { Shot } from './slingGravity'
import type { Memory } from './slingRules'

/** At this many probes or fewer, they turn red. */
const LOW = 1
/** With more than this, they get smaller, or they would not fit on a phone. */
const MANY = { probes: 10, rings: 5 }
/** Even the softest throw fills a bit of the pull meter. */
const SOFTEST = 0.08

/** How far up the meter this shot is. */
const levelOf = ({ power }: Shot): string => `${(SOFTEST + (1 - SOFTEST) * power) * 100}%`

/** The buttons and counters around the slingshot game. */
export class SlingPanel {
  readonly ui: HTMLElement
  private readonly rings = el('div', { class: 'panel rings', role: 'img' })
  private readonly probes = el('div', { class: 'panel probes', role: 'img' })
  private readonly tools = el('div', { class: 'sling-tools' }, this.rings, this.probes)
  /** How hard he pulls now, and where he had pulled to the last time. */
  private readonly pull = el('i', { class: 'now' })
  private readonly lastPull = el('i', { class: 'last' })
  private readonly meter = el('div', { class: 'panel pull-meter', role: 'img', label: 'How hard you pull' }, el('div', {}, this.pull, this.lastPull))

  constructor(place: Sight) {
    const back = el('button', { class: 'round top-left', label: `Back to ${place.name}`, onclick: () => go({ name: 'place', id: place.id }) }, icon('back'))
    this.ui = el('div', { class: 'screen sling' }, back, this.meter, this.tools)
    this.rememberPull()
  }

  showRings(done: number, total: number): void {
    this.rings.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < done ? 'got' : i === done ? 'now' : '' })))
    this.rings.classList.toggle('many', total > MANY.rings)
    this.rings.setAttribute('aria-label', `${done} of ${total} rings`)
  }

  showProbes(left: number): void {
    this.probes.replaceChildren(...Array.from({ length: left }, () => el('i')))
    this.probes.classList.toggle('low', left <= LOW)
    this.probes.classList.toggle('many', left > MANY.probes)
    this.probes.setAttribute('aria-label', `Probes left: ${left}`)
  }

  /** Without a shot, the meter is empty. */
  showPull(shot?: Shot): void {
    this.pull.style.height = shot ? levelOf(shot) : '0'
  }

  /** Marks his last pull in the color of its path: orange for a miss, green for a hit. */
  rememberPull(last?: Memory): void {
    this.lastPull.hidden = !last
    if (!last) return
    this.lastPull.style.bottom = levelOf(last.shot)
    this.lastPull.classList.toggle('hit', last.flight.end === 'gate')
  }

  offerRetry(retry: () => void): void {
    this.showTools(false)
    const button = el('button', { class: 'big go again' }, 'Try again!')
    button.addEventListener('click', () => {
      button.remove()
      this.showTools(true)
      retry()
    })
    this.ui.append(button)
  }

  showTools(shown: boolean): void {
    this.tools.hidden = this.meter.hidden = !shown
  }
}
