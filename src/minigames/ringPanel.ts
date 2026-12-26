import type { Sight } from '../content/places'
import { el, icon } from '../core/dom'
import { go } from '../core/router'

interface Actions {
  throwIt(): void
  /** `down` while he holds the button. */
  peek(down: boolean): void
}

/** The buttons and counters around the ring puzzle. */
export class RingPanel {
  readonly ui: HTMLElement
  private readonly boards = el('div', { class: 'panel crater-count', role: 'img' })
  private readonly snowballs = el('div', { class: 'panel snowball-count', role: 'img' })
  private readonly button: HTMLButtonElement
  private readonly peekButton: HTMLButtonElement
  private readonly tools: HTMLElement

  constructor(place: Sight, actions: Actions) {
    this.button = el('button', { class: 'big go', onclick: actions.throwIt }, 'Throw!')
    this.peekButton = el('button', { class: 'peek' }, 'Next turn?')
    this.listen(actions.peek)
    this.tools = el('div', { class: 'mirror-tools ring-tools' }, this.boards, this.snowballs, this.peekButton, this.button)
    const leave = () => go({ name: 'place', id: place.id })
    this.ui = el('div', { class: 'screen mirrors ring-crash' }, el('button', { class: 'round top-left', label: `Back to ${place.name}`, onclick: leave }, icon('back')), this.tools)
  }

  showBoards(done: number, total: number): void {
    this.boards.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < done ? 'got' : i === done ? 'now' : '' })))
    this.boards.setAttribute('aria-label', `Board ${Math.min(done + 1, total)} of ${total}`)
  }

  showSnowballs(left: number, total: number): void {
    this.snowballs.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < left ? '' : 'used' })))
    this.snowballs.setAttribute('aria-label', `Snowballs left: ${left} of ${total}`)
  }

  /** Only for boards that turn. */
  set canPeek(can: boolean) {
    this.peekButton.hidden = !can
  }

  /** `ready` once he has picked a chunk. While things fly, all the buttons are asleep. `peeking` keeps the one he holds awake. */
  set state(state: 'picking' | 'ready' | 'peeking' | 'busy') {
    this.button.disabled = state !== 'ready'
    this.button.classList.toggle('hint', state === 'ready')
    this.peekButton.disabled = state === 'busy'
  }

  private listen(peek: (down: boolean) => void): void {
    const press = (down: boolean) => {
      this.peekButton.classList.toggle('down', down)
      peek(down)
    }
    this.peekButton.addEventListener('pointerdown', (e) => {
      // So that it hears him let go, even if his finger slides off.
      this.peekButton.setPointerCapture(e.pointerId)
      press(true)
    })
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture', 'keyup', 'blur']) this.peekButton.addEventListener(end, () => press(false))
    this.peekButton.addEventListener('keydown', (e) => {
      if (e.code !== 'Space' && e.code !== 'Enter') return
      e.preventDefault()
      if (!e.repeat) press(true)
    })
    // A long press must not open a menu.
    this.peekButton.addEventListener('contextmenu', (e) => e.preventDefault())
  }

  offerRetry(retry: () => void): void {
    this.hideTools()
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
