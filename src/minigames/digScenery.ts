import { BoxGeometry, BufferGeometry, Group, type Mesh } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { PlaceId } from '../content/places'
import { once } from '../core/once'
import { grainByPlace, paint, solid } from '../world/paint'
import { bumps, roughen, stones, terrain } from '../world/terrain'
import { COLS, ROWS } from './digBoard'

/** Height of the ground beside the puzzle. */
export const TOP = 1.4
const WIDE = 40
const SHAPES = 5

/** A chunk of rock that fills one square. There are a few shapes, so neighbors look different. */
export const blockShape = (which: number): BufferGeometry =>
  once(`dig-block-${which % SHAPES}`, () => {
    const shape = roughen(new RoundedBoxGeometry(0.94, 0.94, 0.94, 9, 0.14), 0.075, 2.2, which * 9)
    return grainByPlace(shape, 1.5, which * 0.37)
  })

/** Solid ground around the puzzle, with a dark cave behind it. */
export const surroundings = (id: PlaceId, colors: string[], dark: string): Group =>
  once(`dig-around-${id}`, () => makeSurroundings(colors, dark))

function makeSurroundings(colors: string[], dark: string): Group {
  const g = new Group()
  const side = (WIDE - COLS) / 2
  for (const s of [-1, 1]) {
    colors.forEach((color, row) => g.add(layer(side, 1, s * (COLS / 2 + side / 2), TOP - 0.5 - row, color)))
  }
  g.add(layer(WIDE, 8, 0, TOP - ROWS - 4, colors[ROWS - 1]))
  const cave = solid(new BoxGeometry(COLS + 1, ROWS + 0.4, 0.2, 40, 24).translate(0, TOP - ROWS / 2 - 0.4, -0.62), paint(dark, 'cloth'))
  g.add(cave, plain(colors))
  return g
}

/** One layer of ground, cut through so we can see inside it. */
function layer(wide: number, tall: number, x: number, y: number, color: string): Mesh {
  const shape = new BoxGeometry(wide, tall, 1.02, Math.round(wide * 5), Math.round(tall * 5), 4).translate(x, y, 0)
  const p = shape.getAttribute('position')
  // Only the cut face is rough, so the layers still fit together.
  for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0.5) p.setZ(i, 0.44 + bumps(p.getX(i) * 0.9, p.getY(i) * 1.5, 2) * 0.16)
  shape.computeVertexNormals()
  return solid(grainByPlace(shape, 1.5), paint(color, 'rock'))
}

/** The land behind the puzzle, up to the horizon. */
function plain(colors: string[]): Group {
  const g = new Group()
  const far = -7
  const land = terrain({
    soil: colors[0],
    rock: colors[1],
    craters: [[-9, -3, 1.9], [6, -4, 1.4], [1, -14, 3], [15, -10, 2.6]].map(([x, z, r]) => ({ x, z, r })),
    hills: (x, z) => 7 * Math.exp(-((x + 22) ** 2 + (z + 46) ** 2) / 200) + 9 * Math.exp(-((x - 20) ** 2 + (z + 52) ** 2) / 260),
    flat: 2,
    width: 300,
  })
  // Slide it back so nothing pokes through the cut face.
  const p = land.geometry.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const z = Math.min(p.getZ(i), -far - 0.5)
    p.setZ(i, z)
    if (z > -far - 2) p.setY(i, 0)
  }
  land.geometry.computeVertexNormals()
  land.position.set(0, TOP - 0.02, far)
  const rocks = stones(90, colors[1], (at) => void at.set((Math.random() - 0.5) * 40, TOP, -1.5 - Math.random() ** 1.5 * 26))
  g.add(land, rocks)
  return g
}
