import { Group, MathUtils, Vector3, type Mesh, type PerspectiveCamera, type Raycaster, type Scene } from 'three'
import { Puffs } from '../world/effects'
import { planet } from '../world/planets'
import { HEART } from '../world/pluto/pluto'
import {
  aimAt,
  HALF_PICTURE,
  HEART_REACH,
  heartAngle,
  moonAt,
  MOONS,
  probeAt,
  sightAlong,
  SIGHT,
  troubleWith,
  type Board,
  type Wish,
} from './flybyBoard'
import { beam, heartSide, Light, newHorizons, stopMark, track } from './flybyModels'
import { FlybyMoons, onScreen, placeOf } from './flybyMoons'
import { canPoint, neighbors, type Plan } from './flybyPlan'

const RAD = Math.PI / 180
/** A tap this close to something counts, in pixels. */
const REACH = 46

/** Something to take a picture of, or a stop to go to. */
type Tapped = { wish: Wish } | { stop: number }

/** Shows Pluto, its moons and the robot on its way. It knows nothing about winning or losing. */
export class FlybyStage {
  /** Where the robot is: 0 at the first stop. In between, it is a fraction. */
  at = 0
  /** Which way its camera points, in degrees. */
  aim = 90
  private readonly pluto = new Group()
  private readonly heart = heartSide(HEART_REACH)
  private readonly moons = new FlybyMoons()
  readonly labels = this.moons.labels
  private readonly robot = newHorizons()
  private readonly light = new Light(SIGHT)
  private readonly beams = new Group()
  /** Pictures being taken, which fade away. */
  private flashes: ReturnType<typeof beam>[] = []
  private readonly marks = new Group()
  private readonly puffs = new Puffs(60)
  private board!: Board
  private plan: Plan = []
  private now = 0
  private lit = new Set<Wish>()
  private power = 0

  constructor(scene: Scene) {
    this.pluto.add(this.ballWithHeartUp(), this.heart)
    this.robot.scale.setScalar(1.25)
    scene.add(this.pluto, this.moons.group, this.robot, this.light.mesh, this.beams, this.marks, this.puffs.mesh)
  }

  /** Leans Pluto over, so that he can always see its heart from above. */
  private ballWithHeartUp(): Group {
    const { group, ball } = planet('pluto')
    ball.rotation.y = -HEART.lon * RAD
    group.rotation.z = 42 * RAD
    return new Group().add(group)
  }

  /** New moons. */
  lay(board: Board): void {
    this.board = board
    this.heart.visible = board.wishes.includes('heart')
    this.marks.clear()
    const length = placeOf(probeAt(board, 0)).distanceTo(placeOf(probeAt(board, board.stops - 1))) + 1.6
    const way = track(length)
    way.position.copy(placeOf(probeAt(board, (board.stops - 1) / 2), -0.03))
    this.marks.add(way, ...Array.from({ length: board.stops }, (_, stop) => this.mark(stop)))
  }

  private mark(stop: number): Mesh {
    const mark = stopMark()
    mark.position.copy(placeOf(probeAt(this.board, stop), -0.02))
    return mark
  }

  /** Shows the plan, seen from this stop. `bad` are the stops where a picture went wrong. */
  show(plan: Plan, now: number, bad: ReadonlySet<number> = new Set()): void {
    const { board } = this
    this.plan = plan
    this.now = now
    this.power = 0
    const canGet = (wish: Wish) => !troubleWith(board, wish, now) && canPoint(board, plan, now, aimAt(board, wish, now))
    this.lit = new Set(board.wishes.filter(canGet))
    this.light.shape((direction) => (canPoint(board, plan, now, direction) ? sightAlong(board, now, direction) : 0))
    this.light.mesh.position.copy(placeOf(probeAt(board, now), -0.05))
    this.beams.clear()
    plan.forEach((wish, stop) => wish && this.beams.add(this.beamFor(wish, stop, bad.has(stop))))
    const before = neighbors(board, plan, now).find((shot) => shot.stop < now)
    this.aim = plan[now] ? aimAt(board, plan[now], now) : (before?.aim ?? 90)
  }

