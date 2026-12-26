import { Group, Mesh, MeshBasicMaterial, Shape, ShapeGeometry, Vector2 } from 'three'
import type { Piece } from './ringBoard'
import { at, wayOf } from './ringPlaces'

/** How far from the middle of the chunk they are: between it and the next ring. */
const AWAY = 0.44
/** From the tail to the tip. */
const INSIDE: [number, number][] = [[-0.13, 0.055], [0.01, 0.055], [0.01, 0.16], [0.19, 0]]
const OUTLINE: [number, number][] = [[-0.18, 0.105], [-0.04, 0.105], [-0.04, 0.26], [0.27, 0]]

/** Four arrows around the chunk he picked, one for each way that a piece will fly. */
export class WayArrows {
  readonly group = new Group()
  private readonly arrows = Array.from({ length: 4 }, arrow)

  constructor() {
    this.group.add(...this.arrows)
  }

  /** The pieces of the chunk he picked. Without any, the arrows are hidden. */
  show(pieces: Piece[]): void {
    this.arrows.forEach((it, i) => {
      it.visible = !!pieces[i]
      if (pieces[i]) this.aim(it, pieces[i])
    })
  }

  update(clock: number): void {
    for (const { children } of this.arrows) children[0].position.x = AWAY + Math.max(0, Math.sin(clock * 5)) * 0.07
  }

  private aim(it: Group, piece: Piece): void {
    const [from, to] = wayOf(piece).map((p) => at(p))
    it.position.copy(from)
    it.rotation.y = Math.atan2(from.z - to.z, to.x - from.x)
  }
}

/** Lies flat, turns around the middle of the chunk, and points away from it. */
function arrow(): Group {
  const head = new Group().add(flat('#1b1464', OUTLINE, 7), flat('#ffffff', INSIDE, 8))
  return new Group().add(head)
}

/** An arrow made of half its corners. The other half is the same, upside down. */
function flat(color: string, corners: [number, number][], order: number): Mesh {
  const below = [...corners].reverse().map(([x, y]) => [x, -y])
  const shape = new Shape([...corners, ...below].map(([x, y]) => new Vector2(x, y)))
  const mesh = new Mesh(new ShapeGeometry(shape).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color, depthTest: false, transparent: true }))
  mesh.renderOrder = order
  return mesh
}
