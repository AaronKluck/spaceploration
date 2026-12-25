import {
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  MeshPhysicalMaterial,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  type Material,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../core/once'
import { COLORS, drum, paint, solid } from '../world/paint'
import type { Design, PartKind } from './rules'
import { HEIGHTS, heightOf, restingPlace, type Slot } from './snapping'

const RADIUS = 0.42
const TANK_COLORS = { fuel: COLORS.red, iceFuel: '#4fbfd6', marsFuel: '#d9580c', oxygen: COLORS.blue }

// ---------- Shapes ----------

const pipe = (r: number, y0: number, y1: number): BufferGeometry =>
  new CylinderGeometry(r, r, y1 - y0, 64, 1, true).translate(0, (y0 + y1) / 2, 0)

/** Spins a curve into a shape. `outline` gives the radius from the bottom (0) to the top (1). */
function turned(y: number, tall: number, outline: (t: number) => number): BufferGeometry {
  const points = Array.from({ length: 33 }, (_, i) => new Vector2(Math.max(0.0001, outline(i / 32)), y + (i / 32) * tall))
  return new LatheGeometry(points, 64)
}

const nose = (r: number, y: number, tall: number): BufferGeometry => turned(y, tall, (t) => r * Math.cos((t * Math.PI) / 2) ** 0.72)
const bell = (top: number, bottom: number, tall: number): BufferGeometry => turned(0, tall, (t) => bottom + (top - bottom) * t ** 1.7)
const hoop = (r: number, thick: number, y: number): BufferGeometry =>
  new TorusGeometry(r, thick, 12, 64).rotateX(Math.PI / 2).translate(0, y, 0)

function finShapes(): BufferGeometry {
  const shape = new Shape()
  shape.moveTo(0.38, 1)
  shape.bezierCurveTo(0.56, 0.86, 0.9, 0.62, 0.95, 0.1)
  shape.quadraticCurveTo(0.96, 0, 0.88, 0.03)
  shape.bezierCurveTo(0.7, 0.18, 0.55, 0.28, 0.38, 0.32)
  const all = [0, 1, 2, 3].map((i) =>
    new ExtrudeGeometry(shape, { depth: 0.035, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 4, curveSegments: 20 })
      .translate(0, 0, -0.018)
      .rotateY(Math.PI / 4 + (i * Math.PI) / 2),
  )
  return mergeGeometries(all)
}

/** The window's metal frame, with a ring of bolts. */
function windowFrame(): BufferGeometry {
  const bolts = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2
    return new SphereGeometry(0.011, 10, 8).translate(Math.cos(a) * 0.166, 0.32 + Math.sin(a) * 0.166, 0.44)
  })
  return mergeGeometries([new TorusGeometry(0.165, 0.036, 16, 56).translate(0, 0.32, 0.405), ...bolts])
}

// ---------- Materials ----------

const metal = (): Material => paint(COLORS.metal, 'metal')
/** Seen from inside too, when a rocket flies overhead. */
const bellMetal = (): Material =>
  once('bell-metal', () => new MeshPhysicalMaterial({ color: COLORS.steel, metalness: 0.85, roughness: 0.32, side: DoubleSide }))
const glass = (): Material =>
  once('glass', () => new MeshPhysicalMaterial({ color: '#0f4f86', roughness: 0.04, metalness: 0.1, clearcoat: 1, emissive: '#1d6fa8', emissiveIntensity: 0.35 }))

type Badge = keyof typeof TANK_COLORS

/** A round picture on the front of each tank, so parts differ by more than color. */
function badgeMaterial(kind: Badge): MeshPhysicalMaterial {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const c = canvas.getContext('2d')!
  c.translate(128, 128)
  c.fillStyle = COLORS.white
  c.beginPath()
  c.arc(0, 0, 118, 0, Math.PI * 2)
  c.fill()
  const flame = (scale: number, color: string) => {
    c.fillStyle = color
    c.beginPath()
    c.moveTo(6 * scale, -88 * scale)
    c.bezierCurveTo(70 * scale, -30 * scale, 74 * scale, 10 * scale, 50 * scale, 48 * scale)
    c.bezierCurveTo(28 * scale, 78 * scale, -28 * scale, 78 * scale, -50 * scale, 48 * scale)
    c.bezierCurveTo(-72 * scale, 14 * scale, -52 * scale, -14 * scale, -34 * scale, -36 * scale)
    c.bezierCurveTo(-26 * scale, -12 * scale, -10 * scale, -30 * scale, 6 * scale, -88 * scale)
    c.fill()
  }
  if (kind === 'fuel') {
    flame(1, '#e8402f')
    c.translate(0, 24)
    flame(0.52, COLORS.yellow)
  } else if (kind === 'marsFuel') {
    c.fillStyle = '#db7040'
    c.beginPath()
    c.arc(0, 0, 74, 0, Math.PI * 2)
    c.fill()
    c.translate(0, 8)
    flame(0.6, '#fff1c9')
  } else if (kind === 'iceFuel') {
    c.strokeStyle = '#1f9fc4'
    c.lineWidth = 17
    c.lineCap = 'round'
    for (let i = 0; i < 6; i++) {
      c.rotate(Math.PI / 3)
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(0, -84)
      c.moveTo(-26, -76)
      c.lineTo(0, -50)
      c.lineTo(26, -76)
      c.stroke()
    }
  } else {
    // Three bubbles.
    c.strokeStyle = '#2f7de1'
    c.lineWidth = 17
    for (const [x, y, r] of [[-26, 18, 44], [44, -26, 28], [34, 52, 16]]) {
      c.beginPath()
      c.arc(x, y, r, 0, Math.PI * 2)
      c.stroke()
    }
  }
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return new MeshPhysicalMaterial({ map, transparent: true, roughness: 0.4, clearcoat: 0.6 })
}

