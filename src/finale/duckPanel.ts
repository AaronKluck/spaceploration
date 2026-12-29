import { el } from '../core/dom'
import './duckFall.css'

/** Everything flat on the screen while the duck falls: two clocks, the frame of its camera, and a small map. */
export class DuckPanel {
  private readonly hands = { ship: el('i'), duck: el('i') }
  private readonly dot = el('i')
  private readonly left = el('b')
  private readonly speed = el('small')
  private readonly drop: HTMLElement
  readonly ui: HTMLElement

  constructor(letGo: () => void, back: HTMLElement) {
    const clock = (name: string, hand: HTMLElement): HTMLElement => el('figure', { class: 'fall-clock' }, el('span', {}, hand), el('figcaption', {}, name))
    this.drop = el('button', { class: 'big go let-go', onclick: letGo }, 'Let go!')
    this.ui = el(
      'div',
      { class: 'screen duck-fall' },
      back,
      el('div', { class: 'fall-clocks' }, clock('Ship', this.hands.ship), clock('Duck', this.hands.duck)),
      el('div', { class: 'duck-cam' }, el('p', {}, 'Duck cam'), el('i'), el('i'), el('i'), el('i')),
      el('div', { class: 'fall-map', label: 'Where the duck is', role: 'img' }, el('span'), this.dot),
      el('p', { class: 'fall-left' }, this.left, ' seconds left', this.speed),
      this.drop,
    )
    this.canDrop(false)
  }

  /** Which of the flat things belong to this part. */
  show(part: string): void {
    this.ui.dataset.part = part
  }

  canDrop(can: boolean): void {
    this.drop.hidden = !can
  }

  clocks(ship: number, duck: number): void {
    this.hands.ship.style.rotate = `${ship}turn`
    this.hands.duck.style.rotate = `${duck}turn`
  }

  /** `r` is how far the duck is from the middle. The dark ball on the map is at 1. */
  map(r: number): void {
    this.dot.style.setProperty('--far', `${r ** 0.55}`)
  }

  seconds(left: number, isStopped = false): void {
    this.speed.textContent = isStopped ? 'clock stopped' : 'in slow motion'
    this.left.textContent = Math.max(0, left).toFixed(1)
  }

  end(...inside: (Node | string)[]): void {
    this.ui.append(el('section', { class: 'panel fall-end' }, ...inside))
  }
}
