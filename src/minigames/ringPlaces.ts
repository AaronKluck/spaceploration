import { PerspectiveCamera, Vector3 } from 'three'
import { laneOf, SLOTS, slotOf, TURN, type Piece, type Spot } from './ringBoard'

/** Where everything is, seen from above Saturn's north pole. */
export const BALL = 1.42
export const RADII = [2.12, 2.95, 3.78]
export const DISC = { from: 1.66, to: 4.24 }
/** Pieces that miss everything end here: in the clouds, or out in space. */
const CLOUDS = 1.2
const SPACE = 5.6

/** A place on the board: how far from the middle of Saturn, and how far around. */
export interface Polar {
  r: number
  a: number
}

export const slotAngle = (slot: number): number => (slot / SLOTS) * Math.PI * 2
export const polar = (spot: Spot): Polar => ({ r: RADII[laneOf(spot)], a: slotAngle(slotOf(spot)) })
/** How far a lane goes around in one turn. */
export const turnAngle = (lane: number): number => slotAngle(TURN[lane])

/** The rings go around against the clock, seen from the north, as the real ones do. */
export const at = ({ r, a }: Polar, y = 0, out = new Vector3()): Vector3 => out.set(Math.cos(a) * r, y, -Math.sin(a) * r)

/** The whole way of a piece, as points close together, so that it follows the ring around. */
export function wayOf(piece: Piece): Polar[] {
  const points = [polar(piece.from), ...piece.path.map(polar)]
  if (piece.gone) points.push({ r: piece.gone === 'space' ? SPACE : CLOUDS, a: points.at(-1)!.a })
  return points.slice(1).reduce<Polar[]>(
    (way, to) => {
      const from = way.at(-1)!
      // The short way around, even across the place where the angles start over.
      const by = Math.atan2(Math.sin(to.a - from.a), Math.cos(to.a - from.a))
      const steps = Math.ceil(Math.max(Math.abs(to.r - from.r), Math.abs(by) * to.r) / 0.12)
      for (let i = 1; i <= steps; i++) way.push({ r: from.r + ((to.r - from.r) * i) / steps, a: from.a + (by * i) / steps })
      return way
    },
    [points[0]],
  )
}

/** Looking down steeply, but not quite straight, so that things still look round. */
const FROM = new Vector3(0, Math.sin(1.2), Math.cos(1.2))
const EDGE = Array.from({ length: 16 }, (_, i) => at({ r: DISC.to + 0.15, a: slotAngle(i * 0.75) }))

/** Keeps the whole board in the part of the screen with no buttons on it. Call it when the size of the screen changes. */
export function fitBoard(camera: PerspectiveCamera): void {
  const [left, right, top, bottom] = room()
  const look = new Vector3()
  let distance = 16
  const [aside, up, p] = [new Vector3(), new Vector3(), new Vector3()]
  // Look, measure, and adjust, a few times over.
  for (let i = 0; i < 12; i++) {
    camera.position.copy(look).addScaledVector(FROM, distance)
    camera.lookAt(look)
    camera.updateMatrixWorld()
    const seen = EDGE.map((spot) => p.copy(spot).project(camera).clone())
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
function room(): [number, number, number, number] {
  const [wide, tall] = [innerWidth, innerHeight]
  const [left, right, top, bottom] =
    wide < tall ? [6, 6, Math.min(200, tall * 0.245), Math.min(200, tall * 0.26)] : tall < 500 ? [220, 220, 6, 6] : [190, 230, 100, 14]
  return [(left / wide) * 2 - 1, 1 - (right / wide) * 2, 1 - (top / tall) * 2, (bottom / tall) * 2 - 1]
}
