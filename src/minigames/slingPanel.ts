import type { Sight } from '../content/places'
import { el, icon } from '../core/dom'
import { go } from '../core/router'

/** At this many probes or fewer, they turn red. */
const LOW = 1

/** The buttons and counters around the slingshot game. */
export class SlingPanel {
  readonly ui: HTMLElement
  private readonly rings = el('div', { class: 'panel rings', role: 'img' })
  private readonly probes = el('div', { class: 'panel probes', role: 'img' })
  private readonly tools = el('div', { class: 'sling-tools' }, this.rings, this.probes)

  constructor(place: Sight) {
    const back = el('button', { class: 'round top-left', label: `Back to ${place.name}`, onclick: () => go({ name: 'place', id: place.id }) }, icon('back'))
    this.ui = el('div', { class: 'screen sling' }, back, this.tools)
  }

  showRings(done: number, total: number): void {
    this.rings.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < done ? 'got' : i === done ? 'now' : '' })))
    this.rings.setAttribute('aria-label', `${done} of ${total} rings`)
  }

  showProbes(left: number): void {
    this.probes.replaceChildren(...Array.from({ length: left }, () => el('i')))
    this.probes.classList.toggle('low', left <= LOW)
    this.probes.setAttribute('aria-label', `Probes left: ${left}`)
  }

  offerRetry(retry: () => void): void {
    this.tools.hidden = true
    const button = el('button', { class: 'big go again' }, 'Try again!')
    button.addEventListener('click', () => {
      button.remove()
      this.tools.hidden = false
      retry()
    })
    this.ui.append(button)
  }

  hideTools(): void {
    this.tools.hidden = true
  }
}
