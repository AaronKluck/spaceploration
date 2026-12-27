import type { Stop } from '../content/stops'
import { el, icon } from '../core/dom'
import { go } from '../core/router'

/** The counters and buttons around the lava stones. */
export class LavaPanel {
  readonly ui: HTMLElement
  private readonly fields = el('div', { class: 'panel field-count', role: 'img' })
  private readonly beams = el('div', { class: 'panel beams', role: 'img' })
  private readonly retry: HTMLButtonElement
  private readonly tools: HTMLElement

  constructor(stop: Pick<Stop, 'id'>, retry: () => void) {
    this.retry = el('button', { class: 'lava-retry', onclick: retry }, 'Retry')
    this.tools = el('div', { class: 'lava-tools' }, this.fields, this.beams, this.retry)
    const leave = () => go({ name: 'imagined', id: stop.id })
    this.ui = el('div', { class: 'screen lava' }, el('div', { class: 'pretend' }), el('button', { class: 'round top-left', label: 'Back to the lava world', onclick: leave }, icon('back')), this.tools)
  }

  showFields(done: number, total: number): void {
    this.fields.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < done ? 'got' : i === done ? 'now' : '' })))
    this.fields.setAttribute('aria-label', `Field ${Math.min(done + 1, total)} of ${total}`)
  }

  /** How often the ship can still beam everybody back. */
  showBeams(left: number, total: number): void {
    this.beams.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < left ? 'on' : '' })))
    this.beams.setAttribute('aria-label', `Tries left: ${left} of ${total}`)
  }

  canRetry(can: boolean): void {
    this.retry.disabled = !can
  }

  hideTools(): void {
    this.tools.hidden = true
  }
}
