import { COLUMNS, nearestColumn } from './landMaze'
import type { Landing } from './landRules'

/** He points at one of the three ways down, and the lander flies there. The arrow keys work too. */
export class Steering {
  private readonly stop = new AbortController()
  /** The column under the finger or mouse. Only a change steers, so a small wobble does nothing. */
  private pointed = -1

  /** `placeAt` turns a spot on the screen into a place along the cliff. */
  constructor(
    private readonly landing: Landing,
    private readonly placeAt: (screenX: number) => number,
    private readonly button: HTMLElement,
  ) {
    const { signal } = this.stop
    addEventListener('pointerdown', (e) => this.point(e, true), { signal })
    addEventListener('pointermove', (e) => this.point(e, !e.buttons), { signal })
    addEventListener('keydown', (e) => this.key(e.code), { signal })
  }

  dispose(): void {
    this.stop.abort()
  }

  /** The button is wider than a column, so just touching it must not steer. Sliding while pressing it does. */
  private point(e: PointerEvent, arriving: boolean): void {
    const column = nearestColumn(this.placeAt(e.clientX))
    const steers = column !== this.pointed && !(arriving && this.button.contains(e.target as Node))
    this.pointed = column
    if (steers) this.landing.column = column
  }

  private key(code: string): void {
    const way = { ArrowLeft: -1, ArrowRight: 1 }[code]
    if (way && COLUMNS[this.landing.column + way] !== undefined) this.landing.column += way
  }
}
