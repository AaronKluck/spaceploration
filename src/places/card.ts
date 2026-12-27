import type { Told } from '../content/places'
import { TRUTH } from '../content/truth'
import { el, icon } from '../core/dom'
import { Print } from './print'

/** The panel beside the globe, and the photo that comes with a fact. */
export class Card {
  private readonly panel = el('section', { class: 'panel card' })
  private readonly print = new Print()
  private fact?: Told
  readonly root = el('div', { class: 'story' }, this.print.root, this.panel, this.print.big)

  constructor(private readonly closed: () => void) {
    this.panel.hidden = true
  }

  get isOpen(): boolean {
    return !this.panel.hidden
  }

  get hasPhoto(): boolean {
    return !this.print.root.hidden
  }

  isShowing(fact: Told): boolean {
    return this.isOpen && this.fact === fact
  }

  open(title: string, ...inside: (Node | false)[]): void {
    const close = el('button', { class: 'close', label: 'Close', onclick: () => this.close() }, icon('close'))
    this.panel.replaceChildren(el('header', {}, el('h2', {}, title), close), ...inside.filter((n) => !!n))
    this.panel.hidden = false
    this.fact = undefined
    this.print.hide()
  }

  openFact(fact: Told, button: HTMLElement | false): void {
    const { title, level, text } = fact
    const { icon: mark, label } = TRUTH[level]
    this.open(title, el('p', { class: 'badge', 'data-level': level }, el('span', { class: 'icon' }, mark), label), el('p', {}, text), button)
    this.fact = fact
    this.showPhoto(fact)
  }

  /** The photo of a fact, beside whatever the card shows now. Nothing happens if it has none. */
  showPhoto(fact: Told): void {
    this.print.show(fact)
  }

  close(): void {
    this.panel.hidden = true
    this.print.hide()
    this.closed()
  }
}
