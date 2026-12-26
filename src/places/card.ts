import type { Fact } from '../content/places'
import { TRUTH } from '../content/truth'
import { el, icon } from '../core/dom'
import { Print } from './print'

/** The panel beside the globe, and the photo that comes with a fact. */
export class Card {
  private readonly panel = el('section', { class: 'panel card' })
  private readonly print = new Print()
  private fact?: Fact
  readonly root = el('div', { class: 'story' }, this.print.root, this.panel, this.print.big)

  constructor(private readonly closed: () => void) {
    this.panel.hidden = true
  }

  get isOpen(): boolean {
    return !this.panel.hidden
  }

  isShowing(fact: Fact): boolean {
    return this.isOpen && this.fact === fact
  }

  open(title: string, ...inside: (Node | false)[]): void {
    const close = el('button', { class: 'close', label: 'Close', onclick: () => this.close() }, icon('close'))
    this.panel.replaceChildren(el('header', {}, el('h2', {}, title), close), ...inside.filter((n) => !!n))
    this.panel.hidden = false
    this.fact = undefined
    this.print.hide()
  }

  openFact(fact: Fact, button: HTMLElement | false): void {
    const { title, level, text } = fact
    const { icon: mark, label } = TRUTH[level]
    this.open(title, el('p', { class: 'badge', 'data-level': level }, el('span', { class: 'icon' }, mark), label), el('p', {}, text), button)
    this.fact = fact
    this.print.show(fact)
  }

  close(): void {
    this.panel.hidden = true
    this.print.hide()
    this.closed()
  }
}
