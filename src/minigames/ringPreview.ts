import { Group, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, SphereGeometry } from 'three'
import { WayArrows } from './ringArrows'
import { afterSteps, hit, type Board, type Piece, type Spot, type Wave } from './ringBoard'
import { marker } from './ringModels'
import { at, polar, wayOf } from './ringPlaces'

const MOST_DOTS = 420
/** One color for each step of the chain reaction. A long chain starts over with the colors. */
const COLORS = ['#ffffff', '#ffc93a', '#ff7bb8', '#8dff9a', '#c9a6ff']
/** Seconds from one step to the next, so that he sees what comes first. */
const NEXT_STEP = 0.35
/** Never more chunks than this on one board, not counting the one he picked. */
const MOST_TARGETS = 9

const targets = (color: string): Mesh[] => Array.from({ length: MOST_TARGETS }, () => marker(color, 0.43))

/** What would happen if he hit the chunk he picked: arrows, dotted lines, and rings around the chunks that they reach. */
export class RingPreview {
  readonly group = new Group()
  private readonly picked = marker('#ffc21f', 0.52)
  private readonly arrows = new WayArrows()
  private readonly breaking = targets('#ff8a1f')
  private readonly cracking = targets('#58c8ff')
  private readonly dots = COLORS.map(dotsIn)
  private readonly holder = new Object3D()
  private spot?: Spot
  private board: Board = new Map()
  private waves: Wave[] = []
  /** How many steps he may see, how many he sees so far, and how long ago the last one came. */
  private steps = 0
  private seen = 0
  private age = 0

  constructor() {
    this.group.add(this.picked, ...this.breaking, ...this.cracking, ...this.dots, this.arrows.group)
    this.show()
  }

  /** Shows this many steps, one after another. Without a chunk, everything is hidden. */
  show(spot?: Spot, board: Board = new Map(), steps = 0): void {
    this.spot = spot
    this.board = board
    this.waves = spot === undefined ? [] : hit(board, spot).waves
    this.steps = Math.min(steps, this.waves.length)
    this.seen = 1
    this.age = 0
    mark([this.picked], spot === undefined ? [] : [spot])
    this.arrows.show(this.waves[0]?.pieces ?? [])
    this.draw()
  }

  update(dt: number, clock: number): void {
    this.picked.scale.setScalar(1 + Math.sin(clock * 5) * 0.06)
    this.arrows.update(clock)
    this.age += dt
    if (this.seen >= this.steps || this.age < NEXT_STEP) return
    this.age = 0
    this.seen++
    this.draw()
  }

  private draw(): void {
    const { board, waves, seen } = this
    this.dots.forEach((mesh, i) => this.drawPieces(mesh, waves.slice(0, seen).flatMap(({ pieces }, step) => (step % COLORS.length === i ? pieces : []))))
    const after = afterSteps(board, waves, seen)
    const hits = [...board.keys()].filter((spot) => spot !== this.spot && after.get(spot) !== board.get(spot))
    mark(this.breaking, hits.filter((spot) => !after.has(spot)))
    mark(this.cracking, hits.filter((spot) => after.has(spot)))
  }

  private drawPieces(mesh: InstancedMesh, pieces: Piece[]): void {
    let count = 0
    for (const piece of pieces) {
      const way = wayOf(piece)
      // Lines to nowhere stay short.
      const end = piece.hits === undefined ? Math.min(way.length, piece.gone ? 12 : 20) : way.length - 3
      // There is not much room between two rings.
      const start = way.length < 10 ? 2 : 4
      for (let i = start; i < end && count < MOST_DOTS; i += 2) {
        at(way[i], 0.05, this.holder.position)
        this.holder.scale.setScalar(piece.hits === undefined ? 0.65 : 1)
        this.holder.updateMatrix()
        mesh.setMatrixAt(count++, this.holder.matrix)
      }
    }
    mesh.count = count
    mesh.instanceMatrix.needsUpdate = true
  }
}

function dotsIn(color: string): InstancedMesh {
  const mesh = new InstancedMesh(new SphereGeometry(0.052, 10, 8), new MeshBasicMaterial({ color, depthTest: false, transparent: true }), MOST_DOTS)
  mesh.frustumCulled = false
  mesh.renderOrder = 5
  mesh.count = 0
  return mesh
}

/** Puts a ring around each of these chunks, and hides the other rings. */
function mark(rings: Mesh[], spots: Spot[]): void {
  rings.forEach((ring, i) => {
    ring.visible = spots[i] !== undefined
    if (ring.visible) at(polar(spots[i]), 0, ring.position)
  })
}
