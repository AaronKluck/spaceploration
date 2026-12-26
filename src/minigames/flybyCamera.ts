import { PerspectiveCamera, Vector3 } from 'three'
import { ORBITS, PATH_Y } from './flybyBoard'

/** Seen from high above, a bit from our side. */
const VIEW = new Vector3(0, 1.75, 1).normalize()
const [NEAR, FAR] = [4, 90]
const EDGE = ORBITS.hydra.far + 0.45
/** All the orbits, and both ends of the way past Pluto. */
const MUST_SEE = [
  ...Array.from({ length: 16 }, (_, i) => new Vector3(Math.cos((i * Math.PI) / 8) * EDGE, 0, Math.sin((i * Math.PI) / 8) * EDGE)),
  new Vector3(-5.8, 0, -PATH_Y),
  new Vector3(5.8, 0, -PATH_Y),
]

/** Fits the moons into the part of the screen that the buttons leave free. */
export class FlybyCamera {
  readonly camera = new PerspectiveCamera(30, 1, 0.1, 400)

  fit(room: DOMRect): void {
    if (!room.width || !room.height) return
    this.camera.clearViewOffset()
    let [near, far] = [NEAR, FAR]
    for (let i = 0; i < 18; i++) {
      const middle = (near + far) / 2
      const { left, right, top, bottom } = this.boxFrom(middle)
      if (right - left > room.width || bottom - top > room.height) near = middle
      else far = middle
    }
    const { left, right, top, bottom } = this.boxFrom(far)
    this.camera.setViewOffset(innerWidth, innerHeight, (left + right - room.left - room.right) / 2, (top + bottom - room.top - room.bottom) / 2, innerWidth, innerHeight)
  }

  /** Where everything is on the screen, seen from this far away. */
  private boxFrom(distance: number) {
    this.camera.position.copy(VIEW).multiplyScalar(distance)
    this.camera.lookAt(0, 0, 0)
    this.camera.updateMatrixWorld()
    const seen = MUST_SEE.map((p) => p.clone().project(this.camera))
    const xs = seen.map((p) => ((p.x + 1) / 2) * innerWidth)
    const ys = seen.map((p) => ((1 - p.y) / 2) * innerHeight)
    return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) }
  }
}