// ---------- Parts ----------

function tank(kind: Badge): Group {
  const g = new Group()
  const color = TANK_COLORS[kind]
  const sticker = solid(
    once('sticker', () => new CylinderGeometry(RADIUS + 0.004, RADIUS + 0.004, 0.36, 24, 1, true, -0.43, 0.86).translate(0, 0.31, 0)),
    once(`badge-${kind}`, () => badgeMaterial(kind)),
  )
  sticker.castShadow = false
  g.add(
    solid(once('tank', () => pipe(RADIUS, 0.05, 0.57)), paint(color, 'panels')),
    solid(once('joint', () => drum(RADIUS + 0.014, 0, 0.055, 0.016)), metal()),
    solid(once('tank-top', () => drum(RADIUS + 0.004, 0.545, 0.6)), color),
    sticker,
  )
  return g
}

/** One part on its own, standing on y = 0. */
export function partModel(kind: PartKind): Group {
  const g = new Group()
  switch (kind) {
    case 'engine':
      return g.add(
        solid(once('bell', () => bell(0.15, 0.34, 0.34)), bellMetal()),
        solid(once('mount', () => mergeGeometries([
          drum(RADIUS, 0.3, 0.52, 0.03),
          ...[0.05, 0.13, 0.21].map((y) => hoop(0.138 + 0.19 * (1 - y / 0.34) ** 1.05, 0.011, y)),
        ])), metal()),
        solid(once('mount-ring', () => hoop(RADIUS - 0.012, 0.03, 0.41)), COLORS.yellow),
      )
    case 'cabin':
      return g.add(
        solid(once('hull', () => pipe(RADIUS, 0.05, 0.6)), paint(COLORS.white, 'panels')),
        solid(once('joint', () => drum(RADIUS + 0.014, 0, 0.055, 0.016)), metal()),
        solid(once('collar', () => drum(RADIUS + 0.006, 0.58, 0.635, 0.012)), COLORS.red),
        solid(once('nose', () => nose(RADIUS, 0.63, 0.56)), COLORS.yellow),
        solid(once('tip', () => new SphereGeometry(0.026, 20, 14).translate(0, 1.19, 0)), metal()),
        solid(once('frame', windowFrame), metal()),
        solid(once('window', () => new SphereGeometry(0.155, 36, 24).scale(1, 1, 0.36).translate(0, 0.32, 0.4)), glass()),
      )
    case 'separator':
      return g.add(
        solid(once('split', () => drum(RADIUS + 0.02, 0, 0.16)), COLORS.yellow),
        solid(once('split-line', () => drum(RADIUS + 0.032, 0.055, 0.105, 0.012)), metal()),
      )
    case 'fins':
      return g.add(solid(once('fins', finShapes), COLORS.yellow))
    case 'booster':
      return g.add(
        solid(once('b-body', () => pipe(0.18, 0.22, 1.15)), paint(COLORS.white, 'panels')),
        solid(once('b-joint', () => mergeGeometries([drum(0.19, 0.18, 0.24, 0.014), bell(0.08, 0.15, 0.19)])), metal()),
        solid(once('b-red', () => mergeGeometries([drum(0.186, 0.44, 0.58, 0.008), nose(0.18, 1.14, 0.32)])), COLORS.red),
      )
    default:
      return tank(kind)
  }
}

export interface PlacedPart {
  slot: Slot
  kind: PartKind
  group: Group
  /** Where it rests on the rocket. */
  x: number
  y: number
}

export interface RocketModel {
  group: Group
  parts: PlacedPart[]
  height: number
}

/** The whole rocket, standing on y = 0. */
export function rocketModel(d: Design): RocketModel {
  const group = new Group()
  const parts: PlacedPart[] = []
  const place = (slot: Slot, kind: PartKind) => {
    const { x, y } = restingPlace(d, slot)
    const part = partModel(kind)
    part.position.set(x, y, 0)
    group.add(part)
    parts.push({ slot, kind, group: part, x, y })
  }
  d.stack.forEach((kind, index) => place({ at: 'stack', index }, kind))
  if (d.left) place({ at: 'left' }, 'booster')
  if (d.right) place({ at: 'right' }, 'booster')
  if (d.fins) place({ at: 'fins' }, 'fins')
  return { group, parts, height: Math.max(heightOf(d.stack), d.left || d.right ? HEIGHTS.booster : 0) }
}
