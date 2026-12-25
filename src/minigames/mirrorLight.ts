import { Group, MathUtils, type Scene } from 'three'
import type { Board, Light, Path, Spot } from './mirrorBoard'
import { Beam, Beams, type Stretch } from './mirrorBeam'
import { corners, isFromSun, MAST_Z, placeOf } from './mirrorPlaces'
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

interface Moment {
  at: number
  act: () => void
}

/** From the shutter to the middle of the first square. */
const TO_FIRST = placeOf(0).z - (MAST_Z + 0.25)
const stretches = (board: Board, light: Light): Stretch[] =>
  light.map((path) => ({ points: corners(board, path), start: isFromSun(path) ? 0 : TO_FIRST + path.before.steps }))

/** Everything one beam gets to on its way. */
function touches(board: Board, { spots, bounces, before, rock }: Path, touch: Touch): Moment[] {
  const first = TO_FIRST + before.steps
  const onTheWay = spots.flatMap((spot, i) => {
    if (board.ice.has(spot)) return [{ at: first + i, act: () => touch.ice(spot) }]
    return bounces.includes(i) ? [{ at: first + i, act: () => touch.mirror(spot) }] : []
  })
  return rock === undefined ? onTheWay : [...onTheWay, { at: first + spots.length - 0.4, act: () => touch.rock(rock) }]
}

/** All the light in the crater: from the Sun to the Sun catcher, the thin light that shows the way, and the bright flash. */
export class MirrorLight {
  private readonly sunlight = new Beam({ color: '#ffc95a', wide: 0.6, bright: 0.75 })
  private readonly thin = new Beams({ color: '#ffd98a', wide: 0.2, bright: 0.75, dashed: true })
  private readonly flash = new Beams({ color: '#ffcf5e', wide: 0.5, bright: 1.9 })
  /** The flash also lights up the floor under it. */
  private readonly spill = new Beams({ color: '#ff9d2e', wide: 1.9, bright: 0.4 })
  private readonly catcher = sunCatcher()
  /** What the light still has to touch, nearest first. */
  private ahead: Moment[] = []
  private reach = 0
  private open = 0
  isOn = false

  constructor(scene: Scene) {
    scene.add(this.catcher.body, this.sunlight.mesh, this.thin.group, this.spill.group, this.flash.group)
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
  showWay(board: Board, light: Light): void {
    this.thin.follow(stretches(board, light))
  }

  /** Opens the shutter. The light tells `touch` about everything it gets to. */
  send(board: Board, light: Light, touch: Touch): void {
    const beams = stretches(board, light)
    this.flash.follow(beams)
    this.spill.follow(beams.map(({ points, start }) => ({ points: points.map((p) => p.clone().setY(0.04)), start })), 0.8)
    this.isOn = true
    this.reach = 0
    const all = light.flatMap((path) => touches(board, path, touch))
    this.ahead = [...all, { at: this.flash.long, act: () => touch.end() }].sort((a, b) => a.at - b.at)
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
