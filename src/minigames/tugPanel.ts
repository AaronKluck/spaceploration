import type { Sight } from '../content/places'
import { el, icon } from '../core/dom'
import { go } from '../core/router'

/** The buttons and counters around the star chart. */
export class TugPanel {
  readonly ui: HTMLElement
  private readonly maps = el('div', { class: 'panel map-count', role: 'img' })
  private readonly looks = el('div', { class: 'panel looks', role: 'img' })
  private readonly probes = el('div', { class: 'panel probes', role: 'img' })
  private readonly nights = el('div', { class: 'panel nights', role: 'img' })
  private readonly button: HTMLButtonElement
  private readonly dropButton: HTMLButtonElement
  private readonly tools: HTMLElement

  constructor(place: Sight, look: () => void, drop: () => void) {
    this.button = el('button', { class: 'big go look', onclick: look }, 'Look!')
    this.dropButton = el('button', { class: 'big drop-probe', onclick: drop }, 'Drop probe!')
    this.tools = el('div', { class: 'tug-tools' }, this.maps, this.probes, this.dropButton, this.looks, this.button)
    const leave = () => go({ name: 'place', id: place.id })
    this.ui = el('div', { class: 'screen tug' }, el('button', { class: 'round top-left', label: `Back to ${place.name}`, onclick: leave }, icon('back')), this.nights, this.tools)
  }

  showMaps(done: number, total: number): void {
    this.maps.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < done ? 'got' : i === done ? 'now' : '' })))
    this.maps.classList.toggle('many', total > 5)
    this.maps.setAttribute('aria-label', `Map ${Math.min(done + 1, total)} of ${total}`)
  }

  showLooks(left: number, total: number): void {
    this.looks.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < left ? '' : 'used' })))
    this.looks.classList.toggle('low', left === 1)
    this.looks.setAttribute('aria-label', `Looks left: ${left}`)
  }

  /** Leaves them out if this map has none. */
  showProbes(left: number, total: number): void {
    this.probes.hidden = this.dropButton.hidden = !total
    this.probes.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < left ? '' : 'used' })))
    this.probes.setAttribute('aria-label', `Probes left: ${left}`)
  }

  /** The hidden world on every night, up to the one when he looks. There are clouds on the ones in between. */
  showNights(ahead: number): void {
    this.nights.hidden = !ahead
    const clouds = Array.from({ length: Math.max(0, ahead - 1) }, () => el('i', { class: 'cloudy' }))
    const nights = [el('i', { class: 'before' }, '1'), el('i', { class: 'now' }, '2'), ...clouds, el('i', { class: 'next' }, '?')]
    this.nights.replaceChildren(...nights.flatMap((night, i) => (i ? [el('i', { class: 'step' }), night] : [night])))
    this.nights.setAttribute('aria-label', `Last night, tonight, and where it will be in ${ahead === 1 ? 'one night' : `${ahead} nights`}`)
  }

  /** The buttons sleep until he points somewhere. */
  ready(canLook: boolean, canDrop: boolean): void {
    this.button.disabled = !canLook
    this.dropButton.disabled = !canDrop
  }

  /** The nights stay, so he can compare them with the way that he sees on the chart now. */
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
    this.tools.hidden = this.nights.hidden = true
  }
}
