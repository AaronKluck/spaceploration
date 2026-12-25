import { thumbnail } from '../builder/thumbnails'
import type { Place } from '../content/place'
import { el, icon } from '../core/dom'
import { go } from '../core/router'

/** At this many bars or fewer, the battery turns red. */
const LOW = 3

/** The buttons, counters and messages around the dig. */
export class DigPanel {
  readonly ui: HTMLElement
  private readonly found = el('div', { class: 'panel found-count', role: 'img' })
  private readonly battery = el('div', { class: 'panel battery', role: 'img' })
  private readonly tools = el('div', { class: 'dig-tools' }, this.found, this.battery)

  private readonly leave = () => go({ name: 'place', id: this.place.id })

  constructor(private readonly place: Place) {
    this.found.style.setProperty('--found', place.dig.treasure.color)
    const back = el('button', { class: 'round top-left', label: `Back to ${place.name}`, onclick: this.leave }, icon('back'))
    this.ui = el('div', { class: 'screen dig' }, back, this.tools)
  }

  showFound(found: number, total: number): void {
    this.found.replaceChildren(...marks(found, total, 'got'))
    this.found.setAttribute('aria-label', `Found ${found} of ${total}: ${this.place.dig.treasure.name}`)
  }

  showBattery(left: number, total: number): void {
    this.battery.replaceChildren(...marks(left, total, 'full'))
    this.battery.classList.toggle('low', left <= LOW)
    this.battery.setAttribute('aria-label', `Battery: ${left} of ${total}`)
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

  /** Shows what he earned. Returns the lines that light up one by one as they are read out. */
  showReward(isNew: boolean): HTMLElement[] {
    const { reward, rewardName, treasure, steps } = this.place.dig
    this.tools.hidden = true
    const picture = el('img')
    picture.src = thumbnail(reward)
    picture.alt = ''
    const lines = steps.map((text) => el('li', {}, text))
    this.ui.append(
      el(
        'section',
        { class: 'panel reward', 'data-reward': reward },
        el('h2', {}, isNew ? `You earned: ${rewardName}!` : `You found all the ${treasure.name}!`),
        picture,
        el('ol', {}, ...lines),
        el('button', { class: 'big go', onclick: this.leave }, 'Keep exploring!'),
      ),
    )
    return lines
  }
}

/** A row of marks, the first ones lit. */
const marks = (lit: number, total: number, className: string): HTMLElement[] =>
  Array.from({ length: total }, (_, i) => el('i', { class: i < lit ? className : '' }))
