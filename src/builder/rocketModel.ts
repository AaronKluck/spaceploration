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
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { solid } from '../world/toy'
import type { Design, PartKind, Slot, StackPart } from './rules'

const RADIUS = 0.42
const HEIGHTS: Record<StackPart, number> = {
  engine: 0.52,
  fuel: 0.6,
  iceFuel: 0.6,
  marsFuel: 0.6,
  oxygen: 0.6,
  separator: 0.16,
  cabin: 1.2,
}
const METAL = '#4a4f5c'
const CREAM = '#fbf6ea'
const YELLOW = '#ffc21f'
const TANK_COLORS = { fuel: '#e8402f', iceFuel: '#8fe6f2', marsFuel: '#f08a24', oxygen: '#2f7de1' }

/** A drum with softened edges. */
function drum(radius: number, y0: number, y1: number, bevel = 0.05): BufferGeometry {
  const pts = [new Vector2(0, y0)]
  for (let i = 0; i <= 4; i++) {
    const a = (i / 4) * (Math.PI / 2)
    pts.push(new Vector2(radius - bevel + Math.sin(a) * bevel, y0 + bevel - Math.cos(a) * bevel))
  }
  for (let i = 0; i <= 4; i++) {
    const a = (i / 4) * (Math.PI / 2)
    pts.push(new Vector2(radius - bevel + Math.cos(a) * bevel, y1 - bevel + Math.sin(a) * bevel))
  }
  pts.push(new Vector2(0, y1))
  return new LatheGeometry(pts, 36)
}

function noseCone(radius: number, y0: number, height: number): BufferGeometry {
  const pts = [new Vector2(0, y0)]
  for (let i = 0; i <= 14; i++) {
    const t = i / 14
    pts.push(new Vector2(radius * Math.sqrt(1 - t * t) * (1 - 0.25 * t), y0 + t * height))
  }
  return new LatheGeometry(pts, 36)
}

/** Knobs around the side, leaving the front clear for the picture. */
function knobs(): BufferGeometry {
  const all: BufferGeometry[] = []
  for (const y of [0.18, 0.44]) {
    for (let i = 0; i < 8; i++) {
      const g = new CylinderGeometry(0.05, 0.05, 0.06, 12)
      g.rotateZ(-Math.PI / 2)
      g.translate(RADIUS + 0.02, y, 0)
      // From 50 degrees right of the front, round the back, to 50 degrees left.
      g.rotateY(-Math.PI / 2 + ((50 + (i / 7) * 260) * Math.PI) / 180)
      all.push(g)
    }
  }
  return mergeGeometries(all)
}

function finShapes(): BufferGeometry {
  const shape = new Shape()
  shape.moveTo(0.36, 0.95)
  shape.lineTo(0.92, 0.3)
  shape.lineTo(0.92, 0.02)
  shape.lineTo(0.36, 0.3)
  const all: BufferGeometry[] = []
  for (let i = 0; i < 4; i++) {
    const g = new ExtrudeGeometry(shape, { depth: 0.06, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 })
    g.translate(0, 0, -0.03)
    g.rotateY(Math.PI / 4 + (i * Math.PI) / 2)
    all.push(g)
  }
  return mergeGeometries(all)
}

type Badge = keyof typeof TANK_COLORS

