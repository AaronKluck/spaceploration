import { Group, Plane, Vector3, type Mesh, type PerspectiveCamera, type Raycaster, type Scene } from 'three'
import type { SlingshotRules } from '../content/place'
import type { Sight } from '../content/places'
import { planet } from '../world/planets'
import { Dots } from './slingDots'
import { PLANET, STEP, type Flight, type Level, type Point, type Shot } from './slingGravity'
import type { Lesson } from './slingLevels'
import { LastThrow } from './slingMemory'
import type { Gate } from './slingModels'
import { glide, SlingPieces } from './slingPieces'
import { SlingProbe } from './slingProbe'
import type { Memory } from './slingRules'
import { frame } from './slingView'

const FLAT = new Plane(new Vector3(0, 0, 1), 0)

/** Shows the board: planet, moons, rings, probe and dotted paths. It knows nothing about the rules. */
export class SlingStage {
  readonly probe: SlingProbe
  private readonly board = new Group()
  private readonly ball: Mesh
  private readonly pieces: SlingPieces
  private readonly preview = new Dots('#ffffff', 0.075, 0.28, true)
  private readonly last = new LastThrow()
  /** Goes on until the next probe is ready. */
  private flight?: { stopAt?: number; onStop: () => void }
  private level!: Level
  private away = 1

  /** Call `setLevel` right away. */
  constructor(scene: Scene, place: Sight, rules: SlingshotRules) {
    const { group, ball } = planet(place.id)
    group.scale.setScalar(PLANET)
    this.ball = ball
    this.pieces = new SlingPieces(this.board, rules)
    this.probe = new SlingProbe(this.board)
    this.board.add(this.preview.mesh, this.last.group)
    scene.add(group, this.board, this.probe.puffs.mesh)
  }

  /** The spot on the board under his finger. */
  spot(ray: Raycaster): Point | undefined {
    const hit = ray.ray.intersectPlane(FLAT, new Vector3())
    return hit ? this.board.worldToLocal(hit) : undefined
  }

  /** Everything glides to its new place. The first time, it is there at once. */
  setLevel(level: Level, firstMoon: number, { onward = false }: Lesson, last?: Memory): void {
    const isFirst = !this.level
    this.level = level
    this.flight = undefined
    this.pieces.setLevel(level, firstMoon, onward)
    if (isFirst) this.settle(1)
    this.remember(last)
    this.rest()
  }

  /** Keeps his last throw at this gate on the screen. */
  remember(last?: Memory): void {
    this.last.show(this.level, last)
  }

  /** A new probe waits, pointing at the planet. */
  rest(): void {
    const { x, y } = this.level.from
    this.preview.hide()
    this.probe.rest(Math.atan2(-y, -x))
  }

  aim(shot: Shot, ahead: Point[]): void {
    this.probe.aim(shot)
    this.preview.show(ahead)
  }

  /** `onStop` is for when it goes through the blue ring, and `done` for the end. */
  launch(flight: Flight, shot: Shot, onStop: () => void, done: () => void): void {
    this.preview.hide()
    this.flight = { stopAt: flight.stopAt, onStop }
    this.probe.launch(flight, shot, done)
  }

  /** The probe goes through the gate, and on to whatever is there. */
  pass(): void {
    const { gate, destination } = this.pieces
    this.cheer(gate)
    if (destination) this.probe.leaveFor(destination)
    else this.probe.drift()
  }

  private cheer(ring: Gate): void {
    ring.cheer()
    this.probe.puffs.burst(this.board.localToWorld(ring.group.position.clone()), 40, 5, 0.32, ['#ffe27a', '#ffffff', '#8dffb0'], 1.2)
  }

  update(dt: number): void {
    this.probe.update(dt)
    if (this.flight) this.follow(this.flight)
    this.settle(1 - Math.exp(-5 * dt))
    this.pieces.update(dt)
    this.ball.rotation.y += dt * 0.12
  }

  /** Moons move while the probe flies, and the gate opens as soon as it is through the blue ring. */
  private follow({ stopAt, onStop }: { stopAt?: number; onStop: () => void }): void {
    const { step } = this.probe
    const { gate, stop } = this.pieces
    this.pieces.clock = step * STEP
    if (gate.open || stopAt === undefined || step < stopAt) return
    gate.open = true
    this.cheer(stop)
    onStop()
  }

  private settle(part: number): void {
    glide(this.probe.launcher.group, this.level.from, 0, 1, part)
    this.pieces.settle(part, this.away)
  }

  frame(camera: PerspectiveCamera): void {
    this.away = frame(camera, this.board)
    this.pieces.keepUpright(this.board.rotation.z)
  }
}
