import { MathUtils } from 'three'
import type { Place } from '../content/places'
import { el, icon } from '../core/dom'
import { go } from '../core/router'
import { CHUTE_GREEN, type Landing } from './landRules'

const GAUGE_TOP = 9
const percentDown = (speed: number): string => `${(1 - MathUtils.clamp(speed / GAUGE_TOP, 0, 1)) * 100}%`

/** The button and the speed bar. */
export class LandControls {
  private readonly needle = el('div', { class: 'needle' })
  private readonly gauge = el('div', { class: 'gauge' }, el('span', { class: 'fast' }, 'Too fast'), el('span', { class: 'slow' }, 'Just right'), this.needle)
  private readonly words = document.createTextNode('')
  private readonly fire = el('button', { class: 'big go fire' }, this.words)
  private readonly afterwards: HTMLElement
  readonly ui: HTMLElement

  constructor({ id, name, dig }: Place, press: (down: boolean) => void, private readonly steers: boolean) {
    this.afterwards = el('div', { class: 'corner' }, el('button', { class: 'big go', onclick: () => go({ name: 'dig', id }) }, `Dig for ${dig.treasure.name}!`))
    this.afterwards.hidden = true
    const back = el('button', { class: 'round top-left', label: `Back to ${name}`, onclick: () => go({ name: 'place', id }) }, icon('back'))
    this.ui = el('div', { class: `screen land ${steers ? 'steers' : ''}` }, back, this.gauge, this.fire, this.afterwards)
    this.listen(press)
  }

  update({ mode, height, speed, safeSpeed, firing }: Landing): void {
    this.words.data = mode === 'chute' ? 'Open parachute!' : this.steers ? 'Slow down' : 'Hold to slow down'
    this.fire.classList.toggle('hint', mode === 'chute' && height < CHUTE_GREEN.from)
    this.fire.classList.toggle('down', firing)
    this.gauge.style.setProperty('--safe', percentDown(safeSpeed))
    this.needle.style.top = percentDown(speed)
  }

  /** Keeps the button under the lander, so holding and steering are one move. */
  follow(screenX: number): void {
    const half = this.fire.offsetWidth / 2 + 12
    this.fire.style.left = `${MathUtils.clamp(screenX, half, innerWidth - half)}px`
  }

  /** Swaps the landing controls for what to do next. */
  finish(): void {
    this.gauge.hidden = this.fire.hidden = true
    this.afterwards.hidden = false
  }

  private listen(press: (down: boolean) => void): void {
    this.fire.addEventListener('pointerdown', () => press(true))
    this.fire.addEventListener('keydown', (e) => {
      if (e.code !== 'Space' && e.code !== 'Enter') return
      e.preventDefault()
      if (!e.repeat) press(true)
    })
    this.fire.addEventListener('keyup', () => press(false))
    this.fire.addEventListener('contextmenu', (e) => e.preventDefault())
  }
}
