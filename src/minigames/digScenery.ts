import { BoxGeometry, Group, IcosahedronGeometry } from 'three'
import { solid } from '../world/toy'
import { COLS, ROWS } from './digBoard'

/** Height of the ground beside the puzzle. */
export const TOP = 1.4

/** Solid ground around the puzzle, with a dark cave behind it. */
export function surroundings(colors: string[], dark: string): Group {
  const g = new Group()
  const wide = 40
  const side = (wide - COLS) / 2
  for (const s of [-1, 1]) {
    for (let row = 0; row < ROWS; row++) {
      const slab = new BoxGeometry(side, 1, 1.02).translate(s * (COLS / 2 + side / 2), TOP - 0.5 - row, 0)
      g.add(solid(slab, colors[row]))
    }
  }
  g.add(
    solid(new BoxGeometry(wide, 8, 1.02).translate(0, TOP - ROWS - 4, 0), colors[ROWS - 1]),
    solid(new BoxGeometry(COLS + 1, ROWS, 0.2).translate(0, TOP - ROWS / 2, -0.62), dark),
    solid(new BoxGeometry(wide, 1, 16).translate(0, TOP - 0.52, -8.6), colors[0]),
  )
  for (const [x, z, r] of [[-8, -9, 1.6], [6, -7, 1.1], [1, -13, 2.2], [11, -12, 1.8]])
    g.add(solid(new IcosahedronGeometry(r, 1).translate(x, TOP + r * 0.35, z), colors[1]))
  return g
}
