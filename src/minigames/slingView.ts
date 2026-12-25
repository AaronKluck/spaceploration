import { MathUtils, type Group, type PerspectiveCamera } from 'three'

/** What must fit on the screen, with room behind the launcher to pull back, and room for the counters on the right of a wide screen. */
const FRAME = { left: -7.9, right: 7.2, counters: 1, up: 5.1 }
/** Pixels to keep free for the speech bubble and the counters. */
const ROOM = {
  tall: { top: 200, bottom: 96, side: 6 },
  short: { top: 62, bottom: 6, side: 6 },
  wide: { top: 92, bottom: 30, side: 20 },
}

/** Fits the board on the screen, and turns it on a tall one, so that he pulls down and throws up. Returns how far away the camera is. */
export function frame(camera: PerspectiveCamera, board: Group): number {
  const tall = innerWidth < innerHeight
  const room = tall ? ROOM.tall : innerHeight < 480 ? ROOM.short : ROOM.wide
  board.rotation.z = tall ? Math.PI / 2 : 0
  board.updateMatrixWorld()

  const right = FRAME.right + (tall ? 0 : FRAME.counters)
  const [long, wide] = [right - FRAME.left, FRAME.up * 2]
  const [across, down] = tall ? [wide, long] : [long, wide]
  const unitsPerPixel = Math.max(across / (innerWidth - room.side * 2), down / (innerHeight - room.top - room.bottom))
  const away = (innerHeight * unitsPerPixel) / 2 / Math.tan(MathUtils.degToRad(camera.fov / 2))

  // Look straight at the planet and shift the picture, so that the planet stays round.
  const middle = (FRAME.left + right) / 2 / unitsPerPixel
  const [x, y] = tall ? [0, -middle] : [middle, 0]
  camera.position.set(0, 0, away)
  camera.lookAt(0, 0, 0)
  camera.setViewOffset(innerWidth, innerHeight, x, y - (room.top - room.bottom) / 2, innerWidth, innerHeight)
  camera.updateMatrixWorld()
  return away
}
