import { COLUMNS, nearestColumn } from './landMaze'
import type { Landing } from './landRules'

/** Sliding this many pixels on the button steers. Just pressing it does not. */
const SLIDE = 24

/** The lander flies to the column under his finger until he lets go. Holding an arrow key works too. */
export class Steering {
  private readonly stop = new AbortController()
  /** The finger or key that steers now. */
  private by?: number | string
  /** The finger that pressed the button, and where. */
  private pressed?: { id: number; x: number }

  /** `placeAt` turns a spot on the screen into a place along the cliff. */
  constructor(
    private readonly landing: Landing,
    private readonly placeAt: (screenX: number) => number,
    private readonly button: HTMLElement,
  ) {
    const { signal } = this.stop
    addEventListener('pointerdown', (e) => this.touch(e), { signal })
    addEventListener('pointermove', (e) => this.slide(e), { signal })
    addEventListener('pointerup', (e) => this.letGo(e.pointerId), { signal })
    addEventListener('pointercancel', (e) => this.letGo(e.pointerId), { signal })
    addEventListener('keydown', (e) => e.repeat || this.key(e.code), { signal })
    addEventListener('keyup', (e) => this.letGo(e.code), { signal })
    addEventListener('blur', () => this.letGo(this.by), { signal })
  }

  dispose(): void {
    this.stop.abort()
  }

  private touch(e: PointerEvent): void {
    if (this.button.contains(e.target as Node)) this.pressed = { id: e.pointerId, x: e.clientX }
    else this.steer(e.pointerId, this.columnAt(e))
  }

  private slide(e: PointerEvent): void {
    const { pressed } = this
    const slides = pressed?.id === e.pointerId && Math.abs(e.clientX - pressed.x) > SLIDE
    if (slides || this.by === e.pointerId) this.steer(e.pointerId, this.columnAt(e))
  }

  /** Goes to the next column on that side. */
  private key(code: string): void {
    const { x } = this.landing
    if (code === 'ArrowLeft') this.steer(code, COLUMNS.filter((c) => c < x - 0.5).length - 1)
    if (code === 'ArrowRight') this.steer(code, COLUMNS.findIndex((c) => c > x + 0.5))
  }

  private columnAt(e: PointerEvent): number {
    return nearestColumn(this.placeAt(e.clientX))
  }

  private steer(by: number | string, column: number): void {
    if (column < 0) return
    this.by = by
    this.landing.column = column
  }

  private letGo(by?: number | string): void {
    if (this.pressed?.id === by) this.pressed = undefined
    if (this.by !== by) return
    this.by = this.landing.column = undefined
  }
}
