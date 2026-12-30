import { PerspectiveCamera, Vector3, type Group } from 'three'
import { MAP } from './tugSky'

/** Nearly from above, so that lines stay straight and easy to compare, but things still look solid. */
const FROM = new Vector3(0, -0.3, 1).normalize()
const EDGE = 0.45
/** Extra room at the top for the picture of the nights. A phone held sideways has just enough already. */
const NIGHTS = 40

/** Pixels to keep free for the speech bubble and the buttons. */
function room(hasNights: boolean): { left: number; right: number; top: number; bottom: number } {
  const nights = hasNights ? NIGHTS : 0
  if (innerWidth < innerHeight) return { left: 4, right: 4, top: 158 + nights, bottom: 148 }
  if (innerHeight < 480) return { left: 84, right: 160, top: 40, bottom: 6 }
  return { left: 96, right: 220, top: 96 + nights, bottom: 28 }
}

/** Fits the whole star chart on the screen, and turns it on a tall one. */
export function frame(camera: PerspectiveCamera, board: Group, hasNights: boolean): void {
  board.rotation.z = innerWidth < innerHeight ? Math.PI / 2 : 0
  board.updateMatrixWorld()
  const corners = [-1, 1].flatMap((x) => [-1, 1].map((y) => board.localToWorld(new Vector3(x * (MAP.x + EDGE), y * (MAP.y + EDGE), 0))))
  const { left, right, top, bottom } = room(hasNights)
  camera.clearViewOffset()
  let away = 20
  let [x, y] = [0, 0]
  for (let i = 0; i < 6; i++) {
    camera.position.copy(FROM).multiplyScalar(away)
    camera.lookAt(0, 0, 0)
    camera.updateMatrixWorld()
    const seen = corners.map((p) => p.clone().project(camera))
    const [xs, ys] = [seen.map((p) => ((p.x + 1) / 2) * innerWidth), seen.map((p) => ((1 - p.y) / 2) * innerHeight)]
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    away *= Math.max((x1 - x0) / (innerWidth - left - right), (y1 - y0) / (innerHeight - top - bottom))
    x = (x0 + x1) / 2 - (left + innerWidth - right) / 2
    y = (y0 + y1) / 2 - (top + innerHeight - bottom) / 2
  }
  camera.setViewOffset(innerWidth, innerHeight, x, y, innerWidth, innerHeight)
  camera.updateMatrixWorld()
}
