import type { Stop } from '../content/stops'
import { el, icon } from '../core/dom'
import { go } from '../core/router'
import { marks } from './marks'

const PLANET = '<circle cx="12" cy="12" r="6.500"/><path d="M2 15c4 3.500 16 .5 20-6" fill="none" stroke-width="2.400"/>'
const TICKET = '<path d="M9 18V5l11-2v12.500"/><circle cx="6.300" cy="18" r="3.200"/><circle cx="17.300" cy="15.500" r="3.200"/>'

/** The counters and buttons around the planet drums. */
export class DrumPanel {
  readonly ui: HTMLElement
  private readonly songs = el('div', { class: 'panel song-count', role: 'img' })
  private readonly tries = el('div', { class: 'panel drum-tries', role: 'img' })
  private readonly on = el('div', { class: 'panel drums-on', role: 'img' })
  private readonly start: HTMLButtonElement
  private readonly tools: HTMLElement

  constructor(stop: Pick<Stop, 'id'>, start: () => void) {
    this.start = el('button', { class: 'go big drum-start', onclick: start }, 'Play!')
    this.tools = el('div', { class: 'drum-tools' }, el('div', { class: 'drum-counts' }, this.songs, this.on, this.tries), this.start)
    this.ui = el('div', { class: 'screen drums' }, el('div', { class: 'pretend' }), el('button', { class: 'round top-left', label: 'Back to the forest', onclick: () => go({ name: 'imagined', id: stop.id }) }, icon('back')), this.tools)
  }

  showSongs(done: number, total: number): void {
    this.songs.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < done ? 'got' : i === done ? 'now' : '' })))
    this.songs.setAttribute('aria-label', `Song ${Math.min(done + 1, total)} of ${total}`)
  }

  showTries(left: number, total: number): void {
    this.tries.replaceChildren(...marks(TICKET, left, total))
    this.tries.setAttribute('aria-label', `Tries left: ${left} of ${total}`)
  }

  /** How many planets are on the wheel, out of the ones that are playing. The button bounces if `isReady`. */
  showOn(on: number, total: number, isReady: boolean): void {
    this.on.replaceChildren(...marks(PLANET, on, total))
    this.on.setAttribute('aria-label', `Planets on the wheel: ${on} of ${total}`)
    this.start.disabled = on < total
    this.start.classList.toggle('hint', isReady)
  }

  /** Nothing to press while the band plays. */
  wait(): void {
    this.start.disabled = true
    this.start.classList.remove('hint')
  }

  hideTools(): void {
    this.tools.hidden = true
  }
}
