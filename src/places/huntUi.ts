import { el, icon } from '../core/dom'
import type { Guess, Hunt } from './hunt'

const SVG = 'http://www.w3.org/2000/svg'
const MARKS: Record<Exclude<Guess, 'found'>, string> = { hot: '🔥', warm: '☀️', cold: '❄️' }

interface Actions {
  start(): void
  snap(): void
  repeat(): void
}

/** The camera, the film and the drawing of what he is looking for. */
export class HuntUi {
  readonly root: HTMLElement
  private readonly drawing = document.createElementNS(SVG, 'path')
  /** Around the frame. Only the super-cold camera shows it. */
  private readonly arrow = el('div', { class: 'way' }, el('b'))
  private readonly film = el('div', { class: 'film', role: 'img' })

  constructor(
    private readonly hunt: Hunt,
    actions: Actions,
  ) {
    const sketch = document.createElementNS(SVG, 'svg')
    sketch.setAttribute('viewBox', '0 0 100 100')
    sketch.append(this.drawing)
    this.root = el(
      'div',
      { class: 'hunt', 'data-step': 'ready' },
      el('div', { class: 'frame' }, el('i'), el('i'), el('i'), el('i'), this.arrow),
      el('div', { class: 'flash' }),
      el('button', { class: 'clue', label: 'Hear the clue again', onclick: actions.repeat }, sketch, icon('sound')),
      el(
        'div',
        { class: 'camera' },
        this.film,
        el('button', { class: 'big go snap', onclick: actions.snap }, icon('camera'), 'Snap!'),
        el('button', { class: 'big go start', onclick: actions.start }, icon('camera'), 'Photo mission'),
      ),
    )
  }

  /** `ready` waits for him to start, `look` is the hunt, and `card` hides the camera while something is read out. */
  show(step: 'ready' | 'look' | 'card'): void {
    this.root.dataset.step = step
    this.drawing.setAttribute('d', this.hunt.target?.clue.sketch ?? '')
    this.film.setAttribute('aria-label', `Film left: ${this.hunt.film}`)
    this.film.replaceChildren(
      ...Array.from({ length: this.hunt.roll }, (_, i) => el('i', { class: i < this.hunt.film ? '' : 'used' })),
    )
  }

  /** Points from the middle of the frame, or hides the arrow. */
  point(way?: number): void {
    this.arrow.classList.toggle('on', way !== undefined)
    if (way !== undefined) this.arrow.style.rotate = `${-way}rad`
  }

  flash(): void {
    const flash = this.root.querySelector<HTMLElement>('.flash')!
    flash.classList.remove('on')
    // Reading the size restarts the flash.
    void flash.offsetWidth
    flash.classList.add('on')
  }
}

/** Stays on the globe where a wrong picture was taken. */
export const missMark = (guess: Exclude<Guess, 'found'>): HTMLElement => el('span', { class: 'miss' }, MARKS[guess])
