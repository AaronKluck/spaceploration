import { MathUtils } from 'three'
import type { Place } from '../content/places'
import { puzzleWords } from '../content/puzzleWords'
import { el, icon } from '../core/dom'
import { go } from '../core/router'
import type { Landing } from './landRules'

const GAUGE_TOP = 9
const percentDown = (speed: number): string => `${(1 - MathUtils.clamp(speed / GAUGE_TOP, 0, 1)) * 100}%`

/** The button, the speed bar and the fuel cells. */
export class LandControls {
  private readonly needle = el('div', { class: 'needle' })
  private readonly gauge = el('div', { class: 'gauge' }, el('span', { class: 'fast' }, 'Too fast'), el('span', { class: 'slow' }, 'Just right'), this.needle)
  private readonly cells = el('div', { class: 'cells' })
  private readonly fuel = el('div', { class: 'fuel panel' }, 'Fuel', this.cells)
  private readonly words = document.createTextNode('')
  readonly fire = el('button', { class: 'big go fire' }, this.words)
  private readonly afterwards: HTMLElement
  readonly ui: HTMLElement

  constructor({ id, name, puzzle }: Place, press: (down: boolean) => void) {
    this.afterwards = el('div', { class: 'corner' }, el('button', { class: 'big go', onclick: () => go({ name: 'puzzle', id }) }, puzzleWords(puzzle).first))
    this.afterwards.hidden = true
    const back = el('button', { class: 'round top-left', label: `Back to ${name}`, onclick: () => go({ name: 'place', id }) }, icon('back'))
    this.ui = el('div', { class: 'screen land' }, back, this.gauge, this.fuel, this.fire, this.afterwards)
    this.listen(press)
  }

  /** The button waits at `screenX`: below the column he points at, or below the lander. */
  update(landing: Landing, screenX: number): void {
    const { mode, speed, safeSpeed, firing, canOpenChute, cells } = landing
    this.words.data = mode === 'ready' ? 'Go!' : mode === 'chute' ? 'Open parachute!' : cells ? 'Slow down' : 'Empty!'
    this.ui.dataset.mode = mode
    this.fire.classList.toggle('hint', mode === 'ready' || canOpenChute)
    this.fire.classList.toggle('down', firing)
    this.fire.classList.toggle('empty', !cells)
    this.gauge.style.setProperty('--safe', percentDown(safeSpeed))
    this.needle.style.top = percentDown(speed)
    const half = this.fire.offsetWidth / 2 + 12
    this.fire.style.left = `${MathUtils.clamp(screenX, half, innerWidth - half)}px`
    this.showFuel(landing)
  }

  /** Swaps the landing controls for what to do next. */
  finish(): void {
    this.gauge.hidden = this.fuel.hidden = this.fire.hidden = true
    this.afterwards.hidden = false
  }

  private showFuel({ tank, cells }: Landing): void {
    while (this.cells.childElementCount < tank) this.cells.append(el('i'))
    Array.from(this.cells.children).forEach((cell, i) => cell.classList.toggle('full', i < cells))
    this.cells.classList.toggle('low', cells <= 2)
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
