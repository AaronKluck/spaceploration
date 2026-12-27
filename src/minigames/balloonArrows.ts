import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, SphereGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { choices, COLS, fall, fly, landsAt, losesAtOnce, wayToTrouble, type Course, type Move, type Ride, type Spot } from './balloonCourse'
import { Marks } from './balloonMarks'
import type { BalloonView } from './balloonView'

const [ARROW, HINT, DANGER] = ['#1f5cf0', '#ffc21f', '#e8201a']
/** Where the little robot would land: right on the target, or not. */
const [GOOD, WRONG] = ['#35d04f', '#ffffff']
/** The same purple as in the counter. */
const GAS = '#7b3fe4'
/** Dots from one height to the next. */
const DOTS = 5

/** What the arrows are for. */
export interface Now {
  course: Course
  ride: Ride
  hint?: Move
  /** Red crosses show every way to lose with the next pick, not only the dark clouds. */
  warns: boolean
}

/**
 * The whole way he would fly for every height he can reach: up or down first, and then along with the wind. A red cross
 * shows where acid is in the way, and if it `warns`, every other way to lose, too. Small dots mark every step, and
 * bigger ones show how the little robot would fall.
 */
export class WindArrows {
  readonly group = new Group()
  private readonly steps = new Marks(new SphereGeometry(0.055, 14, 10), COLS * 6)
  private readonly shafts = new Marks(new CylinderGeometry(0.075, 0.075, 1, 18).rotateZ(-Math.PI / 2), 40)
  private readonly heads = new Marks(new ConeGeometry(0.25, 0.44, 32).rotateZ(-Math.PI / 2), 8)
  private readonly crosses = new Marks(cross(), 8)
  private readonly gas = new Marks(new SphereGeometry(0.14, 20, 14), 8)
  private readonly drops = new Marks(new SphereGeometry(0.08, 14, 10), DOTS * 6)
  private readonly at = new Vector3()
  private clock = 0
  /** 0 is hidden, 1 is all there. */
  private grown = 0

  constructor(private readonly view: BalloonView) {
    this.group.add(...this.all.map(({ mesh }) => mesh))
  }

  private get all(): Marks[] {
    return [this.steps, this.shafts, this.heads, this.crosses, this.gas, this.drops]
  }

  /** With nothing to pick now, only the small dots show. */
  update(dt: number, winds: number[], now?: Now): void {
    this.clock += dt
    this.grown = now ? Math.min(1, this.grown + dt * 3) : 0
    this.all.forEach((marks) => marks.clear())
    this.markSteps(winds)
    if (!now) return
    const { course, ride } = now
    for (const to of choices(course, ride)) {
      this.showWay(now, to)
      if (to !== ride.row) this.showGas(ride, to)
    }
    if (ride.loaded) this.showFall(course, ride)
  }

  private showWay({ course, ride, hint, warns }: Now, to: number): void {
    const hinted = to === hint
    const stretch = fly(course, ride, to)
    const isBad = warns ? losesAtOnce(course, ride, to) : stretch.ending === 'storm'
    const path = isBad ? wayToTrouble(course, ride, stretch) : stretch.path
    const size = this.view.size * (hinted ? 1.3 + 0.25 * Math.sin(this.clock * 7) : 1)
    const color = hinted ? HINT : ARROW
    let from: Spot = ride
    let turn = 0
    for (const spot of path.slice(0, Math.ceil(path.length * this.grown))) {
      turn = this.shaft(from, spot, size, isBad && spot.row === from.row ? DANGER : color, hinted)
      from = spot
    }
    if (isBad) this.showDanger(from)
    else this.heads.add(this.view.at(from.col, from.row, this.at, 0.9), { size, color, turn })
  }

  private showDanger({ col, row }: Spot): void {
    const size = this.view.size * (1 + 0.08 * Math.sin(this.clock * 6))
    this.crosses.add(this.view.at(col, row, this.at, 1.4), { size, color: DANGER })
  }

  /** One step of the way. Says which way it points. */
  private shaft(from: Spot, to: Spot, size: number, color: string, hinted: boolean): number {
    const up = to.row - from.row
    const turn = (up * Math.PI) / 2
    this.view.at((from.col + to.col) / 2, (from.row + to.row) / 2, this.at, hinted ? -0.4 : -0.6)
    // A bit longer, so that corners are closed.
    this.shafts.add(this.at, { size, color, long: (up ? this.view.tall : 1) + 0.15 * size, turn })
    return turn
  }

  /** One ball of gas for every step up or down. */
  private showGas({ col, row }: Ride, to: number): void {
    this.view.at(col, to - Math.sign(to - row) * 0.5, this.at, 1.2)
    this.gas.add(this.at, { size: this.grown * this.view.size, color: GAS })
  }

  /** Dots from the balloon down to the ground. */
  private showFall(course: Course, ride: Ride): void {
    const isGood = landsAt(course, ride) === course.target
    const size = this.view.size * this.grown * (isGood ? 1.4 + 0.3 * Math.sin(this.clock * 7) : 1)
    let from: Spot = ride
    const ground = { col: landsAt(course, ride), row: this.view.floor / this.view.tall }
    for (const to of [...fall(course, ride), ground]) {
      this.dotsBetween(from, to, { size, color: isGood ? GOOD : WRONG })
      from = to
    }
  }

  private dotsBetween(from: Spot, to: Spot, look: { size: number; color: string }): void {
    for (let i = 1; i <= DOTS; i++) {
      const t = i / DOTS
      this.drops.add(this.view.at(from.col + (to.col - from.col) * t, from.row + (to.row - from.row) * t, this.at, 0.8), look)
    }
  }

  /** A small dot on every step, so that he can count ahead. */
  private markSteps(winds: number[]): void {
    for (const [row, wind] of winds.entries()) {
      for (let col = 0; col < COLS; col++) {
        this.view.at(col, row, this.at, -0.9)
        this.steps.add(this.at, { size: this.view.size * (1 + 0.35 * Math.max(0, Math.sin(this.clock * wind * 1.6 - col * 1.6))), color: '#fff6dc' })
      }
    }
  }
}

const cross = () => mergeGeometries([-1, 1].map((way) => new BoxGeometry(0.72, 0.17, 0.12).rotateZ((way * Math.PI) / 4)))
