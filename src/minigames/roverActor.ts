import { DoubleSide, MathUtils, Mesh, MeshBasicMaterial, Shape, ShapeGeometry, Vector2, type Group, type Object3D, type Scene, type Vector3 } from 'three'
import { once } from '../core/once'
import { rumble } from '../core/sound'
import { rover } from '../world/rover'
import { RoverBody } from './roverBody'
import { ENDINGS } from './roverEndings'
import type { Drive, Pose, Step, Trip } from './roverRules'
import { angleOf, HELP, isFlat, pointer } from './roverStage'

/** Seconds for each move. */
const TURN = 0.5
const FORWARD = 0.6
const CLIMB = 0.95
/** Seconds until he hears what went wrong. */
const OOPS = 0.6
/** Seconds to drop back onto the start. */
const RETURN = 0.7
const WHEELS = 11
/** The ghost, when a move goes wrong. It is the red of that move in the panel. */
const BAD = '#e02a1b'

/** Told while the rover drives. */
interface Report {
  /** It starts a move. */
  start(i: number, step: Step): void
  /** It finished a move. */
  done(step: Step): void
  /** Time to say what went wrong. */
  oops(): void
  /** Everything is over. */
  end(): void
}

interface Playing extends Report {
  drive: Drive
  /** Which step it is doing. After the last good one, the ending plays. */
  at: number
  age: number
}

/** Acts out a drive on the map. It has no say in how it ends. */
export class RoverActor {
  private readonly body: RoverBody
  private readonly arrow = pointer()
  private readonly glass = new MeshBasicMaterial({ transparent: true, depthWrite: false })
  private readonly ghost: Group
  private readonly ghostArrow = arrowOnTop()
  private playing?: Playing
  /** Seconds since it came back to the start. */
  private back = 0

  /** `solar` is a rover that runs on sunlight. */
  constructor(scene: Scene, soil: string, solar: boolean) {
    this.body = new RoverBody(scene, soil, solar)
    this.ghost = makeGhost(solar, this.glass)
    this.ghost.add(this.ghostArrow)
    scene.add(this.arrow, this.ghost)
  }

  /** Waits at the start of the map. */
  reset(trip: Trip): void {
    this.body.trip = trip
    this.playing = undefined
    this.back = 0
  }

  /** Shows where the plan ends up, or nothing. It is red if the next move goes wrong. The arrow makes it easy to see which way it faces. */
  showGhost(pose?: Pose, bad = false, withArrow = false): void {
    this.ghost.visible = !!pose
    this.ghostArrow.visible = withArrow
    this.glass.color.set(bad ? BAD : HELP)
    this.glass.opacity = bad ? 0.6 : 0.4
    if (!pose) return
    this.ghost.position.copy(this.body.spotOf(pose))
    this.ghost.rotation.y = angleOf(pose)
  }

  /** The plan arrives by radio. */
  listen = (): void => this.body.listen()

  glitter = (at: Vector3, color: string): void => this.body.glitter(at, color)

  soakUpSun = (): void => this.body.soakUpSun()

  drive(drive: Drive, report: Report): void {
    this.playing = { ...report, drive, at: -1, age: 0 }
    this.next(this.playing)
  }

  /** True while its shadow is changing. */
  get moving(): boolean {
    return !!this.playing || this.back < RETURN + 0.1
  }

  /** From 0 to 1 while it falls over the edge on our side, which could be off the screen. */
  get overFront(): number {
    const last = this.playing?.drive.steps[this.playing.at]
    if (last?.mishap !== 'fell' || last.from.facing !== 2) return 0
    return MathUtils.smoothstep(this.playing!.age, 0.2, 0.8)
  }

  update(dt: number): void {
    this.body.puffs.update(dt)
    this.arrow.visible = !this.playing && this.back > RETURN
    if (this.playing) this.act(this.playing, dt)
    else this.wait(dt)
  }

