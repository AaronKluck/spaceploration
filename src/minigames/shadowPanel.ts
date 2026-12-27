import type { Stop } from '../content/stops'
import { el, icon } from '../core/dom'
import { go } from '../core/router'

/** The counters and buttons around the two shadows. */
export class ShadowPanel {
  readonly ui: HTMLElement
  private readonly walls = el('div', { class: 'panel wall-count', role: 'img' })
  private readonly suns = el('div', { class: 'panel two-suns', role: 'img' })
  private readonly shine: HTMLButtonElement
  private readonly tools: HTMLElement

  /** Without `shine`, the suns shine all the time, and there is no button. */
  constructor(stop: Stop, shine?: () => void) {
    this.shine = el('button', { class: 'big go', onclick: shine }, 'Shine!')
    this.shine.hidden = !shine
    this.tools = el('div', { class: 'shadow-tools' }, this.walls, this.suns, this.shine)
    const leave = () => go({ name: 'imagined', id: stop.id })
    this.ui = el('div', { class: 'screen shadows' }, el('div', { class: 'pretend' }), el('button', { class: 'round top-left', label: 'Back to the moon', onclick: leave }, icon('back')), this.tools)
  }

  showWalls(done: number, total: number): void {
    this.walls.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < done ? 'got' : i === done ? 'now' : '' })))
    this.walls.setAttribute('aria-label', `Tower ${Math.min(done + 1, total)} of ${total}`)
  }

  /** How much is left before both suns are gone. */
  showSuns(left: number, total: number): void {
    this.suns.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < left ? 'on' : '' })))
    this.suns.classList.toggle('low', left === 1)
    this.suns.setAttribute('aria-label', `Left before the suns go down: ${left} of ${total}`)
  }

  canShine(can: boolean): void {
    this.shine.disabled = !can
  }

  hideTools(): void {
    this.tools.hidden = true
  }
}
