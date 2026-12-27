import { Group, MathUtils, Plane, Vector3, type Raycaster, type Scene } from 'three'
import { FLOAT, placeOf, type Bend } from './foldBend'
import { FoldLines } from './foldLines'
import { FoldPreview } from './foldPreview'
import { creasesOf, type Cell, type Crease, type Sheet } from './foldRules'
import { FoldThings } from './foldThings'
import { FoldTiles } from './foldTiles'

const FRONT = new Plane(new Vector3(0, 0, 1), 0)
/** How far the smaller part lifts to show that it is the one that flips. */
const LIFTED = 0.5

/** A part of the sheet that turns all the way over, or back. */
interface Move {
  from: number
  to: number
  seconds: number
  age: number
  end: () => void
}

/** Shows the sheet of space, and what a fold would do. It does not decide anything. */
export class FoldStage {
  /** The middle of what is left of the sheet is always at 0, 0. */
  readonly board = new Group()
  private readonly tiles = new FoldTiles()
  private readonly lines = new FoldLines()
  private readonly things = new FoldThings()
  private readonly preview: FoldPreview
  private readonly bend: Bend = { sheet: { left: 0, right: 0, top: 0, bottom: 0, stars: [], holes: [] }, angle: 0 }
  private move?: Move
  private isOpen = true
  private clock = 0

  /** `showsRows`: a green line shows when stars line up. */
  constructor(scene: Scene, showsRows: boolean) {
    this.preview = new FoldPreview(showsRows)
    this.board.add(this.tiles.mesh, this.lines.group, this.things.group, this.preview.group)
    scene.add(this.board)
  }

  /** Shows this sheet, lying flat. `grow` makes it pop up, for a new map. */
  lay(sheet: Sheet, grow = false): void {
    Object.assign(this.bend, { sheet, crease: undefined, angle: 0 })
    this.lines.hint = this.move = undefined
    this.things.lay(sheet)
    this.preview.plan(this.bend)
    if (grow) this.board.scale.setScalar(0.001)
    this.center(1)
  }

  /** Shows what this fold would do: the smaller part lifts, and ghosts show where everything on it lands. */
  choose(crease?: Crease): void {
    this.bend.crease = crease
    this.preview.plan(this.bend)
  }

  /** Marks the line to start with. */
  glow(crease?: Crease): void {
    this.lines.hint = crease
  }

  /** The lines only show, and can only be pressed, while it is his turn. */
  set open(open: boolean) {
    this.isOpen = open
    if (!open) this.choose()
  }

  /** Flips the smaller part over. */
  flip(crease: Crease, end: () => void): void {
    this.bend.crease = crease
    this.move = { from: this.bend.angle, to: Math.PI, seconds: 0.75, age: 0, end }
  }

  /** Unfolds the last fold again. `before` is the sheet as it was. */
  unflip(before: Sheet, crease: Crease, end: () => void): void {
    this.lay(before)
    Object.assign(this.bend, { crease, angle: Math.PI })
    const flat = () => {
      this.choose()
      end()
    }
    this.move = { from: Math.PI, to: 0, seconds: 0.3, age: 0, end: flat }
  }

  /** Stars in these squares spin away into the dark. */
  swallow(cells: Cell[]): void {
    this.things.swallow(cells)
  }

  get isMoving(): boolean {
    return !!this.move
  }

  /** Where this square is in the scene, for sparkles. */
  spotOf(cell: Cell): Vector3 {
    return this.board.localToWorld(placeOf(cell, FLOAT))
  }

  /** The line closest to where he pressed, on the sheet or on one of the round knobs beside it. */
  tapped(ray: Raycaster): Crease | undefined {
    const at = ray.ray.intersectPlane(FRONT, new Vector3())
    if (!at || !this.isOpen) return undefined
    const { x, y } = this.board.worldToLocal(at)
    return closestLine(this.bend.sheet, x, -y)
  }

  update(dt: number): void {
    this.clock += dt
    this.board.scale.setScalar(MathUtils.damp(this.board.scale.x, 1, 7, dt))
    this.center(1 - Math.exp(-5 * dt))
    this.turn(dt)
    this.lines.group.visible = this.isOpen
    this.preview.group.visible = !!this.bend.crease && !this.move
    this.tiles.draw(this.bend)
    this.lines.draw(this.bend, this.clock)
    this.things.draw(this.bend, this.clock, dt)
    this.preview.draw(this.bend, this.clock)
  }

  /** The middle of what is left slides to the middle of the screen. */
  private center(share: number): void {
    const { left, right, top, bottom } = this.bend.sheet
    const { position, scale } = this.board
    position.lerp(new Vector3(-(left + right) / 2, (top + bottom) / 2, 0).multiplyScalar(scale.x), share)
  }

  private turn(dt: number): void {
    const { move, bend } = this
    if (!move) {
      bend.angle = MathUtils.damp(bend.angle, bend.crease ? LIFTED + Math.sin(this.clock * 2.5) * 0.05 : 0, 9, dt)
      return
    }
    move.age += dt
    bend.angle = MathUtils.lerp(move.from, move.to, MathUtils.smoothstep(move.age / move.seconds, 0, 1))
    if (move.age < move.seconds) return
    this.move = undefined
    move.end()
  }
}

/** Above the sheet are the knobs of the lines that go down, and beside it those of the others. */
function closestLine(sheet: Sheet, col: number, row: number): Crease | undefined {
  const { left, right, top, bottom } = sheet
  if (col < left - 1.1 || col > right + 0.6 || row < top - 1.1 || row > bottom + 0.6) return undefined
  const [isAbove, isBeside] = [row < top - 0.05, col < left - 0.05]
  const near = creasesOf(sheet).filter(({ along }) => isAbove === isBeside || along === (isAbove ? 'col' : 'row'))
  const far = ({ along, at }: Crease) => Math.abs((along === 'col' ? col : row) - at)
  return near.sort((a, b) => far(a) - far(b))[0]
}
