import type { BalloonRules, Place } from '../content/place'
import { el, icon } from '../core/dom'
import { go } from '../core/router'
import { TOO_HOT, type Course, type Ride } from './balloonCourse'

/** The way back, three counters (jars of air, gas, and heat), the button that drops the little robot, and how far along the ride he is. */
export class BalloonPanel {
  readonly ui: HTMLElement
  private readonly jars = el('div', { class: 'panel jars', role: 'img' })
  private readonly gas = el('div', { class: 'panel gas', role: 'img' })
  private readonly heat = el('div', { class: 'panel heat', role: 'img' })
  private readonly parts = el('div', { class: 'panel parts', role: 'img' })
  private readonly drop: HTMLButtonElement
  private readonly tools: HTMLElement

  constructor(
    { id, name }: Place,
    private readonly rules: BalloonRules,
    onDrop: () => void,
  ) {
    this.drop = el('button', { class: 'drop', label: 'Drop the little robot', onclick: onDrop }, dropPicture())
    this.tools = el('div', { class: 'dig-tools' }, this.jars, this.gas, this.heat, this.drop)
    const back = el('button', { class: 'round top-left', label: `Back to ${name}`, onclick: () => go({ name: 'place', id }) }, icon('back'))
    this.ui = el('div', { class: 'screen balloon' }, back, this.tools)
  }

  /** Shows how many parts of the ride he has done, and which one he is on. */
  showPart(done: number, total: number): void {
    this.parts.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < done ? 'got' : i === done ? 'now' : '' })))
    this.parts.setAttribute('aria-label', `Part ${Math.min(done + 1, total)} of ${total}`)
    this.ui.append(this.parts)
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
    this.drop.hidden = !ride.loaded
  }

  /** Makes the button for the little robot glow, or not. */
  hintDrop(isHint: boolean): void {
    this.drop.classList.toggle('hint', isHint)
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

/** The little robot under its parachute, and which way it goes. */
function dropPicture(): Node {
  const holder = document.createElement('template')
  holder.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true">
    <path d="M8 24a24 20 0 0 1 48 0z" fill="#fff"/><path d="M24 24a8 20 0 0 1 16 0z" fill="#e8402f"/>
    <path d="M9 24l19 14M55 24L36 38M24 24l6 12M40 24l-6 12" stroke="#fff" stroke-width="2" fill="none"/>
    <circle cx="32" cy="45" r="11" fill="#ff7a1a" stroke="#fff" stroke-width="2"/>
    <g fill="#fff"><circle cx="28" cy="43" r="4"/><circle cx="36" cy="43" r="4"/></g>
    <g fill="#1c1a22"><circle cx="28" cy="44" r="2"/><circle cx="36" cy="44" r="2"/></g>
    <path d="M46 48h6v6h5l-8 9-8-9h5z" fill="#fff"/></svg>`
  return holder.content.firstChild!
}
