import type { BalloonRules, Place } from '../content/place'
import { el, icon } from '../core/dom'
import { go } from '../core/router'
import { TOO_HOT, type Course, type Ride } from './balloonCourse'

/** The way back, and three counters: jars of air, gas, and heat. */
export class BalloonPanel {
  readonly ui: HTMLElement
  private readonly jars = el('div', { class: 'panel jars', role: 'img' })
  private readonly gas = el('div', { class: 'panel gas', role: 'img' })
  private readonly heat = el('div', { class: 'panel heat', role: 'img' })
  private readonly tools = el('div', { class: 'dig-tools' }, this.jars, this.gas, this.heat)

  constructor(
    { id, name }: Place,
    private readonly rules: BalloonRules,
  ) {
    const back = el('button', { class: 'round top-left', label: `Back to ${name}`, onclick: () => go({ name: 'place', id }) }, icon('back'))
    this.ui = el('div', { class: 'screen balloon' }, back, this.tools)
  }

  show({ samples, gas }: Course, ride: Ride): void {
    this.jars.replaceChildren(
      ...samples.map(({ row }, i) => {
        const jar = el('i', { class: ride.jars[i] ? 'got' : '' })
        jar.style.setProperty('--air', this.rules.air[row])
        return jar
      }),
    )
    this.jars.setAttribute('aria-label', `Air caught: ${ride.jars.filter(Boolean).length} of ${samples.length}`)
    this.gas.replaceChildren(...marks(ride.gas, gas, 'full'))
    this.gas.setAttribute('aria-label', `Gas: ${ride.gas} of ${gas}`)
    this.heat.replaceChildren(...marks(ride.heat, TOO_HOT, 'on'))
    this.heat.setAttribute('aria-label', `Heat: ${ride.heat} of ${TOO_HOT}`)
    this.heat.classList.toggle('hot', ride.heat === TOO_HOT - 1)
  }

  offerRetry(retry: () => void): void {
    this.tools.hidden = true
    const button = el('button', { class: 'big go again' }, 'Try again!')
    button.addEventListener('click', () => {
      button.remove()
      this.tools.hidden = false
      retry()
    })
    this.ui.append(button)
  }

  hideTools(): void {
    this.tools.hidden = true
  }
}

/** A row of marks, the first ones lit. */
const marks = (lit: number, total: number, className: string): HTMLElement[] =>
  Array.from({ length: total }, (_, i) => el('i', { class: i < lit ? className : '' }))
