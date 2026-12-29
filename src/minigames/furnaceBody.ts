import { MathUtils, type Mesh, type Vector3 } from 'three'
import type { Piece } from './furnaceBoard'
import { pieceModel } from './furnaceModels'

/** One piece in the star. It swings a little like jelly whenever something happens to it. */
export class Body {
  readonly model: Mesh
  private speed = 0

  constructor(
    readonly piece: Piece,
    private size = 0.3,
  ) {
    this.model = pieceModel(piece)
  }

  /** The harder the push, the bigger the wobble. */
  push(speed: number): void {
    this.speed = speed
  }

  /** Like a spring, back to this size. */
  swing(to: number, dt: number): void {
    const step = Math.min(dt, 0.03)
    this.speed += ((to - this.size) * 260 - this.speed * 15) * step
    this.size += this.speed * step
    this.model.scale.setScalar(Math.max(0.05, this.size))
  }

  /** Closer to this spot. The bigger `pull`, the faster. */
  glide(to: Vector3, pull: number, dt: number): void {
    this.model.position.lerp(to, 1 - Math.exp(-pull * dt))
  }
}

/** Seconds on the way over to a lane, and then down into it. */
const [OVER, SHORT, DOWN] = [0.24, 0.08, 0.17]

/** A piece on its way: over to the lane, and then down into it. */
export class Flight {
  private time = 0
  private readonly first: number

  constructor(
    readonly body: Body,
    private readonly from: Vector3,
    private readonly over: Vector3,
    private readonly to: Vector3,
    readonly then: () => void,
  ) {
    this.first = from.distanceTo(over) < 0.7 ? SHORT : OVER
  }

  /** True once it has landed. */
  update(dt: number): boolean {
    this.time += dt
    const down = MathUtils.clamp((this.time - this.first) / DOWN, 0, 1)
    const { position } = this.body.model
    if (down) position.lerpVectors(this.over, this.to, down * down)
    else position.lerpVectors(this.from, this.over, MathUtils.smoothstep(this.time / this.first, 0, 1))
    this.body.swing(1.1, dt)
    return down === 1
  }
}
