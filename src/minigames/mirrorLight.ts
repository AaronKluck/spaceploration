import { Group, MathUtils, type Scene } from 'three'
import { litBy, type Board, type Path, type Spot } from './mirrorBoard'
import { Beam } from './mirrorBeam'
import { corners, MAST_Z, placeOf } from './mirrorPlaces'
import { DISH, LAMP, openShutter, SUN, sunCatcher } from './mirrorScenery'

/** Squares per second. Slow enough to follow with his eyes. */
const SPEED = 7

/** What happens when the bright light gets somewhere. */
export interface Touch {
  mirror(spot: Spot): void
  ice(spot: Spot): void
  rock(spot: Spot): void
  end(): void
}

/** All the light in the crater: from the Sun to the Sun catcher, the thin light that shows the way, and the bright flash. */
export class MirrorLight {
  private readonly sunlight = new Beam({ color: '#ffc95a', wide: 0.6, bright: 0.75 })
  private readonly thin = new Beam({ color: '#ffd98a', wide: 0.2, bright: 0.75, dashed: true })
  private readonly flash = new Beam({ color: '#ffcf5e', wide: 0.5, bright: 1.9 })
  /** The flash also lights up the floor under it. */
  private readonly spill = new Beam({ color: '#ff9d2e', wide: 1.9, bright: 0.4 })
  private readonly catcher = sunCatcher()
  /** What the light still has to touch, nearest first. */
  private ahead: { at: number; act: () => void }[] = []
  private reach = 0
  private open = 0
  isOn = false

  constructor(scene: Scene) {
    scene.add(this.catcher.body, this.sunlight.mesh, this.thin.mesh, this.spill.mesh, this.flash.mesh)
  }

  /** Where the Sun catcher stands. */
  get from(): Group['position'] {
    return this.catcher.body.position
  }

  comeInAt(column: number): void {
    this.isOn = false
    this.from.set(placeOf(column).x, 0, MAST_Z)
    const dish = DISH.clone().add(this.from)
    this.sunlight.follow([SUN.clone().setLength(16).add(dish), dish, LAMP.clone().add(this.from)], 0.1)
  }

  /** Shows the way with the thin light. */
  showWay(board: Board, path: Path, isWhole: boolean): void {
    this.thin.follow(corners(board, path, isWhole), isWhole ? 0.6 : 0.3)
  }

  /** Opens the shutter. The light tells `touch` about everything it gets to. */
  send(board: Board, path: Path, touch: Touch): void {
    const points = corners(board, path, true)
    this.flash.follow(points)
    this.spill.follow(points.map((p) => p.clone().setY(0.04)), 0.8)
    this.isOn = true
    this.reach = 0
    const toFirst = placeOf(board.entry).z - points[0].z
    this.ahead = [
      ...path.bounces.map((i) => ({ at: toFirst + i, act: () => touch.mirror(path.spots[i]) })),
      ...litBy(board, path).map((spot) => ({ at: toFirst + path.spots.indexOf(spot), act: () => touch.ice(spot) })),
      { at: this.flash.long, act: () => path.rock !== undefined && touch.rock(path.rock) },
      { at: this.flash.long, act: () => touch.end() },
    ].sort((a, b) => a.at - b.at)
  }

  close(): void {
    this.isOn = false
  }

  update(dt: number): void {
    this.open = MathUtils.damp(this.open, this.isOn ? 1 : 0, 10, dt)
    openShutter(this.catcher.shutter, this.open)
    if (this.isOn && this.open > 0.6) this.reach += dt * SPEED
    this.flash.reach = this.spill.reach = this.reach
    this.flash.power = this.spill.power = this.open
    this.thin.power = this.isOn ? 0 : 1
    while (this.ahead[0]?.at <= this.reach) this.ahead.shift()!.act()
  }
}
