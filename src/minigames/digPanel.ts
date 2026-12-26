import type { DigRules, Place } from '../content/place'
import { el, icon } from '../core/dom'
import { go } from '../core/router'

/** At this many bars or fewer, the battery turns red. */
const LOW = 3

/** The buttons, counters and messages around the dig. */
export class DigPanel {
  readonly ui: HTMLElement
  private readonly found = el('div', { class: 'panel found-count', role: 'img' })
  private readonly battery = el('div', { class: 'panel battery', role: 'img' })
  private readonly tools = el('div', { class: 'dig-tools' }, this.found, this.battery)

  private readonly leave = () => go({ name: 'place', id: this.place.id })

  constructor(
    private readonly place: Place,
    private readonly rules: DigRules,
  ) {
    this.found.style.setProperty('--found', rules.treasure.color)
    const back = el('button', { class: 'round top-left', label: `Back to ${place.name}`, onclick: this.leave }, icon('back'))
    this.ui = el('div', { class: 'screen dig' }, back, this.tools)
  }

  /** One group of marks for each part of the dig. */
  showFound(found: number, total: number, parts: number): void {
    const each = total / parts
    const groups = Array.from({ length: parts }, (_, i) => el('span', {}, ...marks(found - i * each, each, 'got')))
    this.found.replaceChildren(...groups)
    this.found.setAttribute('aria-label', `Found ${found} of ${total}: ${this.rules.treasure.name}`)
  }

  showBattery(left: number, total: number): void {
    this.battery.replaceChildren(...marks(left, total, 'full'))
    this.battery.classList.toggle('low', left <= LOW)
    this.battery.setAttribute('aria-label', `Battery: ${left} of ${total}`)
  }

  addButtons(buttons: HTMLElement): void {
    this.tools.prepend(buttons)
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

/** A row of marks, the first ones lit. */
const marks = (lit: number, total: number, className: string): HTMLElement[] =>
  Array.from({ length: total }, (_, i) => el('i', { class: i < lit ? className : '' }))
