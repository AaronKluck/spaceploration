import { Group, MathUtils, type Scene } from 'three'
import type { BalloonRules, Place } from '../content/place'
import { play } from '../core/sound'
import { Puffs } from '../world/effects'
import { WindArrows, type Now } from './balloonArrows'
import { COLS, TOO_HOT, type Course, type Ending, type Spot } from './balloonCourse'
import { liftOff } from './balloonEnds'
import { BalloonFlyer } from './balloonFlyer'
import { BalloonItems } from './balloonItems'
import { LittleRobot } from './balloonProbe'
import { BalloonSky } from './balloonSky'
import type { BalloonView } from './balloonView'

/** Seconds to slide on to the next part of the ride, and how far that is. */
const SLIDE = 2.4
const FAR = COLS + 2

/** Everything he sees: the sky, the balloon, what is in the air, and the arrows. */
export class BalloonStage {
  private readonly puffs = new Puffs(140)
  private readonly sky: BalloonSky
  private readonly flyer: BalloonFlyer
  private readonly arrows: WindArrows
  readonly robot: LittleRobot
  private readonly items: BalloonItems
  /** What is sliding out of sight on the left. */
  private readonly old = new Group()
  private clock = 0
  /** Seconds of sliding left, and how far the ground has slid before. */
  private slide = 0
  private shift = 0
  private start = 0

  constructor(
    scene: Scene,
    private readonly view: BalloonView,
    { id, world }: Place,
    rules: BalloonRules,
  ) {
    this.items = new BalloonItems(view, rules.air)
    this.sky = new BalloonSky(scene, id, world, rules)
    this.flyer = new BalloonFlyer(scene, view, this.puffs, world)
    this.arrows = new WindArrows(view)
    this.robot = new LittleRobot(view, this.puffs)
    scene.add(this.items.group, this.old, this.arrows.group, this.puffs.mesh)
  }

  /** Puts out a new course, with the balloon at the start. */
  lay(course: Course): void {
    this.items.lay(course)
    this.robot.lay(course, this.flyer.load)
    this.items.group.add(this.robot.group)
    this.flyer.reset()
    this.start = course.from
    Object.assign(this.flyer.spot, { col: course.from, row: course.start })
  }

  /** The same, but it blows in from the right while he flies on. */
  slideTo(course: Course): void {
    this.old.add(...this.items.group.children)
    this.lay(course)
    this.slide = SLIDE
    this.slideOn(0)
  }

  get sliding(): boolean {
    return this.slide > 0
  }

  follow(path: Spot[], arrive: (spot: Spot) => void, done: () => void): void {
    this.flyer.follow(path, arrive, done)
  }

  collect(index: number): void {
    const { at, color } = this.items.collect(index)
    play('sparkle')
    this.puffs.burst(at, 16, 2.6, 0.24, ['#7fe9ff', '#ffffff', color], 1)
  }

  finish(how: Ending): void {
    this.flyer.finish(how, how === 'home' && this.items.hasShip)
  }

  /** `now` is what he can pick from, if he can. */
  update(dt: number, winds: number[], heat: number, now?: Now): void {
    this.clock += dt
    this.slideOn(dt)
    this.flyer.update(dt, heat / TOO_HOT)
    this.robot.update(dt, this.clock)
    const { end } = this.flyer
    this.items.update(this.clock, end?.how === 'home' ? liftOff(end.age) : 0)
    this.arrows.update(dt, winds, now)
    this.puffs.update(dt)
  }

  private slideOn(dt: number): void {
    const slid = this.sliding
    this.slide = Math.max(0, this.slide - dt)
    const left = MathUtils.smoothstep(this.slide, 0, SLIDE)
    if (slid) this.flyer.spot.col = MathUtils.lerp(this.start, COLS, left)
    this.items.group.position.x = left * FAR
    this.old.position.x = (left - 1) * FAR
    if (slid && !this.sliding) {
      this.shift += FAR
      this.old.clear()
    }
    this.sky.update(dt, this.view, this.shift + (this.sliding ? (1 - left) * FAR : 0))
  }
}
