import { Group, MathUtils, type Raycaster, type Vector3 } from 'three'
import { calm } from '../core/engine'
import type { Piece, State, Turn } from './shadowBoard'
import { pieceModel } from './shadowModels'
import { nextTurn } from './shadowThinking'

interface Model {
  group: Group
  /** Quarter turns to the right so far. */
  turns: number
  /** Slides a bit from side to side: it can't do that. */
  shake: number
}

/** The pieces he can pick up. They glide to wherever they belong. */
export class ShadowPieces {
  readonly group = new Group()
  private readonly models: Model[]
  /** How big the loose ones are. */
  private readonly small: number

  constructor(private readonly pieces: Piece[]) {
    this.models = pieces.map((piece, i) => ({ group: pieceModel(piece, i), turns: 0, shake: 0 }))
    this.small = pieces.length > 3 ? 0.66 : 0.78
    this.group.add(...this.models.map(({ group }) => group))
  }

  /** The ones on the floor turn the way they stand there. Loose ones keep the way he turned them. */
  face(state: State): void {
    state.forEach((put, i) => put && (this.models[i].turns = put.turn))
  }

  turnOf(piece: number): Turn {
    return (this.models[piece].turns % 4) as Turn
  }

  /** Returns false if it looks the same every way around. */
  turn(piece: number): boolean {
    const old = this.turnOf(piece)
    const next = nextTurn(this.pieces[piece], old)
    this.models[piece].turns += (next - old + 4) % 4
    return next !== old
  }

  shake(piece: number): void {
    this.models[piece].shake = 1
  }

  placeOf(piece: number): Vector3 {
    return this.models[piece].group.position
  }

  /** The one that he touches, or -1. */
  hit(ray: Raycaster): number {
    const touched = ray.intersectObject(this.group, true)[0]
    return this.models.findIndex(({ group }) => group === touched?.object.parent)
  }

  /** Moves each one toward its place. Without `dt`, it is there at once. */
  update(places: { at: Vector3; isLoose: boolean; isHeld: boolean }[], dt = Infinity): void {
    const k = calm.matches ? 1 : 1 - Math.exp(-12 * dt)
    this.models.forEach((model, i) => {
      const { at, isLoose, isHeld } = places[i]
      const { group, turns } = model
      group.position.lerp(at, isHeld ? Math.max(k, 0.6) : k)
      group.scale.setScalar(MathUtils.lerp(group.scale.x, isLoose ? this.small : 1, k))
      group.rotation.y = MathUtils.lerp(group.rotation.y, (-turns * Math.PI) / 2, k)
      model.shake = Math.max(0, model.shake - dt * 2)
      if (model.shake) group.position.x += Math.sin(model.shake * 25) * model.shake * 0.05
    })
  }
}
