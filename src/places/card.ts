import type { Fact } from '../content/places'
import { TRUTH } from '../content/truth'
import { el, icon } from '../core/dom'

/** The panel beside the globe. */
export class Card {
  readonly root = el('section', { class: 'panel card' })

  constructor(private readonly closed: () => void) {
    this.root.hidden = true
  }

  get isOpen(): boolean {
    return !this.root.hidden
  }

  open(title: string, ...inside: (Node | false)[]): void {
    const close = el('button', { class: 'close', label: 'Close', onclick: () => this.close() }, icon('close'))
    this.root.replaceChildren(el('header', {}, el('h2', {}, title), close), ...inside.filter((n) => !!n))
    this.root.hidden = false
  }

  openFact({ title, level, text }: Fact, button: HTMLElement | false): void {
    const { icon: mark, label } = TRUTH[level]
    this.open(title, el('p', { class: 'badge', 'data-level': level }, el('span', { class: 'icon' }, mark), label), el('p', {}, text), button)
  }

  close(): void {
    this.root.hidden = true
    this.closed()
  }
}
