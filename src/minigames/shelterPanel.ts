import type { Stop } from '../content/stops'
import { el, icon } from '../core/dom'
import { go } from '../core/router'

/** The counters and buttons around the flare shelter. */
export class ShelterPanel {
  readonly ui: HTMLElement
  private readonly shields = el('div', { class: 'panel shield-count', role: 'img' })
  private readonly suns = el('div', { class: 'panel suns', role: 'img' })
  private readonly retry: HTMLButtonElement
  private readonly tools: HTMLElement

  /** `retry` starts the same shield over, before the flare is here. */
  constructor(stop: Stop, retry: () => void) {
    this.retry = el('button', { class: 'shelter-retry', onclick: retry }, 'Retry')
    this.tools = el('div', { class: 'shelter-tools' }, this.shields, this.suns, this.retry)
    const leave = () => go({ name: 'imagined', id: stop.id })
    this.ui = el('div', { class: 'screen shelter' }, el('div', { class: 'pretend' }), el('button', { class: 'round top-left', label: 'Back to the garden', onclick: leave }, icon('back')), this.tools)
  }

  showShields(done: number, total: number): void {
    this.shields.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < done ? 'got' : i === done ? 'now' : '' })))
    this.shields.setAttribute('aria-label', `Shield ${Math.min(done + 1, total)} of ${total}`)
  }

  /** One little sun lights up for every step. When all of them are on, the flare is here. */
  showSteps(left: number, total: number): void {
    this.suns.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < total - left ? 'on' : '' })))
    this.suns.classList.toggle('low', left === 1)
    this.suns.setAttribute('aria-label', `Steps left before the flare: ${left} of ${total}`)
    this.retry.disabled = left === total
  }

  set busy(busy: boolean) {
    if (busy) this.retry.disabled = true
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
