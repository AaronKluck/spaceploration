import type { Place } from '../content/place'
import { el, icon } from '../core/dom'
import { go } from '../core/router'
import { FLASHES } from './mirrorDeal'

const SUN = '<circle cx="12" cy="12" r="5"/><path d="M12 1.500v3M12 19.500v3M1.500 12h3M19.500 12h3M4.600 4.600l2.100 2.100M17.300 17.300l2.100 2.100M19.400 4.600l-2.100 2.100M6.700 17.300l-2.100 2.100"/>'
const MIRROR = '<path d="M5 19 19 5" stroke-width="7"/><path class="glass" d="M5 19 19 5" stroke-width="3"/>'

/** The buttons, counters and messages around the mirrors. */
export class MirrorPanel {
  readonly ui: HTMLElement
  private readonly craters = el('div', { class: 'panel crater-count', role: 'img' })
  private readonly mirrors = el('div', { class: 'panel mirror-count', role: 'img' })
  private readonly flashes = el('div', { class: 'panel flash-count', role: 'img' })
  private readonly button: HTMLButtonElement
  private readonly tools: HTMLElement

  constructor(place: Place, shine: () => void) {
    this.button = el('button', { class: 'big go', onclick: shine }, 'Shine!')
    this.tools = el('div', { class: 'mirror-tools' }, this.craters, this.mirrors, this.flashes, this.button)
    const leave = () => go({ name: 'place', id: place.id })
    this.ui = el('div', { class: 'screen mirrors' }, el('button', { class: 'round top-left', label: `Back to ${place.name}`, onclick: leave }, icon('back')), this.tools)
  }

  showCraters(done: number, total: number): void {
    this.craters.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < done ? 'got' : i === done ? 'now' : '' })))
    this.craters.setAttribute('aria-label', `Crater ${Math.min(done + 1, total)} of ${total}`)
  }

  showMirrors(left: number, total: number): void {
    this.mirrors.replaceChildren(...marks(MIRROR, left, total))
    this.mirrors.setAttribute('aria-label', `Mirrors left: ${left} of ${total}`)
  }

  showFlashes(left: number): void {
    this.flashes.replaceChildren(...marks(SUN, left, FLASHES))
    this.flashes.setAttribute('aria-label', `Flashes left: ${left} of ${FLASHES}`)
  }

  /** Shows that there are no mirrors left to put down. */
  refuse(): void {
    this.mirrors.classList.remove('no')
    void this.mirrors.offsetWidth
    this.mirrors.classList.add('no')
  }

  /** The button is asleep while the light is on. */
  set busy(busy: boolean) {
    this.button.disabled = busy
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

/** A row of little drawings, the first ones bright. */
function marks(drawing: string, bright: number, total: number): Element[] {
  return Array.from({ length: total }, (_, i) => {
    const holder = document.createElement('template')
    holder.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" class="${i < bright ? '' : 'used'}">${drawing}</svg>`
    return holder.content.firstElementChild!
  })
}