  /** After a mishap it drops in from above. Then it looks around, and an arrow shows which way it will go. */
  private wait(dt: number): void {
    this.back += dt
    this.body.stand(this.body.trip.start)
    if (this.back < RETURN) return this.body.dropIn(this.back / RETURN)
    this.body.head.rotation.y = Math.sin(this.back * 1.1) * 0.3
    this.arrow.position.copy(this.body.ahead(0.74 + Math.sin(this.back * 4) * 0.05))
    this.arrow.position.y = this.body.look.position.y + 0.05
    this.arrow.rotation.y = this.body.look.rotation.y
  }

  private act(p: Playing, dt: number): void {
    const before = p.age
    p.age += dt
    const step = p.drive.steps[p.at]
    if (step && !step.mishap) this.move(p, step, dt)
    else this.finish(p, before, dt)
  }

  private move(p: Playing, step: Step, dt: number): void {
    const t = Math.min(1, p.age / this.secondsFor(step))
    this.body.between(step.from, step.to, MathUtils.smoothstep(t, 0, 1))
    this.body.bounce(Math.abs(Math.sin(t * Math.PI * 3)) * 0.02)
    this.roll(step, dt)
    if (t < 1) return
    p.done(step)
    this.next(p)
  }

  private roll({ from, to }: Step, dt: number): void {
    const turn = (to.facing - from.facing + 4) % 4
    if (turn) return this.body.spin(turn === 1 ? WHEELS : -WHEELS, dt, turn === 1 ? -WHEELS : WHEELS)
    this.body.spin(WHEELS, dt)
    if (Math.random() > dt * 22) return
    const behind = this.body.ahead(-0.35)
    this.body.kickUpDust(behind.setY(behind.y + 0.08), 1, 0.5, 0.28)
  }

  private secondsFor({ from, to }: Step): number {
    if (from.facing !== to.facing) return TURN
    return isFlat(this.body.trip, from, to) ? FORWARD : CLIMB
  }

  private next(p: Playing): void {
    p.at++
    p.age = 0
    const step = p.drive.steps[p.at]
    if (step) p.start(p.at, step)
    rumble(step && !step.mishap ? 0.12 : 0)
  }

  /** Plays the ending. After a win it stays where it is, until the next map. */
  private finish(p: Playing, before: number, dt: number): void {
    const { ending, steps } = p.drive
    const { show, seconds } = ENDINGS[ending]
    const now = (at: number) => before <= at && p.age > at
    show({ body: this.body, step: steps.at(-1)!, age: p.age, dt, now })
    if (ending !== 'won' && now(OOPS)) p.oops()
    if (!now(seconds)) return
    if (ending !== 'won') this.playing = undefined
    p.end()
  }
}

/** A see-through copy for showing where the plan leads. */
function makeGhost(solar: boolean, glass: MeshBasicMaterial): Group {
  const { group } = rover(solar)
  group.traverse((o: Object3D) => {
    if (!(o instanceof Mesh)) return
    o.material = glass
    o.castShadow = o.receiveShadow = false
  })
  group.visible = false
  return group
}

/** An arrow above the ghost's back. Nothing can hide it: not a rock, and not the real rover on the same square. */
function arrowOnTop(): Mesh {
  const arrow = new Mesh(
    once('rover-ghost-arrow', arrowShape),
    once('rover-ghost-arrow-paint', () => new MeshBasicMaterial({ color: '#1663ff', side: DoubleSide, transparent: true, depthTest: false })),
  )
  arrow.position.y = 0.45
  arrow.renderOrder = 3
  return arrow
}

function arrowShape(): ShapeGeometry {
  const corners = [[0, 0.29], [0.24, 0.03], [0.1, 0.03], [0.1, -0.24], [-0.1, -0.24], [-0.1, 0.03], [-0.24, 0.03]]
  return new ShapeGeometry(new Shape(corners.map(([x, y]) => new Vector2(x, y)))).rotateX(Math.PI / 2)
}
