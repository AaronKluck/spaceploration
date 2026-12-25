import type { Landing } from './landRules'

/** The lander flies to where the finger or mouse is. The arrow keys work too. */
export class Steering {
  private readonly stop = new AbortController()
  private arrow = 0

  /** `placeAt` turns a spot on the screen into a place along the ground. */
  constructor(
    private readonly landing: Landing,
    placeAt: (screenX: number) => number,
  ) {
    const { signal } = this.stop
    const point = (e: PointerEvent) => (landing.steerTo = placeAt(e.clientX))
    addEventListener('pointerdown', point, { signal })
    addEventListener('pointermove', point, { signal })
    addEventListener('keydown', (e) => this.key(e.code, 1), { signal })
    addEventListener('keyup', (e) => this.key(e.code, 0), { signal })
  }

  update(): void {
    if (this.arrow) this.landing.steerTo = this.landing.x + this.arrow * 2
  }

  dispose(): void {
    this.stop.abort()
  }

  private key(code: string, on: number): void {
    if (code !== 'ArrowLeft' && code !== 'ArrowRight') return
    this.arrow = code === 'ArrowLeft' ? -on : on
    this.landing.steerTo = this.landing.x
  }
}
