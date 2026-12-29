import { MathUtils, PerspectiveCamera, Vector3, type Group } from 'three'
import { distanceFor } from '../galaxy/pins'
import { ringOf, SLICES, sliceOf } from './lighthouseBoard'

/** Where each ring begins, and where the last one ends. Farther out they are wider, because the slices are, too. */
export const EDGES = [1.2, 2.2, 3.2, 4.3, 5.5]
/** How high the deck is where he stands. */
export const TOP = 0.1
/** From one slice to the next. */
export const SLICE = (Math.PI * 2) / SLICES

export const middleOf = (ring: number): number => (EDGES[ring] + EDGES[ring + 1]) / 2

/** Around the pulsar, counterclockwise seen from above. */
export const around = (turn: number, far: number, high: number, out = new Vector3()): Vector3 => out.set(Math.cos(turn) * far, high, -Math.sin(turn) * far)

export const placeOf = (spot: number, high = TOP, out = new Vector3()): Vector3 => around(sliceOf(spot) * SLICE, middleOf(ringOf(spot)), high, out)

/** How steeply we look down, room around the deck, and where the ship waits, in half screens from the middle. */
const WIDE = { pitch: 58, beside: 2.4, above: 0.9, down: 0.25, ship: { x: 0.8, y: 0.62, size: 0.028 } }
const TALL = { pitch: 64, beside: 0.5, above: 5, down: 0.5, ship: { x: 0.45, y: 0.62, size: 0.022 } }

/** How we look at the deck. */
export class DeckView {
  readonly camera = new PerspectiveCamera(34, 1, 0.1, 200)

  aim(rings: number): void {
    const { pitch, beside, above, down } = this.camera.aspect < 1 ? TALL : WIDE
    const wide = EDGES[rings] * 2
    const [flat, steep] = [Math.cos(MathUtils.degToRad(pitch)), Math.sin(MathUtils.degToRad(pitch))]
    const far = distanceFor(this.camera, wide + beside, wide * steep + above) + EDGES[rings] * flat * 0.55
    this.camera.position.set(0, steep * far, flat * far + down)
    this.camera.lookAt(0, 0, down)
  }

  placeShip(ship: Group): void {
    const { pitch, ship: place } = this.camera.aspect < 1 ? TALL : WIDE
    const angle = MathUtils.degToRad(pitch)
    const { position, aspect, fov } = this.camera
    const half = Math.tan(MathUtils.degToRad(fov / 2)) * position.length() * 0.7
    ship.position.copy(position).multiplyScalar(0.3).add(new Vector3(place.x * Math.min(1.3, aspect), place.y * Math.cos(angle), -place.y * Math.sin(angle)).multiplyScalar(half))
    ship.scale.setScalar(place.size * position.length())
    ship.rotation.x = -angle * 0.8
  }
}
