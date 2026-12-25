import { CylinderGeometry, Group, MathUtils, SphereGeometry, Vector3, type Object3D } from 'three'
import { once } from '../core/once'
import { play } from '../core/sound'
import type { Puffs } from '../world/effects'
import { COLORS, drum, paint, solid } from '../world/paint'
import { parachute } from '../world/props'
import { landsAt, fall, type Course, type Spot } from './balloonCourse'
import type { BalloonView } from './balloonView'

/** Seconds to fall from one height to the next. */
const FALL = 0.6
const ORANGE = '#ff7a1a'

/** The little robot that he drops, its parachute, and the target on the ground. */
export class LittleRobot {
  readonly group = new Group()
  private readonly body = bodyModel()
  private readonly chute = parachute()
  private readonly target = targetModel()
  private course?: Course
  private way: Spot[] = []
  private age = 0
  private done?: () => void
  private isGood = false
  private readonly at = new Vector3()

  constructor(
    private readonly view: BalloonView,
    private readonly puffs: Puffs,
  ) {
    this.chute.scale.setScalar(0.3)
    this.chute.position.y = 0.16
    this.chute.traverse((o) => (o.castShadow = false))
    this.body.add(this.chute)
    this.group.add(this.target)
  }

  /** Hangs the little robot on whatever carries it, if this course has one. */
  lay(course: Course, carrier: Object3D): void {
    Object.assign(this, { course, way: [], age: 0, done: undefined })
    this.group.visible = this.body.visible = course.target !== undefined
    this.chute.visible = false
    this.body.rotation.set(0, 0, 0)
    this.body.scale.setScalar(1.5)
    this.body.position.set(0.62, 0.34, 0.15)
    carrier.add(this.body)
  }

  drop(from: Spot, done: () => void): void {
    const { course, view } = this
    this.way = [from, ...fall(course!, from), { col: landsAt(course!, from), row: this.ground }]
    this.isGood = landsAt(course!, from) === course!.target
    this.age = 0
    this.done = done
    this.group.add(this.body)
    this.body.scale.setScalar(view.size)
    this.chute.visible = true
    play('puff')
  }

  private get ground(): number {
    return (this.view.floor + 0.34 * this.view.size) / this.view.tall
  }

  update(dt: number, clock: number): void {
    if (this.course?.target === undefined) return
    this.placeTarget(this.course.target, clock)
    if (!this.way.length) return
    this.age += dt
    const last = this.way.length - 1
    this.fallTo(Math.min(last, this.age / FALL), clock)
    if (this.age < last * FALL) return
    if (this.done) this.land()
    this.rest(this.age - last * FALL)
  }

  /** `step` counts the spots on its way that it has passed, and the part of the next one. */
  private fallTo(step: number, clock: number): void {
    const i = Math.min(this.way.length - 2, Math.floor(step))
    const [a, b] = [this.way[i], this.way[i + 1]]
    this.view.at(MathUtils.lerp(a.col, b.col, step - i), MathUtils.lerp(a.row, b.row, step - i), this.body.position, 0.9)
    this.body.rotation.z = Math.sin(clock * 5) * 0.12
  }

  private land(): void {
    this.chute.visible = false
    this.puffs.burst(this.at.copy(this.body.position), 18, 2.4, 0.26, this.isGood ? ['#ffc21f', '#35d04f', '#ffffff'] : ['#c98a45', '#a06c3c'], 1)
    play(this.isGood ? 'sparkle' : 'boing')
    this.done!()
    this.done = undefined
  }

  /** On the target it hops for joy. Anywhere else, it lands on its head. */
  private rest(age: number): void {
    if (this.isGood) this.body.position.y += Math.abs(Math.sin(age * 5)) * 0.2 * this.view.size * Math.max(0, 1 - age / 3)
    else {
      this.body.rotation.z = Math.min(1, age * 3) * Math.PI + Math.sin(age * 12) * 0.25 * Math.exp(-age)
      this.body.position.y += Math.max(0, Math.sin(Math.min(1, age * 1.6) * Math.PI)) * 0.8 * this.view.size
    }
  }

  private placeTarget(col: number, clock: number): void {
    this.view.at(col, (this.view.floor + 0.16 * this.view.size) / this.view.tall, this.target.position, 0.7)
    this.target.scale.setScalar(this.view.size)
    const [pointer] = this.target.children
    pointer.position.y = 0.5 + Math.abs(Math.sin(clock * 2.6)) * 0.14
    pointer.visible = !this.way.length
  }
}

/** A round orange body with two big eyes, an antenna and three feet. */
function bodyModel(): Group {
  const black = '#1c1a22'
  const g = new Group().add(solid(once('bit-body', () => new SphereGeometry(0.17, 32, 24)), ORANGE))
  const eye = once('bit-eye', () => new SphereGeometry(0.055, 18, 14))
  const pupil = once('bit-pupil', () => new SphereGeometry(0.028, 14, 10))
  const foot = once('bit-foot', () => new SphereGeometry(0.045, 14, 10))
  for (const x of [-0.065, 0.065]) {
    const white = solid(eye, COLORS.white)
    white.position.set(x, 0.04, 0.14)
    const dark = solid(pupil, black)
    dark.position.set(x, 0.04, 0.185)
    g.add(white, dark)
  }
  for (const x of [-0.1, 0, 0.1]) {
    const f = solid(foot, black)
    f.position.set(x, -0.16, x ? 0.04 : 0.09)
    g.add(f)
  }
  return g
}

/** A round target, tipped toward us, with an arrow over it. */
function targetModel(): Group {
  const pointer = new Group().add(solid(once('bit-pointer', () => new CylinderGeometry(0.2, 0, 0.3, 32)), glowing(ORANGE)))
  const rings = [[0.42, ORANGE], [0.3, COLORS.white], [0.18, ORANGE], [0.07, COLORS.white]] as const
  const disc = new Group().add(...rings.map(([r, color], i) => solid(once(`bit-ring-${i}`, () => drum(r, 0, 0.05 + i * 0.012, 0.01)), color)))
  disc.rotation.x = 0.6
  return new Group().add(pointer, disc)
}

function glowing(color: string) {
  const m = paint(color).clone()
  m.emissive.set(color)
  m.emissiveIntensity = 0.4
  return m
}
