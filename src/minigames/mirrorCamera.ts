import { PerspectiveCamera, Vector3 } from 'three'
import { MAST_Z } from './mirrorPlaces'
import { SIZE } from './mirrorBoard'

/** Looking down this steeply, he can see which way each mirror stands. */
const FROM = new Vector3(0, Math.sin(1.08), Math.cos(1.08))
const EDGE = SIZE / 2 + 0.15
/** All of this must be in the picture: the floor, and the dish behind it. */
const MUST_SEE = [-1, 1].flatMap((side) => [new Vector3(side * EDGE, 0, EDGE), new Vector3(side * EDGE, 0, -EDGE), new Vector3(side * 2.7, 1.55, MAST_Z - 0.1)])

/** A camera that keeps the whole floor in the part of the screen that has no buttons on it. */
export class MirrorCamera {
  readonly camera = new PerspectiveCamera(34, 1, 0.1, 300)

  /** Call this when the size of the screen changes. */
  fit(): void {
    const [left, right, top, bottom] = this.room()
    const { camera } = this
    const look = new Vector3(0, 0, -0.4)
    let distance = 14
    const [aside, up, p] = [new Vector3(), new Vector3(), new Vector3()]
    // Look, measure, and adjust, a few times over.
    for (let i = 0; i < 12; i++) {
      camera.position.copy(look).addScaledVector(FROM, distance)
      camera.lookAt(look)
      camera.updateMatrixWorld()
      const seen = MUST_SEE.map((at) => p.copy(at).project(camera).clone())
      const [x0, x1] = [Math.min(...seen.map((s) => s.x)), Math.max(...seen.map((s) => s.x))]
      const [y0, y1] = [Math.min(...seen.map((s) => s.y)), Math.max(...seen.map((s) => s.y))]
      const half = distance * Math.tan((camera.fov * Math.PI) / 360)
      aside.setFromMatrixColumn(camera.matrixWorld, 0)
      up.setFromMatrixColumn(camera.matrixWorld, 1)
      look.addScaledVector(aside, ((x0 + x1) / 2 - (left + right) / 2) * half * camera.aspect)
      look.addScaledVector(up, ((y0 + y1) / 2 - (top + bottom) / 2) * half)
      distance *= Math.max((x1 - x0) / (right - left), (y1 - y0) / (top - bottom))
    }
  }

  /** The free part of the screen, from -1 to 1: left, right, top, bottom. The buttons are beside the board, or below it on a tall screen. */
  private room(): [number, number, number, number] {
    const [wide, tall] = [innerWidth, innerHeight]
    const [left, right, top, bottom] =
      wide < tall ? [8, 8, Math.min(200, tall * 0.245), Math.min(200, tall * 0.26)] : tall < 500 ? [220, 220, 6, 8] : [190, 230, 100, 16]
    return [(left / wide) * 2 - 1, 1 - (right / wide) * 2, 1 - (top / tall) * 2, (bottom / tall) * 2 - 1]
  }
}
