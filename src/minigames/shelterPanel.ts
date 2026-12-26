import type { Stop } from '../content/stops'
import { el, icon } from '../core/dom'
import { go } from '../core/router'

/** The counters and buttons around the flare shelter. */
export class ShelterPanel {
  readonly ui: HTMLElement
  private readonly shields = el('div', { class: 'panel shield-count', role: 'img' })
  private readonly suns = el('div', { class: 'panel suns', role: 'img' })
  private readonly retry: HTMLButtonElement
  private readonly help: HTMLButtonElement
  private readonly tools: HTMLElement

  /** `retry` takes everything out, and `help` puts one more piece in for him. */
  constructor(stop: Stop, retry: () => void, help: () => void) {
    this.retry = el('button', { class: 'shelter-retry', onclick: retry }, 'Retry')
    this.help = el('button', { class: 'shelter-help', onclick: help }, 'Help!')
    this.tools = el('div', { class: 'shelter-tools' }, this.shields, this.suns, this.retry, this.help)
    const leave = () => go({ name: 'imagined', id: stop.id })
    this.ui = el('div', { class: 'screen shelter' }, el('div', { class: 'pretend' }), el('button', { class: 'round top-left', label: 'Back to the garden', onclick: leave }, icon('back')), this.tools)
  }

  showShields(done: number, total: number): void {
    this.shields.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < done ? 'got' : i === done ? 'now' : '' })))
    this.shields.setAttribute('aria-label', `Shield ${Math.min(done + 1, total)} of ${total}`)
  }

  /** One little sun lights up for every piece in the frame. When all of them are on, the flare is here. */
  showSuns(lit: number, total: number): void {
    this.suns.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < lit ? 'on' : '' })))
    this.suns.classList.toggle('low', lit === total - 1)
    this.suns.setAttribute('aria-label', `Pieces left before the flare: ${Math.max(0, total - lit)} of ${total}`)
    this.retry.disabled = lit === 0
  }

  /** Nothing to press while the flare is here. */
  wait(): void {
    this.retry.disabled = true
    this.offerHelp(false)
  }

  offerHelp(isOffered: boolean): void {
    this.help.hidden = !isOffered
  }

  hideTools(): void {
    this.tools.hidden = true
  }
}
