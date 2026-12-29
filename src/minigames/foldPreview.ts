import { Color, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, RingGeometry, SphereGeometry, Vector3, type Object3D } from 'three'
import { FLOAT, many, placeOf, showMany, turned, type Bend } from './foldBend'
import { ghostHole, ghostStar } from './foldModels'
import { flips, fold, landing, linedUp, meetings, trouble, type Cell } from './foldRules'

const STAR_DOT = new Color('#fff3c4')
const HOLE_DOT = new Color('#ff7a4a')
/** Dots on the way from each thing to where it lands, and the most things that can move at once. */
const [DOTS, MOST_THINGS, MOST_RINGS] = [7, 12, 6]
/** The most pairs of stars that can line up at once. */
const MOST_ROWS = 6
const NO_TURN = new Quaternion()
/** A green line is thin and faint, because lining up is only a step on the way. The ring for stars that meet has to stand out more. */
const [THICK, FAINT] = [0.07, 0.35]
/** Greener than the ring, or it would look blue on the blue squares. */
const ROW = '#48ff20'

/** Something on the part that flips. */
interface Mover {
  cell: Cell
  ghost: Object3D
  dot: Color
}

/** Shows what a fold would do before he makes it. A green ring means that stars meet, and a red one means trouble. Until three stars, a green line means that stars line up. */
export class FoldPreview {
  readonly group = new Group()
  private readonly ghosts = new Group()
  private readonly dots = many(new InstancedMesh(new SphereGeometry(0.045, 8, 6), new MeshBasicMaterial({ toneMapped: false }), MOST_THINGS * DOTS))
  private readonly good = rings('#7dff8a')
  private readonly bad = rings('#ff3b2a')
  private readonly rows = many(new InstancedMesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ color: ROW, transparent: true, opacity: FAINT, depthWrite: false, toneMapped: false }), MOST_ROWS))
  private movers: Mover[] = []

  constructor(private readonly showsRows: boolean) {
    this.ghosts.renderOrder = 3
    this.group.add(this.rows, this.ghosts, this.dots, ...this.good, ...this.bad)
  }

  /** Call this when he picks another line. */
  plan({ sheet, crease }: Bend): void {
    this.ghosts.clear()
    if (!crease) return
    const movers = [
      ...sheet.stars.map((cell) => ({ cell, ghost: ghostStar(cell.color), dot: STAR_DOT })),
      ...sheet.holes.map((cell) => ({ cell, ghost: ghostHole(), dot: HOLE_DOT })),
    ]
    this.movers = movers.filter(({ cell }) => flips(sheet, crease, cell))
    for (const { cell, ghost } of this.movers) {
      ghost.position.copy(placeOf(landing(sheet, crease, cell), FLOAT + 0.02))
      this.ghosts.add(ghost)
    }
    circle(this.good, meetings(sheet, crease))
    circle(this.bad, trouble(fold(sheet, crease)))
    this.drawRows(this.showsRows ? linedUp(sheet, crease) : [])
  }

  draw(bend: Bend, clock: number): void {
    const { sheet, crease } = bend
    if (!crease) return
    this.movers.forEach(({ cell, dot }, i) => this.drawWay(i * DOTS, turned(bend, cell, FLOAT), placeOf(landing(sheet, crease, cell), FLOAT), dot, clock))
    showMany(this.dots, this.movers.length * DOTS)
    for (const ring of [...this.good, ...this.bad]) ring.scale.setScalar(1 + 0.09 * Math.sin(clock * 7))
  }

  /** A line from star to star, just under them. */
  private drawRows(rows: [Cell, Cell][]): void {
    rows.forEach(([a, b], i) => {
      const [from, to] = [placeOf(a, FLOAT - 0.1), placeOf(b, FLOAT - 0.1)]
      const size = new Vector3(Math.abs(to.x - from.x) + THICK, Math.abs(to.y - from.y) + THICK, 1)
      this.rows.setMatrixAt(i, new Matrix4().compose(from.lerp(to, 0.5), NO_TURN, size))
    })
    showMany(this.rows, rows.length)
  }

  /** Dots that run in a low arc. */
  private drawWay(first: number, from: Vector3, to: Vector3, color: Color, clock: number): void {
    for (let i = 0; i < DOTS; i++) {
      const t = (i + ((clock * 1.4) % 1)) / DOTS
      const arc = Math.sin(t * Math.PI)
      const at = from.clone().lerp(to, t)
      at.z += arc * 0.5
      this.dots.setMatrixAt(first + i, new Matrix4().compose(at, NO_TURN, new Vector3().setScalar(arc * 1.2)))
      this.dots.setColorAt(first + i, color)
    }
  }
}

function rings(color: string): Mesh[] {
  const [shape, material] = [new RingGeometry(0.37, 0.46, 40), new MeshBasicMaterial({ color, transparent: true, depthWrite: false, toneMapped: false })]
  return Array.from({ length: MOST_RINGS }, () => new Mesh(shape, material))
}

/** Puts one ring around each of these squares, and hides the rest. */
function circle(rings: Mesh[], cells: Cell[]): void {
  rings.forEach((ring, i) => {
    ring.visible = i < cells.length
    if (ring.visible) ring.position.copy(placeOf(cells[i], FLOAT + 0.04))
  })
}
