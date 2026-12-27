import { MathUtils, PerspectiveCamera, Vector3, type Group } from 'three'
import { distanceFor } from '../galaxy/pins'
import type { Board } from './lavaBoard'

/** From the middle of one stone to the next. */
export const GAP = 1.32
/** How high the ship is when it picks them up. */
export const LOFT = 4.6

/** Room around the stones, how steeply we look down, and where the ship waits, in half screens from the middle. */
const WIDE = { pitch: 56, beside: 3.6, above: 2.6, down: -0.45, ship: { x: 0.86, y: 0.55, size: 0.028 } }
const TALL = { pitch: 62, beside: 0.3, above: 4.2, down: 0.2, ship: { x: 0.4, y: -0.62, size: 0.022 } }

/** Where everything is, and how we look at it. */
export class LavaView {
  readonly camera = new PerspectiveCamera(36, 1, 0.1, 200)
  private board!: Board
  private isTall?: boolean
  private isSwapped = false
  /** How far the ship has come over to pick somebody up, from 0 to 1. */
  private near = 0

  lay(board: Board): void {
    this.board = board
    this.isTall = undefined
  }

  /** Puts the longer side of the board along the longer side of the screen. Returns true if everything has to move. */
  turn(): boolean {
    const isTall = this.camera.aspect < 1
    if (isTall === this.isTall) return false
    this.isTall = isTall
    this.isSwapped = false
    const [wide, tall] = this.size()
    this.isSwapped = isTall ? wide > tall : tall > wide
    return true
  }

  /** The middle of a stone. */
  spot(i: number, high = 0, out = new Vector3()): Vector3 {
    const { x, y } = this.board.stones[i]
    const [wide, tall] = this.size()
    const [a, b] = this.isSwapped ? [y, x] : [x, y]
    return out.set((a - (wide - 1) / 2) * GAP, high, (b - (tall - 1) / 2) * GAP)
  }

  /** How many stones across and down, the way the board lies now. */
  private size(): [number, number] {
    const [x, y] = (['x', 'y'] as const).map((way) => Math.max(...this.board.stones.map((stone) => stone[way])) + 1)
    return this.isSwapped ? [y, x] : [x, y]
  }

  aim(): void {
    const { pitch, beside, above, down } = this.isTall ? TALL : WIDE
    const [wide, tall] = this.size()
    const [flat, steep] = [Math.cos(MathUtils.degToRad(pitch)), Math.sin(MathUtils.degToRad(pitch))]
    const far = distanceFor(this.camera, wide * GAP + beside, tall * GAP * steep + above) + (tall * GAP * flat) / 2
    this.camera.position.set(0, steep * far, flat * far + down)
    this.camera.lookAt(0, 0.2, down)
  }

  /** The ship waits beside the board, and comes over to pick somebody up at stone `at`. */
  placeShip(ship: Group, at: number, isLifting: boolean, dt: number): void {
    const { pitch, ship: place } = this.isTall ? TALL : WIDE
    const angle = MathUtils.degToRad(pitch)
    const { position, aspect, fov } = this.camera
    const half = Math.tan(MathUtils.degToRad(fov / 2)) * position.length() * 0.7
    const beside = position.clone().multiplyScalar(0.3).add(new Vector3(place.x * Math.min(1.3, aspect), place.y * Math.cos(angle), -place.y * Math.sin(angle)).multiplyScalar(half))
    this.near = MathUtils.damp(this.near, isLifting ? 1 : 0, 6, dt)
    ship.position.lerpVectors(beside, this.spot(at, LOFT), this.near)
    ship.scale.setScalar(place.size * position.length())
    ship.rotation.x = -angle * 0.8
  }
}
