import { Vector3, type PerspectiveCamera } from 'three'
import type { Room } from './shadowPlaces'

/** Looking down this steeply, he sees both walls and the whole floor. */
const FROM = new Vector3(0, Math.sin(0.74), Math.cos(0.74))
const [LOOK, ASIDE, UP] = [new Vector3(), new Vector3(), new Vector3()]

/** Moves the camera so that all of these points fill the free part of the screen. */
export function fitCamera(camera: PerspectiveCamera, points: Vector3[], [left, right, bottom, top]: Room): void {
  LOOK.set(0, 0, 0)
  let distance = 16
  // Look, measure, and adjust, a few times over.
  for (let i = 0; i < 12; i++) {
    camera.position.copy(LOOK).addScaledVector(FROM, distance)
    camera.lookAt(LOOK)
    camera.updateMatrixWorld()
    const seen = points.map((point) => point.clone().project(camera))
    const [xs, ys] = [seen.map(({ x }) => x), seen.map(({ y }) => y)]
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const half = distance * Math.tan((camera.fov * Math.PI) / 360)
    ASIDE.setFromMatrixColumn(camera.matrixWorld, 0)
    UP.setFromMatrixColumn(camera.matrixWorld, 1)
    LOOK.addScaledVector(ASIDE, ((x0 + x1) / 2 - (left + right) / 2) * half * camera.aspect)
    LOOK.addScaledVector(UP, ((y0 + y1) / 2 - (bottom + top) / 2) * half)
    distance *= Math.max((x1 - x0) / (right - left), (y1 - y0) / (top - bottom))
  }
}
