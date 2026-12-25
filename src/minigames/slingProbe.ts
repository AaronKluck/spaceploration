import { Group, MathUtils, Vector3 } from 'three'
import { Puffs } from '../world/effects'
import { STEP, type Flight, type Point, type Shot } from './slingGravity'
import { Launcher, probeModel, spark } from './slingModels'

/** How far back the band goes for the softest and the hardest throw. */
const PULL = { least: 0.35, most: 1.7 }
const CLOUDS = ['#f4e8cf', '#e0a878', '#ffffff']
/** Seconds between two puffs of smoke behind the probe. */
const PUFF_EVERY = 0.03
/** How fast the probe moves after its flight has ended. */
const DRIFT = 4

const pullOf = (power: number): number => PULL.least + (PULL.most - PULL.least) * power

/** Where the probe sits in the band when he pulls it back for this shot. */
export function pulledBack(from: Point, { angle, power }: Shot): Point {
  const pull = pullOf(power)
  return { x: from.x - Math.cos(angle) * pull, y: from.y - Math.sin(angle) * pull }
}

/** What the probe does once its flight has ended: how fast it moves, and how big it still is after some seconds. */
interface Ending {
  velocity: Vector3
  size: (age: number) => number
  /** It flies off toward here, and does not tumble. */
  toward?: Vector3
}

const tumble = (velocity: Vector3): Ending => ({ velocity, size: (age) => 1 - Math.max(0, age - 0.6) * 1.4 })

/** The launcher and its probe: waiting, flying, and whatever funny thing happens at the end. */
export class SlingProbe {
  readonly launcher = new Launcher()
  readonly probe = probeModel()
  readonly puffs = new Puffs(160)
  private readonly flame = spark()
  /** The shot he is aiming. Without one, the band is loose. */
  private shot?: Shot
  private flying?: { flight: Flight; done: () => void }
  private ending?: Ending
  /** Seconds since it was let go, and then since its flight ended. */
  private age = 0
  private smoke = 0

  constructor(private readonly board: Group) {
    this.probe.add(this.flame.group)
    board.add(this.launcher.group, this.probe)
  }

  /** A new probe waits in the loose band, pointing this way. */
  rest(angle: number): void {
    this.flying = this.ending = this.shot = undefined
    this.flame.power(0)
    this.resize(1)
    this.launcher.aim(angle, 0, 0)
    this.probe.rotation.set(0, 0, angle)
  }

  aim(shot: Shot): void {
    this.shot = shot
    this.launcher.aim(shot.angle, pullOf(shot.power), shot.power)
    this.probe.rotation.set(0, 0, shot.angle)
  }

  launch(flight: Flight, { angle, power }: Shot, done: () => void): void {
    this.launcher.aim(angle, 0, power)
    this.flying = { flight, done }
    this.age = 0
  }

  /** How many steps of its flight it has done. */
  get step(): number {
    return this.flying ? Math.min(this.age / STEP, this.flying.flight.path.length - 1) : 0
  }

  // ---------- Endings ----------

  drift(): void {
    this.end(tumble(this.lastWay()))
  }

  /** Off into the distance, toward the next world. */
  leaveFor(toward: Vector3): void {
    this.end({ velocity: this.lastWay(), size: (age) => 1 - age / 1.7, toward })
  }

  bonk(): void {
    this.puffs.burst(this.inScene(), 18, 3, 0.35, ['#ffffff', '#ffd23e', '#b9c4d4'], 0.8)
    this.end(tumble(this.lastWay().multiplyScalar(-0.45)))
  }

  /** Sinks into the clouds with a big splash. The planet is in the middle of the scene. */
  splash(): void {
    const at = this.inScene()
    const out = at.clone().normalize()
    const v = new Vector3()
    for (let i = 0; i < 46; i++) {
      v.randomDirection().multiplyScalar(1.5).addScaledVector(out, 0.4 + Math.random() * 1.9)
      v.z = Math.abs(v.z)
      this.puffs.add(at, v, 0.3 + Math.random() * 0.45, 0.8 + Math.random() * 0.8, CLOUDS[i % CLOUDS.length])
    }
    this.end({ velocity: this.lastWay().multiplyScalar(0.05), size: (age) => 1 - age * 1.6 })
  }

  private end(ending: Ending): void {
    this.ending = ending
    this.age = 0
  }

  /** The way it was flying at the end. The last step can be a short one, so only its direction counts. */
  private lastWay(): Vector3 {
    const [a, b] = this.flying!.flight.path.slice(-2)
    return new Vector3(b.x - a.x, b.y - a.y, 0).setLength(DRIFT)
  }

  private inScene = (): Vector3 => this.board.localToWorld(this.probe.position.clone())

  // ---------- Every frame ----------

  update(dt: number): void {
    this.age += dt
    this.puffs.update(dt)
    if (this.ending) this.finish(this.ending, dt)
    else if (this.flying) this.fly(this.flying, dt)
    else this.wait()
  }

  /** Stays in the band, also while the launcher is on its way to a new place. */
  private wait(): void {
    const { position } = this.launcher.group
    const { x, y } = this.shot ? pulledBack(position, this.shot) : position
    this.probe.position.set(x, y, 0)
  }

  private fly({ flight: { path }, done }: { flight: Flight; done: () => void }, dt: number): void {
    const { step } = this
    const i = Math.min(Math.floor(step), path.length - 2)
    const [a, b] = [path[i], path[i + 1]]
    this.probe.position.set(MathUtils.lerp(a.x, b.x, step - i), MathUtils.lerp(a.y, b.y, step - i), 0)
    this.probe.rotation.set(0, 0, Math.atan2(b.y - a.y, b.x - a.x))
    this.flame.power(Math.max(0, 1 - this.age * 1.4))
    this.leaveSmoke(dt)
    if (step === path.length - 1) done()
  }

  private leaveSmoke(dt: number): void {
    this.smoke += dt
    if (this.smoke < PUFF_EVERY) return
    this.smoke = 0
    this.puffs.add(this.inScene(), new Vector3(), 0.16, 0.9, '#bfe6ff')
  }

  private finish({ velocity, size, toward }: Ending, dt: number): void {
    this.probe.position.addScaledVector(velocity, dt)
    if (toward) this.probe.position.lerp(toward, 1 - Math.exp(-1.6 * dt))
    else this.probe.rotation.z += dt * 9
    this.resize(size(this.age))
  }

  private resize(size: number): void {
    this.probe.scale.setScalar(Math.max(0.001, size))
    this.probe.visible = size > 0.01
  }
}
