import { Vector3 } from 'three'
import { colOf, rowOf, SIZE, type Board, type Path, type Spot } from './mirrorBoard'

/** The Sun catcher stands here, behind the first row. */
export const MAST_Z = -SIZE / 2 - 0.75
/** How high above the floor the light travels. */
const BEAM = 0.3
/** Where a square is in the scene. */
export const placeOf = (spot: Spot, y = 0): Vector3 => new Vector3(colOf(spot) - (SIZE - 1) / 2, y, rowOf(spot) - (SIZE - 1) / 2)

/** The corners of a path of light, from the shutter to where it stops. */
export function corners(board: Board, path: Path, isWhole: boolean): Vector3[] {
  const points = [placeOf(board.entry, BEAM).setZ(MAST_Z + 0.25), ...path.bounces.map((b) => placeOf(path.spots[b], BEAM))]
  const last = path.spots.at(-1)
  if (last === undefined) return [...points, placeOf(board.entry, BEAM).add(new Vector3(0, 0, -0.4))]
  if (!isWhole) return [...points, placeOf(last, BEAM)]
  // Up to the rock, or out of the crater.
  const more = path.rock === undefined ? 1.3 : 0.62
  return [...points, placeOf(last, BEAM).add(new Vector3(path.way[0] * more, 0, path.way[1] * more))]
}
