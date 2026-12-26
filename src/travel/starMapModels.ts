import { BoxGeometry, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, RingGeometry, Shape, ShapeGeometry, SphereGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { drum, paint, solid } from '../world/paint'
import { CROSSING, pointAt, STONE, type Slot } from './starMapPlan'

const HALF_WIDE = 0.29
const THICK = 0.13
const GLOW = '#a8fff0'
/** Space around each piece, so he can see where one ends. */
const CRACK = 0.035

const glowing = (color = GLOW, opacity = 1) => new MeshBasicMaterial({ color, transparent: opacity < 1, opacity })

/** The front of the stone is at zero, and he looks at it from the front. */
export function stone(): Group {
  const rim = new RingGeometry(STONE - 0.1, STONE - 0.05, 96).translate(0, 0, 0.012)
  return new Group().add(solid(drum(STONE, -0.42, 0, 0.09, 96).rotateX(Math.PI / 2), paint('#4d4588', 'cloth')), new Mesh(rim, glowing('#7a6fd0')))
}

/** The pieces broke apart, so their ends are not straight. Two pieces that touch have the same break. */
const jag = (slot: Slot, far: number): number[] => [0, 1, 2, 3].map((i) => Math.sin(slot.angle * 7 + Math.round(far * 10) * 3.1 + i * 2.3) * 0.09)

/** `inset` makes it a bit smaller all around. */
function outline(slot: Slot, inset: number): Shape {
  const wide = HALF_WIDE - inset
  const sides = [-1, -1 / 3, 1 / 3, 1].map((side) => side * wide)
  const near = jag(slot, slot.from).map((by, i) => [slot.from + inset + by, sides[i]] as const)
  const far = jag(slot, slot.to).map((by, i) => [slot.to - inset + by, sides[i]] as const)
  const [first, ...rest] = [...near, ...far.reverse()]
  const shape = new Shape().moveTo(...first)
  rest.forEach((corner) => shape.lineTo(...corner))
  return shape.closePath()
}

/** Turns something drawn along a line to the right into its place on the stone. */
const onLine = (geometry: BufferGeometry, { angle }: Slot): BufferGeometry => geometry.rotateZ(angle).translate(CROSSING.x, CROSSING.y, 0)

/** A dark hole where a piece belongs. */
export function hole(slot: Slot): Group {
  const edge = new Mesh(onLine(new ShapeGeometry(outline(slot, 0)), slot).translate(0, 0, 0.006), glowing('#6f66b4'))
  const inside = new Mesh(onLine(new ShapeGeometry(outline(slot, CRACK)), slot).translate(0, 0, 0.012), glowing('#15112f'))
  return new Group().add(edge, inside)
}

/** Shiny metal with a glowing line, and marks that look like writing. */
export function piece(slot: Slot): Group {
  const plate = new ExtrudeGeometry(outline(slot, CRACK + 0.03), { depth: THICK, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 })
  const long = slot.to - slot.from
  const line = new BoxGeometry(long - 0.14, 0.05, 0.02).translate((slot.from + slot.to) / 2, 0, 0)
  const marks = [0.2, 0.36, 0.44, 0.68, 0.82].map((part, i) =>
    new BoxGeometry(0.035, i % 2 ? 0.1 : 0.17, 0.02).translate(slot.from + long * part, slot.moon.length % 2 === i % 2 ? 0.12 : -0.12, 0),
  )
  const light = onLine(mergeGeometries([line, ...marks]), slot).translate(0, 0, THICK + 0.04)
  return new Group().add(solid(onLine(plate, slot), paint('#5b9fc0')), new Mesh(light, glowing()))
}

/** The lines go on over the empty middle, and something shines where they cross. */
export function crossing(slots: Slot[]): { group: Group; shine: Mesh } {
  const rays = slots.filter((slot, i) => slots.findIndex(({ angle }) => angle === slot.angle) === i)
  const lines = rays.map((slot) => onLine(new BoxGeometry(slot.from, 0.05, 0.02).translate(slot.from / 2, 0, 0.05), slot))
  const middle = pointAt(0, 0)
  const spot = new Mesh(new SphereGeometry(0.17, 32, 20).translate(middle.x, middle.y, 0.08), glowing('#ff9be0'))
  const shine = new Mesh(new RingGeometry(0.3, 0.36, 64), glowing('#ff9be0', 0.8))
  shine.position.set(middle.x, middle.y, 0.09)
  return { group: new Group().add(new Mesh(mergeGeometries(lines), glowing()), spot, shine), shine }
}
