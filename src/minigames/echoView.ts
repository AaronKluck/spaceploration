import { MathUtils, PerspectiveCamera, Vector3, type Group, type Object3D } from 'three'
import { distanceFor } from '../galaxy/pins'
import type { Board } from './echoBoard'

/** From the middle of one tile to the next. */
export const GAP = 1.32
/** How high the ship is when it picks him up. */
export const LOFT = 4.6

/** Room around the station, how steeply we look down, and where the hole and the ship are, in half screens from the middle. */
const WIDE = { pitch: 47, beside: 3.4, above: 4.3, down: -1.5, hole: { x: -0.1, y: 0.53, size: 0.25 }, ship: { x: 0.8, y: 0.42, size: 0.026 }, aside: 0 }
/** A phone held sideways: the station is up and to the left, away from the buttons. */
const LOW = { ...WIDE, above: 3.7, down: -0.8, aside: 1.7 }
const TALL = { pitch: 55, beside: 0.5, above: 7, down: -1.1, hole: { x: 0, y: 0.6, size: 0.15 }, ship: { x: 0.62, y: 0.33, size: 0.015 }, aside: 0 }

/** Where everything is, and how we look at it. */
export class EchoView {
  readonly camera = new PerspectiveCamera(36, 1, 0.1, 200)
  private board!: Board
  private isTall?: boolean
  private isSwapped = false
  /** How far the ship has come over to pick him up, from 0 to 1. */
  private near = 0

  lay(board: Board): void {
    this.board = board
    this.isTall = undefined
  }

  /** Puts the longer side of the station along the longer side of the screen. Returns true if everything has to move. */
  turn(): boolean {
    const isTall = this.camera.aspect < 1
    if (isTall === this.isTall) return false
    this.isTall = isTall
    this.isSwapped = false
    const [wide, tall] = this.size()
    this.isSwapped = isTall ? wide > tall : tall > wide
    return true
  }

  /** The middle of a tile. */
  spot(i: number, high = 0, out = new Vector3()): Vector3 {
    const { x, y } = this.board.tiles[i]
    const [wide, tall] = this.size()
    const [a, b] = this.isSwapped ? [y, x] : [x, y]
    return out.set((a - (wide - 1) / 2) * GAP, high, (b - (tall - 1) / 2) * GAP)
  }

  private size(): [number, number] {
    const [x, y] = (['x', 'y'] as const).map((way) => Math.max(...this.board.tiles.map((tile) => tile[way])) + 1)
    return this.isSwapped ? [y, x] : [x, y]
  }

  private get place(): typeof WIDE {
    return this.isTall ? TALL : this.camera.aspect > 1.95 ? LOW : WIDE
  }

  /** The hole is far behind the station, and as big as it looks best on this screen. */
  aim(hole: Object3D): void {
    const { pitch, beside, above, down, aside, hole: place } = this.place
    const [wide, tall] = this.size()
    const angle = MathUtils.degToRad(pitch)
    const [flat, steep] = [Math.cos(angle), Math.sin(angle)]
    const far = distanceFor(this.camera, wide * GAP + beside, tall * GAP * steep + above) + (tall * GAP * flat) / 2
    this.camera.position.set(aside, steep * far, flat * far + down)
    this.camera.lookAt(aside, 0.2, down)
    const away = 70
    const half = Math.tan(MathUtils.degToRad(this.camera.fov / 2)) * away
    hole.position.set(place.x * half * this.camera.aspect, place.y * half, -away).applyQuaternion(this.camera.quaternion).add(this.camera.position)
    hole.scale.setScalar(place.size * half)
  }

  /** The ship waits beside the station, and comes over to pick him up at tile `at`. */
  placeShip(ship: Group, at: Vector3, isLifting: boolean, dt: number): void {
    const { pitch, ship: place } = this.place
    const { position, aspect, fov, quaternion } = this.camera
    const far = position.length()
    const half = Math.tan(MathUtils.degToRad(fov / 2)) * far * 0.7
    const beside = new Vector3(place.x * aspect * half, place.y * half, -far * 0.7).applyQuaternion(quaternion).add(position)
    this.near = MathUtils.damp(this.near, isLifting ? 1 : 0, 6, dt)
    ship.position.lerpVectors(beside, new Vector3(at.x, LOFT, at.z), this.near)
    ship.scale.setScalar(place.size * far)
    ship.rotation.x = -MathUtils.degToRad(pitch) * 0.8
  }
}
