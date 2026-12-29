import { Group, Mesh, type Vector3 } from 'three'
import type { Piece } from './furnaceBoard'
import { crossMark, ghostOf, ringMark } from './furnaceModels'

/** What would happen if he moved the piece here. */
export interface Mark {
  to: number
  /** What it would turn into, if anything. */
  made?: Piece
  isTrap: boolean
}

/** Rings and crosses that show where a piece could go. */
export class FurnaceMarks {
  readonly group = new Group()
  private readonly places = new Group()
  private readonly good = ringMark('yellow')

  constructor() {
    this.good.visible = false
    this.group.add(this.places, this.good)
  }

  /** `at` says where the piece of a mark would land. */
  show(marks: Mark[], at: (mark: Mark) => Vector3): void {
    this.places.clear()
    for (const mark of marks) {
      const { made, isTrap } = mark
      const ring = isTrap ? crossMark() : ringMark(made ? 'green' : 'white')
      ring.position.copy(at(mark)).setZ(0.9)
      this.places.add(ring)
      if (made && !isTrap) this.places.add(ghostAt(made, at(mark)))
    }
  }

  /** The yellow ring, or none. */
  hint(at?: Vector3): void {
    this.good.visible = !!at
    if (at) this.good.position.copy(at).setZ(0.95)
  }

  update(time: number): void {
    const beat = 1 + Math.sin(time * 5) * 0.06
    for (const mark of [...this.places.children, this.good]) mark.scale.setScalar(mark instanceof Mesh ? beat : 0.85)
  }
}

function ghostAt(piece: Piece, at: Vector3): Group {
  const ghost = ghostOf(piece)
  ghost.position.copy(at).setZ(1.3)
  return ghost
}