  /** All the way to the moon from here, and only the start of it from the other stops. */
  private beamFor(wish: Wish, stop: number, isBad: boolean): Mesh {
    const { board, now } = this
    const mesh = beam(HALF_PICTURE)
    const aim = aimAt(board, wish, stop)
    const target = wish === 'heart' ? placeOf({ x: 0, y: 0 }) : placeOf(moonAt(board, wish, stop))
    const from = placeOf(probeAt(board, stop), 0.02)
    mesh.position.copy(from)
    mesh.rotation.y = aim * RAD
    const full = Math.min(sightAlong(board, stop, aim), from.distanceTo(target))
    mesh.scale.setScalar(stop === now ? full : 0.95)
    mesh.material.opacity = stop === now ? 0.42 : 0.75
    if (isBad) mesh.material.color.set('#ff5a4a')
    return mesh
  }

  /** While the robot flies, there is nothing to plan. */
  hidePlan(): void {
    this.lit.clear()
    this.light.mesh.visible = false
    this.beams.clear()
    this.plan = []
  }

  /** A picture, taken right now. */
  flash(wish: Wish, isGood: boolean): void {
    this.beams.clear()
    const mesh = beam(HALF_PICTURE)
    mesh.position.copy(this.robot.position).setY(0.02)
    mesh.rotation.y = this.aim * RAD
    mesh.scale.setScalar(SIGHT * 0.9)
    mesh.material.color.set(isGood ? '#ffffff' : '#ff9a8a')
    this.flashes = [mesh]
    this.beams.add(mesh)
    if (!isGood) return
    const at = wish === 'heart' ? new Vector3(0, 1, 0) : this.moons.placeFor(wish)
    this.puffs.burst(at, 14, 1.4, 0.16, ['#ffe27a', '#ffffff', '#8dffb0'], 0.9)
    this.hop(wish)
  }

  /** A moon jumps, to show which one it is. */
  hop(wish: Wish): void {
    if (wish !== 'heart') this.moons.hop(wish)
  }

  cheer(): void {
    MOONS.forEach((name, i) => this.moons.hop(name, i * 0.25))
    this.puffs.burst(this.robot.position, 40, 3, 0.25, ['#ffe27a', '#ffffff', '#8dffb0', '#ff9ec4'], 1.4)
  }

  /** What he tapped: something to take a picture of, or a stop to go to. Near is good enough, because the moons are small. */
  tapped(ray: Raycaster, camera: PerspectiveCamera): Tapped | undefined {
    const finger = onScreen(ray.ray.at(10, new Vector3()), camera)
    const away = (at: Vector3): number => onScreen(at, camera).distanceTo(finger)
    const things: { hit: Tapped; away: number }[] = [
      ...MOONS.map((wish) => ({ hit: { wish }, away: away(this.moons.placeFor(wish)) })),
      // Pluto is big, so a tap anywhere on it counts.
      { hit: { wish: 'heart' }, away: Math.max(0, away(new Vector3()) - plutoPixels(camera)) + 8 },
      ...Array.from({ length: this.board.stops }, (_, stop) => ({ hit: { stop }, away: away(placeOf(probeAt(this.board, stop))) + 6 })),
    ]
    const nearest = things.sort((a, b) => a.away - b.away)[0]
    return nearest.away < REACH ? nearest.hit : undefined
  }

  update(dt: number, camera: PerspectiveCamera): void {
    const { board, at } = this
    this.pluto.rotation.y = heartAngle(board, at) * RAD
    this.robot.position.copy(placeOf(probeAt(board, at), 0.06))
    this.robot.rotation.y = turnToward(this.robot.rotation.y, this.aim * RAD, 1 - Math.exp(-14 * dt))
    this.placeLight(dt)
    this.moons.update(dt, board, at, this.power > 0.3 ? this.lit : new Set(), camera)
    this.marks.children.slice(1).forEach((mark, stop) => mark.scale.setScalar(stop === Math.round(at) ? 1.5 : 1))
    for (const flash of this.flashes) flash.material.opacity *= Math.exp(-3.2 * dt)
    this.puffs.update(dt)
  }

  /** The light comes on when the robot has stopped moving. */
  private placeLight(dt: number): void {
    const isHere = this.plan.length > 0 && Math.abs(this.at - this.now) < 0.04
    this.power = isHere ? MathUtils.damp(this.power, 1, 9, dt) : 0
    this.light.power = this.power
  }
}

/** How big Pluto looks, in pixels from its middle to its edge. */
const plutoPixels = (camera: PerspectiveCamera): number => onScreen(new Vector3(1, 0, 0), camera).distanceTo(onScreen(new Vector3(), camera))

/** Part of the way from one direction to another, the short way around. */
function turnToward(from: number, to: number, part: number): number {
  const off = MathUtils.euclideanModulo(to - from + Math.PI, Math.PI * 2) - Math.PI
  return from + off * part
}
