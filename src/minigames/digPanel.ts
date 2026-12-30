import { el, icon } from '../core/dom'
import { go } from '../core/router'
import type { DigSite } from './digSite'

/** At this many bars or fewer, the battery turns red. */
const LOW = 3

/** The buttons, counters and messages around the dig. */
export class DigPanel {
  readonly ui: HTMLElement
  private readonly found = el('div', { class: 'panel found-count', role: 'img' })
  private readonly battery = el('div', { class: 'panel battery', role: 'img' })
  private readonly clock = el('div', { class: 'panel dig-clock', role: 'img' })
  private readonly tools = el('div', { class: 'dig-tools' }, this.found, this.battery)

  private readonly leave = () => go(this.site.back)

  constructor(private readonly site: DigSite) {
    this.found.style.setProperty('--found', site.ground.treasure.color)
    const back = el('button', { class: 'round top-left', label: `Back to ${site.name}`, onclick: this.leave }, icon('back'))
    this.ui = el('div', { class: 'screen dig' }, site.isImagined && el('div', { class: 'pretend' }), back, this.tools)
  }

  /** One group of marks for each part of the dig. */
  showFound(found: number, total: number, parts: number): void {
    const each = total / parts
    const groups = Array.from({ length: parts }, (_, i) => el('span', {}, ...marks(found - i * each, each, 'got')))
    this.found.replaceChildren(...groups)
    this.found.setAttribute('aria-label', `Found ${found} of ${total}: ${this.site.ground.treasure.name}`)
  }

  showBattery(left: number, total: number): void {
    this.battery.replaceChildren(...marks(left, total, 'full'))
    this.battery.classList.toggle('low', left <= LOW)
    this.battery.setAttribute('aria-label', `Battery: ${left} of ${total}`)
  }

  /** Taps until something happens by itself: the drum, or the lava. */
  showClock(left: number, every: number, kind: 'beat' | 'tide'): void {
    if (!this.clock.isConnected) this.tools.append(this.clock)
    this.clock.classList.toggle('soon', left === 1)
    this.clock.dataset.kind = kind
    this.clock.replaceChildren(...marks(every - left, every, 'full'), el('b', {}, kind === 'beat' ? '🥁' : '🌋'))
    this.clock.setAttribute('aria-label', `${left} ${left === 1 ? 'tap' : 'taps'} until ${kind === 'beat' ? 'the ground slides' : 'the lava rises'}`)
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
