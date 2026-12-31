import {
  CapsuleGeometry,
  CircleGeometry,
  ConeGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Mesh,
  MeshBasicMaterial,
  Path,
  Shape,
  SphereGeometry,
  TorusGeometry,
  type BufferGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { once } from '../core/once'
import { quality } from '../core/quality'
import { COLORS, grainByPlace, mix, paint, solid } from '../world/paint'
import { roughen } from '../world/terrain'
import { OOZE_HOLDS, type Cell, type Kind } from './digBoard'

/** Blocks that only some digs have. The first piece of every block is its body, which also colors the rocks that fly off. */

const FACE = 0.5
const GATE_GLOW = '#48e6ff'

type Make = (cell: Cell, soil: string, which: number) => Mesh[]

/** Soft, with ripples from the wind, and much paler than the ground. */
const sand: Make = (_, soil, which) => [solid(once(`dig-sand-${which % 3}`, () => ripples(which % 3)), paint(mix(soil, '#ffe9b8', 0.6), 'cloth'))]

function ripples(shift: number): BufferGeometry {
  const box = new RoundedBoxGeometry(0.97, 0.97, 0.9, quality.light ? 7 : 14, 0.2)
  const p = box.getAttribute('position')
  for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0.3) p.setZ(i, p.getZ(i) + Math.sin(p.getY(i) * 24 + Math.sin(p.getX(i) * 5 + shift * 2) * 1.4) * 0.045)
  box.computeVertexNormals()
  return grainByPlace(box, 3, shift)
}

/** Smooth, soft and shiny, as if somebody had squeezed it out of a tube. */
const ooze: Make = (_, soil, which) => [
  solid(once(`dig-ooze-${which % 3}`, () => roughen(new RoundedBoxGeometry(1, 1, 0.9, quality.light ? 5 : 9, 0.3), 0.05, 1.3, which * 7)), softIce(soil)),
]

const softIce = (soil: string) => paint(mix(soil, '#f2fbff', 0.85), 'frost')

/** A little gate like the giant one, in dark stone. */
const gate: Make = () => [
  solid(once('dig-gate', () => new RoundedBoxGeometry(0.94, 0.94, 0.94, 4, 0.1)), paint('#39446b', 'rock')),
  solid(once('dig-gate-ring', () => new TorusGeometry(0.29, 0.065, 12, 40).translate(0, 0, FACE)), paint(COLORS.yellow, 'metal')),
  new Mesh(once('dig-gate-hole', () => new CircleGeometry(0.27, 40).translate(0, 0, FACE + 0.005)), glow(GATE_GLOW)),
]

/** Somebody's front door, with somebody in it. The arrow shows where it wants to go. */
const burrow: Make = (cell, soil) => {
  const arrow = new Mesh(once('dig-arrow', arrowShape), glow('#fff27a'))
  arrow.rotation.z = turnOf(cell.way)
  return [
    solid(once('dig-burrow', () => new RoundedBoxGeometry(0.94, 0.94, 0.94, 4, 0.16)), paint(mix(soil, '#1a1030', 0.35), 'rock')),
    new Mesh(once('dig-burrow-hole', () => new CircleGeometry(0.37, 32).translate(0, 0, FACE)), paint('#120c1a', 'cloth')),
    arrow,
    ...digger(cell.way),
  ]
}

/** An arrow points to the right by itself. */
const turnOf = (way: Cell['way']): number => (way === 0 ? -Math.PI / 2 : way > 0 ? 0 : Math.PI)

function arrowShape(): BufferGeometry {
  const s = new Shape()
  s.moveTo(0.3, 0.13)
  s.lineTo(0.47, 0)
  s.lineTo(0.3, -0.13)
  s.closePath()
  return new ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false }).translate(0, 0, FACE + 0.02)
}

/** A round, fuzzy little animal with a drill for a nose. */
export function digger(way: Cell['way']): Mesh[] {
  const nose = solid(once('digger-nose', () => new ConeGeometry(0.075, 0.2, 14, 1).rotateZ(-Math.PI / 2).translate(0.23, 0, 0)), paint('#ffd23e', 'metal'))
  nose.rotation.z = turnOf(way)
  nose.position.z = 0.1
  const eyes = [-0.075, 0.075].flatMap((x) => {
    const white = solid(once('digger-eye', () => new SphereGeometry(0.062, 14, 10)), paint(COLORS.white))
    white.position.set(x, 0.09, 0.16)
    const dark = solid(once('digger-pupil', () => new SphereGeometry(0.03, 10, 8)), paint(COLORS.dark))
    dark.position.set(x, 0.09, 0.212)
    return [white, dark]
  })
  const body = solid(once('digger-body', () => new CapsuleGeometry(0.19, 0.06, 8, 20).rotateZ(Math.PI / 2)), paint('#ff6fae', 'cloth'))
  const parts = [body, nose, ...eyes]
  for (const part of parts) part.position.z += FACE + 0.02
  return parts
}

export const SPECIAL: Partial<Record<Kind, Make>> = { sand, ooze, gate, burrow }

const glow = (color: string): MeshBasicMaterial => once(`dig-glow-${color}`, () => new MeshBasicMaterial({ color, side: DoubleSide, toneMapped: false }))

/** Soft ice creeps in from the edge of a hole. Nothing while it is still wide open. */
export function creep(left: number, soil: string): Mesh | undefined {
  if (left >= OOZE_HOLDS) return undefined
  const mesh = solid(once(`dig-creep-${left}`, () => rim(0.12 + 0.24 * (left / OOZE_HOLDS))), softIce(soil))
  mesh.castShadow = false
  return mesh
}

/** A round hole in a square. */
function rim(r: number): BufferGeometry {
  const half = 0.5
  const s = new Shape()
  s.moveTo(-half, -half)
  s.lineTo(half, -half)
  s.lineTo(half, half)
  s.lineTo(-half, half)
  s.closePath()
  s.holes.push(new Path().absarc(0, 0, r, 0, Math.PI * 2))
  return new ExtrudeGeometry(s, { depth: 0.3, bevelSize: 0.05, bevelThickness: 0.08, bevelOffset: -0.05, curveSegments: 24 }).translate(0, 0, 0.02)
}
