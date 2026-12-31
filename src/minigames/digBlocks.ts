import {
  BoxGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../core/once'
import { quality } from '../core/quality'
import { COLORS, grainByPlace, mix, paint, solid } from '../world/paint'
import { roughen } from '../world/terrain'
import type { Cell } from './digBoard'
import { SPECIAL } from './digSpecials'

/** What each kind of block looks like. The first piece of every block is its rock. */

const SHAPES = 5
/** Just in front of the rough face of a block. */
const FACE = 0.53
const DARK = '#14101c'
/** Tough rock is mixed with this, so it is much darker than the soil around it. */
const TOUGH = '#1d1c28'
/** Where the lights go on a panel, like the dots on dice. */
const DOTS: [number, number][][] = [
  [],
  [[0, 0]],
  [[-0.12, 0], [0.12, 0]],
  [[0, 0.11], [-0.12, -0.1], [0.12, -0.1]],
  [[-0.12, 0.12], [0.12, 0.12], [-0.12, -0.12], [0.12, -0.12]],
]
/** Jagged lines out from the middle, thinner toward the edge: from x, y to x, y, and how thick. */
const CRACKS: [number, number, number, number, number][] = [
  [0, 0, 0.14, 0.17, 0.065],
  [0.14, 0.17, 0.1, 0.3, 0.05],
  [0.1, 0.3, 0.24, 0.45, 0.035],
  [0, 0, -0.2, 0.08, 0.065],
  [-0.2, 0.08, -0.28, 0.24, 0.05],
  [-0.28, 0.24, -0.44, 0.28, 0.035],
  [0, 0, 0.05, -0.18, 0.065],
  [0.05, -0.18, -0.08, -0.3, 0.05],
  [-0.08, -0.3, -0.03, -0.45, 0.035],
  [0.05, -0.18, 0.24, -0.2, 0.05],
  [0.24, -0.2, 0.42, -0.34, 0.035],
]

export function makeBlock(cell: Cell, soil: string): Group {
  const g = new Group()
  g.userData.cell = cell
  const which = cell.row * 3 + cell.col
  const special = SPECIAL[cell.kind]
  if (cell.kind === 'boom') g.add(...boomBox())
  else if (special) g.add(...special(cell, soil, which))
  else if (cell.kind === 'tough') g.add(solid(toughShape(which), paint(mix(soil, TOUGH, 0.7), 'rock')))
  else g.add(solid(blockShape(which), paint(soil, 'rock')))
  if (cell.kind === 'gas') g.add(...gasHoles(soil))
  // Small parts sit on the block, so their shadows would not show. Skipping them saves work.
  for (const part of g.children.slice(1)) part.castShadow = false
  return g
}

/** A chunk of rock that fills one square. There are a few shapes, so neighbors look different. */
const blockShape = (which: number): BufferGeometry =>
  once(`dig-block-${which % SHAPES}-${quality.light}`, () => {
    const shape = roughen(new RoundedBoxGeometry(0.94, 0.94, 0.94, quality.light ? 4 : 9, 0.14), 0.075, 2.2, which * 9)
    return grainByPlace(shape, 1.5, which * 0.37)
  })

/** Lumpy and full of edges, so it looks hard. */
const toughShape = (which: number): BufferGeometry =>
  once(`dig-tough-${which % SHAPES}`, () => {
    const shape = roughen(new BoxGeometry(0.93, 0.93, 0.9, 4, 4, 4), 0.26, 2.9, which * 5)
    const faceted = shape.toNonIndexed()
    faceted.computeVertexNormals()
    return grainByPlace(faceted, 0.8, which * 0.37)
  })

/** A little screen with one light for each treasure that touches the block. */
export const lightPanel = (count: number, color: string): Mesh => new Mesh(panelShape(count, color), flatPaint())

/** Shows its own colors, with no light or shadow on it. */
const flatPaint = () => once('dig-panel', () => new MeshBasicMaterial({ vertexColors: true, toneMapped: false }))

/** What the radar saw inside a block: treasure in a round, dark window, so it shows up on any ground. */
export const peek = (color: string): Mesh =>
  new Mesh(once(`dig-peek-${color}`, () => mergeGeometries([
    tinted(new CircleGeometry(0.4, 40), color),
    tinted(new CircleGeometry(0.355, 40).translate(0, 0, 0.006), DARK),
    tinted(new CircleGeometry(0.25, 6, Math.PI / 6).translate(0, 0, 0.012), color),
  ])), flatPaint())

export const panelShape = (count: number, color: string): BufferGeometry =>
  once(`dig-panel-${count}-${color}`, () =>
    mergeGeometries([
      tinted(new RoundedBoxGeometry(0.56, 0.56, 0.05, 4, 0.024), count ? '#8d95a8' : '#5a5f6e'),
      tinted(new RoundedBoxGeometry(0.5, 0.5, 0.05, 4, 0.024).translate(0, 0, 0.006), DARK),
      ...DOTS[count].map(([x, y]) => tinted(new CircleGeometry(0.095, 24).translate(x, y, 0.035).toNonIndexed(), color)),
    ]),
  )

/** Gives a whole shape one color, so many colors can be drawn at once. */
function tinted(shape: BufferGeometry, color: string): BufferGeometry {
  const c = new Color(color)
  const colors = Array.from({ length: shape.getAttribute('position').count }, () => [c.r, c.g, c.b]).flat()
  return shape.setAttribute('color', new Float32BufferAttribute(colors, 3))
}

/** Shows that tough rock was hit once. The pale edge makes it stand out on dark rock. */
export function crack(): Group {
  const shape = once('dig-crack', () => {
    const line = (x: number, y: number, x2: number, y2: number, thick: number) =>
      new BoxGeometry(Math.hypot(x2 - x, y2 - y) + thick * 0.6, thick, 0.03)
        .rotateZ(Math.atan2(y2 - y, x2 - x))
        .translate((x + x2) / 2, (y + y2) / 2, FACE + 0.02)
    return mergeGeometries(CRACKS.map((c) => line(...c)))
  })
  const edge = solid(shape, paint('#cfc6bd', 'cloth'))
  edge.position.set(0.02, -0.025, -0.012)
  const g = new Group().add(solid(shape, paint(DARK, 'cloth')), edge)
  for (const line of g.children) line.castShadow = false
  g.rotation.z = Math.random() * Math.PI * 2
  return g
}

/** A red crate with a yellow burst on the front. */
const boomBox = (): Mesh[] => [
  solid(once('dig-boom', () => new RoundedBoxGeometry(0.86, 0.86, 0.86, 5, 0.07)), paint(COLORS.red)),
  solid(once('dig-boom-bands', () => mergeGeometries([-0.36, 0.36].map((y) => new RoundedBoxGeometry(0.92, 0.1, 0.92, 3, 0.03).translate(0, y, 0)))), paint(COLORS.dark, 'metal')),
  solid(once('dig-boom-burst', () => burst(0.29, 0.16)), paint(COLORS.yellow)),
  solid(once('dig-boom-middle', () => new CylinderGeometry(0.09, 0.09, 0.03, 24).rotateX(Math.PI / 2).translate(0, 0, 0.5)), paint(COLORS.white)),
]

/** A flat star shape, like a comic-book bang. */
function burst(outer: number, inner: number): BufferGeometry {
  const POINTS = 9
  const star = new Shape(
    Array.from({ length: POINTS * 2 }, (_, i) => {
      const r = i % 2 ? inner : outer
      const a = (i / POINTS) * Math.PI + 0.2
      return new Vector2(Math.cos(a) * r, Math.sin(a) * r)
    }),
  )
  return new ExtrudeGeometry(star, { depth: 0.05, bevelSize: 0.012, bevelThickness: 0.012 }).translate(0, 0, 0.42)
}

/** Where gas puffs out of a gas block, from the middle of the block. */
export const GAS_HOLES = [
  { x: -0.17, y: 0.14, r: 0.15 },
  { x: 0.21, y: 0.2, r: 0.1 },
  { x: 0.09, y: -0.2, r: 0.125 },
].map(({ x, y, r }) => ({ at: new Vector3(x, y, FACE), r }))

/** Little craters that gas puffs out of. */
const gasHoles = (soil: string): Mesh[] => [
  solid(once('dig-gas-rims', () => mergeGeometries(GAS_HOLES.map(({ at, r }) => new TorusGeometry(r, 0.05, 10, 28).translate(at.x, at.y, at.z - 0.02)))), paint(mix(soil, '#ffffff', 0.45), 'rock')),
  solid(once('dig-gas-holes', () => mergeGeometries(GAS_HOLES.map(({ at, r }) => new SphereGeometry(r, 20, 12).scale(1, 1, 0.3).translate(at.x, at.y, at.z - 0.02)))), paint(DARK, 'cloth')),
]
