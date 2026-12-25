import {
  CircleGeometry,
  Color,
  DoubleSide,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  Vector3,
  type Object3D,
  type Scene,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { PlaceId, Treasure, World } from '../content/place'
import { once } from '../core/once'
import { quality } from '../core/quality'
import { paint, solid } from '../world/paint'
import { boulder, stones, terrain } from '../world/terrain'
import { HILL_TOP, iceChunk, squareOf } from './roverPieces'
import { same, type Ground, type Pose, type Spot, type Step, type Trip } from './roverRules'

/** How far the map stands above the land around it. */
export const DROP = 1
/** Seconds until every square of a new map is up. */
const ALL_UP = 1.4
const TINY = 0.001
/** Glowing things for helping him: a color that nothing else here has. */
export const HELP = '#2fd0ff'

/** Where a square is in the scene. The top of a flat square is at y = 0. */
export const placeOf = ({ size }: Trip, { col, row }: Spot): Vector3 => new Vector3(col - (size - 1) / 2, 0, row - (size - 1) / 2)

/** How high the rover stands there. */
export const heightOf = (ground: Ground | undefined): number => (ground === 'hill' ? HILL_TOP : 0)

/** Which way the rover looks: its model looks along +z. */
export const angleOf = ({ facing }: Pose): number => Math.PI - (facing * Math.PI) / 2

/** Shows the map: ground, rocks, ice, tracks and help. It knows nothing about the rules. */
export class RoverStage {
  private readonly all = new Group()
  private readonly tracks = new Group()
  private readonly trail = new Group()
  private ice: Group[] = []
  private squares: { o: Object3D; wait: number }[] = []
  private clock = 0
  private age = 0
  /** True while something that throws a shadow is moving. */
  moving = true

  constructor(
    scene: Scene,
    private readonly world: World,
    private readonly treasure: Treasure,
  ) {
    scene.add(this.all, this.tracks, this.trail)
  }

  /** Shows a new map. The squares pop up one after another. */
  lay(trip: Trip): void {
    this.all.clear()
    this.tracks.clear()
    this.trail.clear()
    this.age = 0
    const edge = trip.size + 0.1
    const base = new RoundedBoxGeometry(edge, DROP, edge, 3, 0.06).translate(0, -DROP / 2 - 0.27, 0)
    this.all.add(solid(base, paint(this.world.layers[3], 'rock')))
    this.squares = trip.ground.flatMap((line, row) => line.map((kind, col) => this.laySquare(trip, kind, { col, row })))
    this.ice = trip.ice.map((spot) => this.layIce(trip, spot))
  }

  private laySquare(trip: Trip, kind: Ground, spot: Spot): { o: Object3D; wait: number } {
    const o = squareOf(kind, (spot.row + spot.col) % 2, this.world)
    this.putDown(trip, o, spot)
    return { o, wait: (spot.col + trip.size - spot.row) * 0.045 }
  }

  private layIce(trip: Trip, spot: Spot): Group {
    const chunk = iceChunk(this.treasure)
    chunk.userData = { shown: true, turn: spot.col }
    this.putDown(trip, chunk, spot)
    return chunk
  }

  /** Too small to see at first, because everything pops up. */
  private putDown(trip: Trip, o: Object3D, spot: Spot): void {
    o.position.copy(placeOf(trip, spot))
    o.scale.setScalar(TINY)
    this.all.add(o)
  }

  placeOfIce = (index: number): Vector3 => this.ice[index].position.clone().setY(0.4)

  /** The rover picked it up. */
  takeIce(index: number): void {
    this.ice[index].userData.shown = false
  }

  /** Puts all the ice back for another try. */
  returnIce(): void {
    for (const chunk of this.ice) chunk.userData.shown = true
  }

  /** Two lines in the dust, so he can see where the rover went. */
  addTrack(trip: Trip, { from, to }: Step): void {
    if (same(from, to)) return
    const middle = placeOf(trip, from).lerp(placeOf(trip, to), 0.5)
    const [a, b] = [from, to].map((s) => heightOf(trip.ground[s.row][s.col]))
    if (a || b) return
    for (const side of [-1, 1]) {
      const line = new Mesh(once('rover-track', () => new PlaneGeometry(0.1, 1).rotateX(-Math.PI / 2)), once('rover-track-paint', trackPaint))
      line.position.copy(middle).setY(0.012)
      line.rotation.y = angleOf(to)
      line.translateX(side * 0.28)
      this.tracks.add(line)
    }
  }

  clearTracks(): void {
    this.tracks.clear()
  }

  /** Dots on the ground along a good way to go. */
  showTrail(trip: Trip, steps: Step[]): void {
    this.trail.clear()
    for (const { from, to } of steps.filter((s) => !same(s.from, s.to))) {
      const end = placeOf(trip, to).setY(heightOf(trip.ground[to.row][to.col]))
      for (const at of [placeOf(trip, from).lerp(end, 0.5).setY(0), end]) {
        const dot = new Mesh(once('rover-dot', () => new CircleGeometry(0.1, 24).rotateX(-Math.PI / 2)), once('rover-help', helpPaint))
        dot.position.copy(at).y += 0.02
        this.trail.add(dot)
      }
    }
  }

  update(dt: number): void {
    this.clock += dt
    this.age += dt
    this.moving = this.age < ALL_UP
    if (this.moving) for (const { o, wait } of this.squares) o.scale.setScalar(pop((this.age - wait) / 0.4))
    for (const chunk of this.ice) this.moveIce(chunk, dt)
    this.trail.children.forEach((o, i) => o.scale.setScalar(1 + Math.max(0, Math.sin(this.clock * 4 - i * 0.6)) * 0.6))
  }

  private moveIce(chunk: Group, dt: number): void {
    const { shown, turn } = chunk.userData as { shown: boolean; turn: number }
    const size = MathUtils.damp(chunk.scale.x, shown && this.age > 0.6 ? 1 : TINY, 9, dt)
    if (Math.abs(size - chunk.scale.x) > 0.001) this.moving = true
    chunk.scale.setScalar(size)
    chunk.rotation.y = Math.sin(this.clock * 0.9 + turn) * 0.35
  }
}

/** From nothing to full size, and a bit too big on the way. */
const pop = (t: number): number => {
  const x = MathUtils.clamp(t, TINY, 1)
  return x + Math.sin(x * Math.PI) * 0.18
}

const trackPaint = () => new MeshBasicMaterial({ color: '#4a1d14', transparent: true, opacity: 0.38, depthWrite: false })
const helpPaint = () => new MeshBasicMaterial({ color: new Color(HELP).multiplyScalar(1.1), transparent: true, opacity: 0.95, depthWrite: false })

/** A flat glowing arrow in front of the rover. */
export function pointer(): Mesh {
  const s = new Shape()
  s.moveTo(0, 0.2)
  s.lineTo(0.26, -0.1)
  s.lineTo(0, -0.02)
  s.lineTo(-0.26, -0.1)
  const shape = once('rover-pointer', () => new ShapeGeometry(s).rotateX(Math.PI / 2))
  return new Mesh(shape, once('rover-pointer-paint', () => new MeshBasicMaterial({ color: '#ffe95c', side: DoubleSide, transparent: true, opacity: 0.95, depthWrite: false })))
}

/** The land around the map, up to the horizon, with the crater that the ice came out of. */
export const surroundings = (id: PlaceId, world: World): Group =>
  once(`rover-around-${id}-${quality.light}`, () => {
    const g = new Group()
    const land = terrain({
      soil: world.layers[0],
      rock: world.layers[2],
      craters: [[-7.5, -9, 3.4], [8, -4, 1.7], [-7, 3, 1.3], [5, 8, 1.6], [13, -16, 3]].map(([x, z, r]) => ({ x, z, r })),
      hills: (x, z) => 9 * Math.exp(-((x + 26) ** 2 + (z + 52) ** 2) / 260) + 11 * Math.exp(-((x - 24) ** 2 + (z + 58) ** 2) / 320),
      flat: 4.5,
      width: 320,
      detail: quality.light ? 110 : 220,
    })
    land.position.y = -DROP
    const away = (at: Vector3) => {
      const [turn, far] = [Math.random() * Math.PI * 2, 5.2 + Math.random() ** 1.6 * 26]
      at.set(Math.cos(turn) * far, -DROP, Math.sin(turn) * far)
    }
    const loose = stones(quality.light ? 70 : 130, world.rock, away, boulder(quality.light ? 3 : 7))
    if (quality.light) loose.castShadow = false
    g.add(land, loose)
    return g
  })