/** A round picture on the front of each tank, so parts differ by more than color. */
function badgeMaterial(kind: Badge): MeshPhysicalMaterial {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const c = canvas.getContext('2d')!
  c.translate(128, 128)
  c.fillStyle = CREAM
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
    flame(0.52, YELLOW)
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

const cache = new Map<string, unknown>()
/** Makes something once and reuses it, since rockets are rebuilt on every tap. */
function once<T>(key: string, make: () => T): T {
  if (!cache.has(key)) cache.set(key, make())
  return cache.get(key) as T
}

function glass(): MeshPhysicalMaterial {
  return once('glass', () => new MeshPhysicalMaterial({ color: '#7fe3ff', roughness: 0.05, clearcoat: 1 }))
}

function tank(kind: Badge): Group {
  const g = new Group()
  const color = TANK_COLORS[kind]
  g.add(
    solid(once('tank', () => drum(RADIUS, 0.03, 0.6)), color),
    solid(once('ring', () => drum(RADIUS + 0.025, 0, 0.07, 0.025)), METAL),
    solid(once('knobs', knobs), color),
  )
  const patch = solid(
    once('patch', () => new CylinderGeometry(RADIUS + 0.006, RADIUS + 0.006, 0.4, 16, 1, true, -0.475, 0.95).translate(0, 0.33, 0)),
    once(`badge-${kind}`, () => badgeMaterial(kind)),
  )
  patch.castShadow = false
  g.add(patch)
  return g
}

/** One part on its own, standing on y = 0. */
export function partModel(kind: PartKind): Group {
  const g = new Group()
  switch (kind) {
    case 'engine':
      g.add(
        solid(once('bell', () => {
          const open = new CylinderGeometry(0.17, 0.35, 0.34, 32, 1, true).translate(0, 0.17, 0)
          return open
        }), once('bell-metal', () => new MeshPhysicalMaterial({ color: '#9aa1b2', metalness: 0.6, roughness: 0.3, side: DoubleSide }))),
        solid(once('mount', () => drum(RADIUS, 0.3, 0.52)), METAL),
        solid(once('mount-ring', () => new TorusGeometry(RADIUS - 0.02, 0.035, 10, 36).rotateX(Math.PI / 2).translate(0, 0.41, 0)), YELLOW),
      )
      return g
    case 'cabin':
      g.add(
        solid(once('hull', () => drum(RADIUS, 0, 0.6)), CREAM),
        solid(once('nose', () => noseCone(RADIUS, 0.58, 0.62)), YELLOW),
        solid(once('frame', () => new TorusGeometry(0.16, 0.045, 14, 32).translate(0, 0.31, 0.41)), METAL),
        solid(once('window', () => new SphereGeometry(0.15, 24, 16).scale(1, 1, 0.45).translate(0, 0.31, 0.4)), glass()),
      )
      return g
    case 'separator':
      g.add(
        solid(once('split', () => drum(RADIUS + 0.03, 0, 0.16, 0.03)), YELLOW),
        solid(once('split-line', () => drum(RADIUS + 0.045, 0.06, 0.1, 0.015)), METAL),
      )
      return g
    case 'fins':
      g.add(solid(once('fins', finShapes), YELLOW))
      return g
    case 'booster':
      g.add(
        solid(once('b-body', () => drum(0.18, 0.2, 1.15, 0.04)), CREAM),
        solid(once('b-band', () => drum(0.186, 0.42, 0.56, 0.01)), '#e8402f'),
        solid(once('b-nose', () => noseCone(0.18, 1.14, 0.3)), '#e8402f'),
        solid(once('b-bell', () => new CylinderGeometry(0.09, 0.15, 0.18, 20).translate(0, 0.12, 0)), METAL),
      )
      return g
    default:
      return tank(kind)
  }
}

export interface PlacedPart {
  slot: Slot
  kind: PartKind
  group: Group
  /** Resting height. */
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
  const place = (slot: Slot, kind: PartKind, x: number, y: number) => {
    const part = partModel(kind)
    part.position.set(x, y, 0)
    part.userData.slot = slot
    group.add(part)
    parts.push({ slot, kind, group: part, y })
  }
  let y = 0
  d.stack.forEach((kind, index) => {
    place({ at: 'stack', index }, kind, 0, y)
    y += HEIGHTS[kind]
  })
  if (d.left) place({ at: 'left' }, 'booster', -0.63, 0)
  if (d.right) place({ at: 'right' }, 'booster', 0.63, 0)
  if (d.fins) place({ at: 'fins' }, 'fins', 0, 0)
  return { group, parts, height: Math.max(y, d.left || d.right ? 1.45 : 0) }
}
