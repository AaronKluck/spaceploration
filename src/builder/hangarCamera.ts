import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import type { Launch } from './launch'
import { PAD_HEIGHT } from './launchSite'

/** Space to leave around a standing rocket, for its pad and a little sky. */
const PAD_WIDTH = 5
const BELOW = 0.8
const ABOVE = 0.25
/** Space around a flying one. */
const FLYING_ROOM = 2.9
const SHORTEST = 2.6

/** Keeps the rocket in view: clear of the buttons while building, and in the middle while flying. */
export class HangarCamera {
  readonly camera = new PerspectiveCamera(34, 1, 0.1, 1000)
  readonly look = new Vector3(0, 1.6, 0)
  /** The part of the screen a standing rocket has to fit in. */
  room = new DOMRect(0, 0, innerWidth, innerHeight)

  private distance = 11
  /** How high the camera is above what it looks at. Below zero, it looks up. */
  private above = 0.1
  /** From 0, centered in its room, to 1, centered on the whole screen. */
  private centered = 0
  private readonly wantLook = new Vector3()

  watchPad(rocketHeight: number, dt: number): void {
    const tall = Math.max(SHORTEST, rocketHeight)
    this.wantLook.set(0, PAD_HEIGHT + (tall + ABOVE - BELOW) / 2, 0)
    this.move(dt, 4, this.distanceFor(tall + ABOVE + BELOW, this.room.width, this.room.height))
    this.aim(dt, 0, 0.1)
  }

  watchFlight(flight: Launch, dt: number): void {
    const tall = Math.max(SHORTEST, flight.height)
    flight.focus(this.wantLook)
    this.move(dt, 9, this.distanceFor(tall + FLYING_ROOM, innerWidth, innerHeight) + flight.farther)
    // Look up at an ion engine, so its glow shows against the black sky.
    this.aim(dt, 1, flight.ionInSpace ? -0.16 : 0.1)
    this.camera.position.x += (Math.random() - 0.5) * flight.shake * 0.3
    this.camera.position.y += (Math.random() - 0.5) * flight.shake * 0.3
    this.camera.lookAt(this.look)
  }

  /** How far away to be, to fit something this tall, and the pad, in this much of the screen. */
  private distanceFor(tall: number, width: number, height: number): number {
    const half = Math.tan(MathUtils.degToRad(this.camera.fov / 2))
    return (Math.max(tall / height, PAD_WIDTH / width) * innerHeight) / (2 * half)
  }

  private move(dt: number, speed: number, distance: number): void {
    this.look.lerp(this.wantLook, 1 - Math.exp(-speed * dt))
    this.distance = MathUtils.damp(this.distance, distance, 3, dt)
  }

  private aim(dt: number, centered: number, above: number): void {
    const { camera, look, room } = this
    this.above = MathUtils.damp(this.above, above, 2, dt)
    camera.position.set(look.x, look.y + this.distance * this.above, look.z + this.distance)
    camera.lookAt(look)
    this.centered = MathUtils.damp(this.centered, centered, 4, dt)
    const right = (room.x + room.width / 2 - innerWidth / 2) * (1 - this.centered)
    const down = (room.y + room.height / 2 - innerHeight / 2) * (1 - this.centered)
    camera.setViewOffset(innerWidth, innerHeight, -right, -down, innerWidth, innerHeight)
  }
}
