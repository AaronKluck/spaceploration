import type { Stop } from '../content/stops'
import { el, icon } from '../core/dom'
import { go } from '../core/router'

/** The counters and buttons around the deck. */
export class LighthousePanel {
  readonly ui: HTMLElement
  private readonly decks = el('div', { class: 'panel deck-count', role: 'img' })
  private readonly tries = el('div', { class: 'panel deck-tries', role: 'img' })
  private readonly wait: HTMLButtonElement
  private readonly retry: HTMLButtonElement
  private readonly tools: HTMLElement

  constructor(stop: Pick<Stop, 'id'>, act: { wait: () => void; retry: () => void }) {
    this.wait = el('button', { class: 'go deck-wait', onclick: act.wait }, 'Wait')
    this.retry = el('button', { class: 'deck-retry', onclick: act.retry }, 'Retry')
    this.tools = el('div', { class: 'deck-tools' }, this.decks, this.tries, this.retry, this.wait)
    const leave = () => go({ name: 'imagined', id: stop.id })
    this.ui = el('div', { class: 'screen lighthouse' }, el('div', { class: 'pretend' }), el('button', { class: 'round top-left', label: 'Back', onclick: leave }, icon('back')), this.tools)
  }

  showDecks(done: number, total: number): void {
    this.decks.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < done ? 'got' : i === done ? 'now' : '' })))
    this.decks.setAttribute('aria-label', `Deck ${Math.min(done + 1, total)} of ${total}`)
  }

  showTries(left: number, total: number): void {
    this.tries.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < left ? 'on' : '' })))
    this.tries.setAttribute('aria-label', `Tries left: ${left} of ${total}`)
  }

  /** `isBad` puts a cross on it, because the beam would get him. */
  canWait(can: boolean, isBad: boolean, isGood: boolean): void {
    this.wait.disabled = !can
    this.wait.classList.toggle('bad', isBad)
    this.wait.classList.toggle('good', isGood)
  }

  canRetry(can: boolean): void {
    this.retry.disabled = !can
  }

  hideTools(): void {
    this.tools.hidden = true
  }
}
