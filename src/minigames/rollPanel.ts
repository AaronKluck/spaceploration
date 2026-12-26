import type { Sight } from '../content/places'
import { el, icon } from '../core/dom'
import { go } from '../core/router'
import type { Way } from './rollBoard'

/** At this many turns or fewer, the battery turns red. */
const LOW = 1

/** The buttons and counters around the diamond wheel. */
export class RollPanel {
  readonly ui: HTMLElement
  private readonly wheels = el('div', { class: 'panel wheel-count', role: 'img' })
  private readonly battery = el('div', { class: 'panel battery', role: 'img' })
  private readonly buttons: Record<Way, HTMLButtonElement>
  private readonly counts = el('div', { class: 'roll-counts' }, this.wheels, this.battery)
  private readonly retry: HTMLButtonElement
  private readonly tools: HTMLElement
  /** Whether he has used any battery on this wheel. */
  private hasTurned = false

  /** `retry` starts the same wheel over, before the battery is empty. */
  constructor(place: Sight, turn: (way: Way) => void, retry: () => void) {
    const button = (way: Way) => {
      const node = el('button', { class: `big go roll-${way}`, label: `Turn ${way}`, onclick: () => turn(way) })
      node.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M9 29A16 16 0 1 1 36 34"/><path class="tip" d="M43 27 39.500 41.500 27.500 32.500z"/></svg>'
      return node
    }
    this.buttons = { left: button('left'), right: button('right') }
    this.retry = el('button', { class: 'roll-retry', onclick: retry }, 'Retry')
    this.tools = el('div', { class: 'roll-tools' }, this.buttons.left, this.counts, this.retry, this.buttons.right)
    const leave = () => go({ name: 'place', id: place.id })
    this.ui = el('div', { class: 'screen roll' }, el('button', { class: 'round top-left', label: `Back to ${place.name}`, onclick: leave }, icon('back')), this.tools)
  }

  showWheels(done: number, total: number): void {
    this.wheels.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < done ? 'got' : i === done ? 'now' : '' })))
    this.wheels.setAttribute('aria-label', `Wheel ${Math.min(done + 1, total)} of ${total}`)
  }

  showBattery(left: number, total: number): void {
    this.battery.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < left ? 'full' : '' })))
    this.hasTurned = left < total
    this.battery.classList.toggle('low', left <= LOW)
    this.battery.setAttribute('aria-label', `Turns left: ${left} of ${total}`)
  }

  /** Makes one of the buttons glow, or none. */
  hint(way?: Way): void {
    for (const [name, button] of Object.entries(this.buttons)) button.classList.toggle('hint', name === way)
  }

  /** The buttons are asleep while things tumble. There is nothing to retry before the first turn. */
  set busy(busy: boolean) {
    for (const button of Object.values(this.buttons)) button.disabled = busy
    this.retry.disabled = busy || !this.hasTurned
  }

  offerRetry(retry: () => void): void {
    this.hideTools()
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

/** The part of the screen without buttons, in pixels from each edge. It matches the styles. */
export function roomForWheel(): { left: number; right: number; top: number; bottom: number } {
  if (innerWidth < innerHeight) return { left: 4, right: 4, top: 190, bottom: 204 }
  if (innerHeight < 500) return { left: 230, right: 190, top: 6, bottom: 6 }
  return { left: 150, right: 150, top: 138, bottom: 112 }
}
