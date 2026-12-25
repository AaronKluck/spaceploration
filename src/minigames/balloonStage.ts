import { Group, MathUtils, type Object3D, type Scene } from 'three'
import type { BalloonRules, Place } from '../content/place'
import { play } from '../core/sound'
import { Puffs } from '../world/effects'
import { WindArrows } from './balloonArrows'
import { COLS, TOO_HOT, type Course, type Ending, type Ride, type Spot } from './balloonCourse'
import { liftOff } from './balloonEnds'
import { BalloonFlyer } from './balloonFlyer'
import { drip, sampleModel, shipModel, stormModel } from './balloonProps'
import { BalloonSky } from './balloonSky'
import type { BalloonView } from './balloonView'

/** Seconds to slide on to the next part of the ride, and how far that is. */
const SLIDE = 2.4
const FAR = COLS + 2

interface Thing {
  model: Object3D
  spot: Spot
}

/** Everything he sees: the sky, the balloon, what is in the air, and the arrows. */
export class BalloonStage {
  private readonly puffs = new Puffs(140)
  private readonly sky: BalloonSky
  private readonly flyer: BalloonFlyer
  private readonly arrows = new WindArrows()
  private samples: Thing[] = []
  private storms: Thing[] = []
  private ship?: Thing
  private readonly items = new Group()
  /** What is sliding out of sight on the left. */
  private readonly old = new Group()
  private clock = 0
  /** Seconds of sliding left, and how far the ground has slid before. */
  private slide = 0
  private shift = 0

  constructor(
    scene: Scene,
    private readonly view: BalloonView,
    { id, world }: Place,
    private readonly rules: BalloonRules,
  ) {
    this.sky = new BalloonSky(scene, id, world, rules)
    this.flyer = new BalloonFlyer(scene, view, this.puffs, world)
    scene.add(this.items, this.old, this.arrows.group, this.puffs.mesh)
  }

  /** Puts out a new course, with the balloon at the start. */
  lay(course: Course): void {
    this.items.clear()
    this.samples = course.samples.map((s) => this.put(sampleModel(this.rules.air[s.row]), s))
    this.storms = course.storms.map((s) => this.put(stormModel(), s))
    this.ship = course.ship && this.put(shipModel(), course.ship)
    this.flyer.reset()
    Object.assign(this.flyer.spot, { col: 0, row: course.start })
  }

  /** The same, but it blows in from the right while he flies on. */
  slideTo(course: Course): void {
    this.old.add(...this.items.children)
    this.lay(course)
    this.slide = SLIDE
    this.slideOn(0)
  }

  private put(model: Object3D, spot: Spot): Thing {
    this.items.add(model)
    return { model, spot }
  }

  get sliding(): boolean {
    return this.slide > 0
  }

  follow(path: Spot[], arrive: (spot: Spot) => void, done: () => void): void {
    this.flyer.follow(path, arrive, done)
  }

  collect(index: number): void {
    const { model, spot } = this.samples[index]
    model.visible = false
    play('sparkle')
    this.puffs.burst(this.view.at(spot.col, spot.row), 16, 2.6, 0.24, ['#7fe9ff', '#ffffff', this.rules.air[spot.row]], 1)
  }

  finish(how: Ending): void {
    this.flyer.finish(how, how === 'home' && !!this.ship)
  }

  /** Shows the arrows only while there is something to pick. */
  update(dt: number, course: Course, ride: Ride, canPick: boolean, hint?: number): void {
    this.clock += dt
    this.slideOn(dt)
    this.flyer.update(dt, ride.heat / TOO_HOT)
    this.placeSamples()
    this.placeStorms()
    this.placeShip()
    this.arrows.update(dt, this.clock, this.view, course, canPick ? ride : undefined, hint)
    this.puffs.update(dt)
  }

  private slideOn(dt: number): void {
    const slid = this.sliding
    this.slide = Math.max(0, this.slide - dt)
    const left = MathUtils.smoothstep(this.slide, 0, SLIDE)
    if (slid) this.flyer.spot.col = left * COLS
    this.items.position.x = left * FAR
    this.old.position.x = (left - 1) * FAR
    if (slid && !this.sliding) {
      this.shift += FAR
      this.old.clear()
    }
    this.sky.update(dt, this.view, this.shift + (this.sliding ? (1 - left) * FAR : 0))
  }

  private placeSamples(): void {
    for (const { model, spot } of this.samples) {
      this.view.at(spot.col, spot.row, model.position)
      model.scale.setScalar(this.view.size * (1 + 0.05 * Math.sin(this.clock * 3 + spot.col)))
      model.rotation.y = Math.sin(this.clock * 1.3 + spot.col) * 0.5
    }
  }

  private placeStorms(): void {
    for (const { model, spot } of this.storms) {
      this.view.at(spot.col, spot.row, model.position)
      model.position.x += Math.sin(this.clock * 0.9 + spot.col) * 0.04
      model.scale.setScalar(this.view.size * 1.12)
      drip(model, this.clock)
    }
  }

  private placeShip(): void {
    if (!this.ship) return
    const { model, spot } = this.ship
    this.view.at(spot.col, spot.row, model.position)
    model.scale.setScalar(this.view.size * 1.05)
    model.rotation.z = Math.sin(this.clock * 1.1) * 0.04
    const { end } = this.flyer
    if (end?.how === 'home') model.position.y += liftOff(end.age)
  }
}
