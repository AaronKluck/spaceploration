import { PerspectiveCamera, Vector3 } from 'three'

/** Nearly from the front, so that he can compare both sides of a line, but a fold still looks solid. */
const FROM = new Vector3(0, -0.14, 1).normalize()

/** Pixels to keep free for the speech bubble and the buttons: left, right, top, bottom. */
function room(): [number, number, number, number] {
  if (innerWidth < innerHeight) return [10, 10, Math.min(214, innerHeight * 0.274), Math.min(212, innerHeight * 0.272)]
  // With enough room, the whole gate around the sheet shows too.
  return innerHeight < 500 ? [226, 200, 8, 8] : [120, 250, innerHeight * 0.19, innerHeight * 0.15]
}

/** Fits a sheet this many squares wide, and the knobs on two of its sides, into the free part of the screen. */
export function fitSheet(camera: PerspectiveCamera, size: number): void {
  const [left, right, top, bottom] = room()
  const [wide, tall] = [innerWidth - left - right, innerHeight - top - bottom]
  // The knobs stick out on the left and at the top, so the middle is a bit off.
  const [out, edge] = [0.62, 0.12]
  const span = size + out + edge
  const pixels = Math.min(wide, tall) / span
  const away = innerHeight / pixels / (2 * Math.tan((camera.fov * Math.PI) / 360))
  camera.position.copy(FROM).multiplyScalar(away)
  camera.lookAt(0, 0, 0)
  const shift = ((out - edge) / 2) * pixels
  camera.setViewOffset(innerWidth, innerHeight, innerWidth / 2 - (left + wide / 2) - shift, innerHeight / 2 - (top + tall / 2) - shift, innerWidth, innerHeight)
  camera.updateMatrixWorld()
}
