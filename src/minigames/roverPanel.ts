import type { Sight } from '../content/place'
import { el, icon } from '../core/dom'
import { go } from '../core/router'
import type { RoverPlan } from './roverPlan'
import type { Move } from './roverRules'

/** At this many bars or fewer, the battery turns red. */
const LOW = 1

const ARROWS: Record<Move, { label: string; path: string }> = {
  left: { label: 'Turn left', path: 'M38 54V32a13 13 0 0 0-26 0v4M3 27l9 11 10-11' },
  forward: { label: 'Drive forward', path: 'M30 54V10M13 26L30 8l17 18' },
  right: { label: 'Turn right', path: 'M22 54V32a13 13 0 0 1 26 0v4M57 27l-9 11-10-11' },
}

function arrow(move: Move): Node {
  const holder = document.createElement('template')
  holder.innerHTML = `<svg viewBox="0 0 60 60" aria-hidden="true"><path d="${ARROWS[move].path}"/></svg>`
  return holder.content.firstChild!
}

interface Actions {
  add(move: Move): void
  take(index: number): void
  /** He tapped an empty space after his moves. */
  toEnd(): void
  go(): void
}

/** The remote control: the plan, the arrows, Go, the ice he has and the battery. */
export class RoverPanel {
  readonly ui: HTMLElement
  /** The map has to fit in here. */
  readonly room = el('div', { class: 'rover-room' })
  private readonly found = el('div', { class: 'found-count', role: 'img' })
  private readonly battery = el('div', { class: 'battery', role: 'img' })
  private readonly plan = el('div', { class: 'plan', role: 'group', label: 'Your plan' })
  private readonly buttons: Record<Move, HTMLButtonElement>
  private readonly send: HTMLButtonElement
  private readonly remote: HTMLElement

  constructor(
    place: Sight,
    iceColor: string,
    private readonly actions: Actions,
  ) {
    const button = (move: Move) => el('button', { class: `move ${move}`, label: ARROWS[move].label, onclick: () => actions.add(move) }, arrow(move))
    this.buttons = { left: button('left'), forward: button('forward'), right: button('right') }
    this.send = el('button', { class: 'go send', onclick: () => actions.go() }, 'Go!')
    this.found.style.setProperty('--found', iceColor)
    const { left, forward, right } = this.buttons
    this.remote = el(
      'section',
      { class: 'panel remote', label: 'Remote control' },
      el('div', { class: 'meters' }, this.found, this.battery),
      this.plan,
      el('div', { class: 'moves' }, left, forward, right, this.send),
    )
    const back = el('button', { class: 'round top-left', label: `Back to ${place.name}`, onclick: () => go({ name: 'place', id: place.id }) }, icon('back'))
    this.ui = el('div', { class: 'screen rover' }, back, this.room, this.remote)
  }

  showFound(found: number, total: number): void {
    this.found.replaceChildren(...marks(found, total, 'got'))
    this.found.setAttribute('aria-label', `Found ${found} of ${total}`)
  }

  /** One mark for each map. The one for this map fills up as he finds its ice: `part` goes from 0 to 1. */
  showMaps(done: number, total: number, part: number): void {
    const all = marks(done, total, 'got')
    all[done].classList.add('now')
    all[done].style.setProperty('--part', `${part * 100}%`)
    this.found.replaceChildren(...all)
    this.found.setAttribute('aria-label', `Map ${done + 1} of ${total}`)
  }

  showBattery(left: number, total: number): void {
    this.battery.replaceChildren(...marks(left, total, 'full'))
    this.battery.classList.toggle('low', left <= LOW)
    this.battery.setAttribute('aria-label', `Battery: ${left} of ${total}`)
  }

  /** The moves he picked, a gap that glows where the next one goes, and empty spaces for the rest. `glow` is the button to press next. */
  showPlan({ moves, cursor, bad }: RoverPlan, slots: number, glow?: Move | 'go'): void {
    const cards = moves.map((move, i) => this.card(move, i, i === bad))
    const gaps = Array.from({ length: slots - moves.length }, (_, i) => this.gap(i === 0))
    this.plan.replaceChildren(...cards.slice(0, cursor), ...gaps.slice(0, 1), ...cards.slice(cursor), ...gaps.slice(1))
    for (const [move, button] of Object.entries(this.buttons)) button.classList.toggle('glow', move === glow)
    this.send.classList.toggle('glow', glow === 'go')
    this.send.classList.toggle('wait', !moves.length)
  }

  private card(move: Move, index: number, bad: boolean): HTMLElement {
    const { label } = ARROWS[move]
    return el('button', { class: `card-move ${move}${bad ? ' bad' : ''}`, label: `Take out: ${label}`, onclick: () => this.actions.take(index) }, arrow(move))
  }

  private gap(next: boolean): HTMLElement {
    return el('button', { class: next ? 'gap next' : 'gap', label: 'Empty space', onclick: () => this.actions.toEnd() })
  }

  /** Lights up the move that the rover is doing. The gap is gone while it drives. */
  showStep(index: number, went: 'on' | 'bad' = 'on'): void {
    this.plan.querySelectorAll('.card-move').forEach((card, i) => {
      card.classList.toggle('now', i === index && went === 'on')
      card.classList.toggle('bad', i === index && went === 'bad')
      card.classList.toggle('did', i < index)
    })
  }

  /** While the rover drives, he can only watch. */
  lock(on: boolean): void {
    this.remote.classList.toggle('driving', on)
    this.remote.querySelectorAll('button').forEach((b) => (b.disabled = on))
  }

  hideTools(): void {
    this.remote.hidden = true
  }
}

/** A row of marks, the first ones lit. */
const marks = (lit: number, total: number, className: string): HTMLElement[] =>
  Array.from({ length: total }, (_, i) => el('i', { class: i < lit ? className : '' }))
