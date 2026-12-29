import type { Stop } from '../content/stops'
import { el, icon } from '../core/dom'
import { go } from '../core/router'
import { marks } from './marks'

const HOURGLASS = '<path d="M6 3h12M6 21h12M7.500 3c0 5 3 6 4.500 9 1.500-3 4.500-4 4.500-9M7.500 21c0-5 3-6 4.500-9 1.500 3 4.500 4 4.500 9" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>'

/** The counters and buttons around the station. */
export class EchoPanel {
  readonly ui: HTMLElement
  private readonly count = el('div', { class: 'panel station-count', role: 'img' })
  private readonly beams = el('div', { class: 'panel beams', role: 'img' })
  private readonly lamp = el('div', { class: 'panel lamp', role: 'img' }, el('b'), el('span'))
  private readonly wait: HTMLButtonElement
  private readonly retry: HTMLButtonElement
  private readonly tools: HTMLElement

  constructor(stop: Pick<Stop, 'id'>, wait: () => void, retry: () => void) {
    this.wait = el('button', { class: 'echo-wait', onclick: wait }, ...marks(HOURGLASS, 1, 1), 'Wait')
    this.retry = el('button', { class: 'echo-retry', onclick: retry }, 'Retry')
    this.tools = el('div', { class: 'echo-tools' }, this.count, this.beams, this.lamp, this.wait, this.retry)
    const leave = () => go({ name: 'imagined', id: stop.id })
    this.ui = el('div', { class: 'screen echo' }, el('div', { class: 'pretend' }), el('button', { class: 'round top-left', label: 'Back to the golden station', onclick: leave }, icon('back')), this.tools)
  }

  showStations(done: number, total: number): void {
    this.count.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < done ? 'got' : i === done ? 'now' : '' })))
    this.count.setAttribute('aria-label', `Station ${Math.min(done + 1, total)} of ${total}`)
  }

  /** How often the ship can still beam him back. */
  showBeams(left: number, total: number): void {
    this.beams.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < left ? 'on' : '' })))
    this.beams.setAttribute('aria-label', `Tries left: ${left} of ${total}`)
  }

  /** Every step takes a bit of light. */
  showLamp(left: number, total: number): void {
    this.lamp.style.setProperty('--full', `${(left / total) * 100}%`)
    this.lamp.classList.toggle('low', left <= 4)
    this.lamp.lastElementChild!.textContent = `${left}`
    this.lamp.setAttribute('aria-label', `Steps left: ${left}`)
  }

  canWait(can: boolean, isGood = false): void {
    this.wait.disabled = !can
    this.wait.classList.toggle('hint', isGood)
  }

  canRetry(can: boolean): void {
    this.retry.disabled = !can
  }

  hideTools(): void {
    this.tools.hidden = true
  }
}
