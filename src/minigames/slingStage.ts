import { Group, MathUtils, Mesh, MeshBasicMaterial, PerspectiveCamera, Plane, TorusGeometry, Vector3, type Raycaster, type Scene } from 'three'
import type { SlingshotRules } from '../content/place'
import type { Sight } from '../content/places'
import { planet } from '../world/planets'
import { Dots } from './slingDots'
import { PLANET, type Level, type Point, type Shot } from './slingGravity'
import { farWorld, Gate } from './slingModels'
import { pulledBack, SlingProbe } from './slingProbe'
import type { Memory } from './slingRules'
import { frame } from './slingView'

/** How far behind the board the next world is. */
const DEPTH = 7
/** Things that are not in this level shrink to this size. */
const GONE = 0.001
const FLAT = new Plane(new Vector3(0, 0, 1), 0)
const MISSED = '#ff9a2b'
const HIT = '#79e88f'

/** Glides something part of the way to its place and size. */
function glide(thing: Group, { x, y }: Point, z: number, size: number, part: number): void {
  thing.position.lerp(new Vector3(x, y, z), part)
  thing.scale.setScalar(MathUtils.lerp(thing.scale.x, size, part))
  thing.visible = thing.scale.x > 0.02
}

/** Shows the board: planet, moons, gate, probe and dotted paths. It knows nothing about the rules. */
export class SlingStage {
  readonly probe: SlingProbe
  private readonly board = new Group()
  private readonly ball: Mesh
  private readonly moons: Group[]
  private readonly gate = new Gate()
  private readonly far: Group
  private readonly preview = new Dots('#ffffff', 0.075, 0.28, true)
  private readonly trail = new Dots(MISSED, 0.055, 0.32, false, 0.85)
  /** Where he had pulled the probe to, the last time. */
  private readonly lastPull = new Mesh(new TorusGeometry(0.3, 0.035, 10, 40), new MeshBasicMaterial())
  /** Which moon comes first, so that each level shows other ones. */
  private firstMoon = 0
  private showFar = false
  private away = 1

  constructor(
    scene: Scene,
    place: Sight,
    { moons, onward }: SlingshotRules,
    private level: Level,
  ) {
    const { group, ball } = planet(place.id)
    group.scale.setScalar(PLANET)
    this.ball = ball
    this.moons = moons.map((id) => planet(id).group)
    this.far = farWorld(onward.ball, onward.ring)
    this.probe = new SlingProbe(this.board)
    this.board.add(this.gate.group, this.far, ...this.moons, this.preview.mesh, this.trail.mesh, this.lastPull)
    scene.add(group, this.board, this.probe.puffs.mesh)
    this.settle(1)
    this.remember()
    this.rest()
  }

  /** The spot on the board under his finger. */
  spot(ray: Raycaster): Point | undefined {
    const hit = ray.ray.intersectPlane(FLAT, new Vector3())
    return hit ? this.board.worldToLocal(hit) : undefined
  }

  /** Everything glides to its new place. */
  setLevel(level: Level, firstMoon: number, showFar: boolean): void {
    Object.assign(this, { level, firstMoon, showFar })
    this.rest()
  }

  /** Keeps the last path on the screen: orange for a miss, green for a hit. */
  remember(last?: Memory): void {
    this.lastPull.visible = !!last
    if (!last) return this.trail.hide()
    const color = last.flight.end === 'gate' ? HIT : MISSED
    this.trail.show(last.flight.path)
    this.trail.color(color)
    this.lastPull.material.color.set(color)
    const { x, y } = pulledBack(this.level.from, last.shot)
    this.lastPull.position.set(x, y, 0)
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

  hidePreview(): void {
    this.preview.hide()
  }

  /** The probe goes through the gate, and after the last one, on to the next world. */
  pass(): void {
    const { x, y } = this.level.gate
    this.gate.cheer()
    this.probe.puffs.burst(this.board.localToWorld(new Vector3(x, y, 0)), 40, 5, 0.32, ['#ffe27a', '#ffffff', '#8dffb0'], 1.2)
    if (this.showFar) this.probe.leaveFor(this.far.position)
    else this.probe.drift()
  }

  update(dt: number): void {
    this.settle(1 - Math.exp(-5 * dt))
    this.probe.update(dt)
    this.gate.update(dt)
    this.ball.rotation.y += dt * 0.12
  }

  /** Moves everything toward where it belongs. */
  private settle(part: number): void {
    const { from, gate, moons } = this.level
    glide(this.probe.launcher.group, from, 0, 1, part)
    glide(this.gate.group, gate, 0, gate.r, part)
    // Seen through the last gate, so it must be farther from the middle than the gate.
    const spread = 1 + DEPTH / this.away
    glide(this.far, { x: gate.x * spread, y: gate.y * spread }, -DEPTH, this.showFar ? 0.45 * spread : GONE, part)
    for (const [i, group] of this.moons.entries()) {
      const moon = moons[MathUtils.euclideanModulo(i - this.firstMoon, this.moons.length)]
      glide(group, moon ?? group.position, moon ? 0 : -3, moon?.r ?? GONE, part)
    }
  }

  frame(camera: PerspectiveCamera): void {
    this.away = frame(camera, this.board)
    // On a tall screen the board is turned, but worlds stay upright.
    for (const world of [this.far, ...this.moons]) world.rotation.z = -this.board.rotation.z
  }
}
