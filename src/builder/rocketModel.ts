import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  Float32BufferAttribute,
  LatheGeometry,
  MeshPhysicalMaterial,
  Object3D,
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
import { HEIGHTS, restingPlace, type Slot } from './snapping'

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

/** Round tanks of xenon gas, in a ring. */
function gasTanks(): BufferGeometry {
  const around = Array.from({ length: 8 }, (_, i) => {
    const a = ((i + 0.5) / 8) * Math.PI * 2
    return new SphereGeometry(0.118, 24, 16).translate(Math.cos(a) * 0.285, 0.335, Math.sin(a) * 0.285)
  })
  return mergeGeometries(around)
}

// ---------- Materials ----------

const metal = (): Material => paint(COLORS.metal, 'metal')
/** Seen from inside too, when a rocket flies overhead. */
const bellMetal = (): Material =>
  once('bell-metal', () => new MeshPhysicalMaterial({ color: COLORS.steel, metalness: 0.85, roughness: 0.32, side: DoubleSide }))
const glass = (): Material =>
  once('glass', () => new MeshPhysicalMaterial({ color: '#0f4f86', roughness: 0.04, metalness: 0.1, clearcoat: 1, emissive: '#1d6fa8', emissiveIntensity: 0.35 }))

const ionGlow = (): Material =>
  once('ion-glow', () => new MeshPhysicalMaterial({ color: '#0a2a66', emissive: '#1463ff', emissiveIntensity: 2 }))

/** As hot as the Sun, so it glows. */
const plasma = (): Material =>
  once('plasma', () => new MeshPhysicalMaterial({ color: '#5a1470', emissive: '#ff4fd0', emissiveIntensity: 2.2, roughness: 0.3 }))

/** Strong magnets all around the glowing middle, because nothing else could hold something that hot. */
function magnets(): BufferGeometry {
  const rings = [0.26, 0.38, 0.5, 0.62].map((y) => new TorusGeometry(0.33, 0.052, 16, 56).rotateX(Math.PI / 2).translate(0, y, 0))
  const rods = Array.from({ length: 4 }, (_, i) => new CylinderGeometry(0.026, 0.026, 0.5, 12).translate(0.375, 0.44, 0).rotateY(Math.PI / 4 + (i * Math.PI) / 2))
  return mergeGeometries([...rings, ...rods])
}

/** Dark blue squares with thin silver lines. */
const solarCells = (): Material =>
  once('solar-cells', () => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 128
    const c = canvas.getContext('2d')!
    c.fillStyle = '#aeb9cc'
    c.fillRect(0, 0, 512, 128)
    for (let x = 0; x < 16; x++) {
      for (let y = 0; y < 4; y++) {
        c.fillStyle = (x + y) % 2 ? '#12307c' : '#173a90'
        c.fillRect(x * 32 + 2, y * 32 + 2, 28, 28)
      }
    }
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    map.anisotropy = 8
    return new MeshPhysicalMaterial({ map, roughness: 0.25, metalness: 0.3, clearcoat: 0.8 })
  })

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

const WING = 'solar-wing'
const WING_LENGTH = 1.7

/** Folded flat against the side. Opens out along x. */
function solarWing(side: 1 | -1): Object3D {
  const wing = solid(once('solar-wing', () => new BoxGeometry(WING_LENGTH, 0.34, 0.02).translate(WING_LENGTH / 2, 0, 0)), solarCells())
  wing.name = WING
  wing.position.set(side * 0.4, 0.34, 0)
  wing.rotation.y = side < 0 ? Math.PI : 0
  return wing
}

/** Wings big enough to work far from the Sun, folded up against both sides of the rocket. */
function giantWings(): Object3D[] {
  const TALL = 0.86
  return ([1, -1] as const).flatMap((side) => {
    const wing = solid(once('giant-wing', () => new BoxGeometry(3.3, TALL, 0.03).translate(1.65, 0, 0)), solarCells())
    wing.name = WING
    wing.position.set(side * 0.56, 0.62, 0)
    wing.rotation.y = side < 0 ? Math.PI : 0
    const box = solid(once('wing-box', () => mergeGeometries([
      new BoxGeometry(0.14, TALL + 0.08, 0.36),
      new BoxGeometry(0.16, 0.06, 0.1).translate(-0.1, 0.25, 0),
      new BoxGeometry(0.16, 0.06, 0.1).translate(-0.1, -0.25, 0),
    ])), metal())
    box.position.copy(wing.position).setX(side * 0.54)
    box.rotation.y = wing.rotation.y
    return [box, wing]
  })
}

const warm = (): Material =>
  once('warm-metal', () => new MeshPhysicalMaterial({ color: '#7a1c04', emissive: '#ff4a08', emissiveIntensity: 1.5, roughness: 0.6 }))

/** A black can with cooling fins on each side of the rocket, like the ones on Cassini. The metal inside stays warm for years. */
function batteries(): Object3D[] {
  return [1, -1].map((side) => {
    const can = new Group().add(
      solid(once('battery-fins', () => mergeGeometries(Array.from({ length: 6 }, (_, i) => new BoxGeometry(0.3, 0.44, 0.014).translate(0, 0, 0).rotateY((i * Math.PI) / 6)))), paint('#33363f', 'metal')),
      solid(once('battery-heart', () => new CylinderGeometry(0.095, 0.095, 0.4, 28)), warm()),
      solid(once('battery-caps', () => mergeGeometries([drum(0.13, 0.2, 0.27, 0.016), drum(0.13, -0.27, -0.2, 0.016)])), paint(COLORS.white)),
      solid(once('battery-arm', () => new BoxGeometry(0.12, 0.08, 0.1).translate(-0.15, 0, 0)), metal()),
    )
    can.position.set(side * 0.6, 0.31, 0)
    can.rotation.y = side < 0 ? Math.PI : 0
    return can
  })
}

/** Folds solar wings in (0) or out (1). They make an ion engine's electricity, so it needs them out to run. */
export function openWings(model: Object3D, open: number): void {
  model.traverse((o) => {
    if (o.name === WING) o.scale.x = 0.03 + 0.97 * open
  })
}

const SAIL = 'light-sail'
/** From the middle of the sail to each corner. */
const SAIL_REACH = 4.6

/** Shiny foil on both sides, thinner than paper. */
const sailFoil = (): Material =>
  once('sail-foil', () => new MeshPhysicalMaterial({ color: '#f3f6ff', metalness: 0.85, roughness: 0.26, emissive: '#c4d2ee', emissiveIntensity: 0.5, side: DoubleSide }))

/** Four triangles of foil between four long poles. Each one sags a little, so that the light plays on it. */
function sailShape(): BufferGeometry {
  const points: number[] = []
  const corner = (i: number) => [Math.cos((i * Math.PI) / 2) * SAIL_REACH, Math.sin((i * Math.PI) / 2) * SAIL_REACH]
  for (let i = 0; i < 4; i++) {
    const [[ax, ay], [bx, by]] = [corner(i + 0.02), corner(i + 0.98)]
    const [mx, my] = [((ax + bx) / 2) * 0.93, ((ay + by) / 2) * 0.93]
    const middle = [mx * 0.62, my * 0.62, -0.16]
    const around = [[0.05 * ax, 0.05 * ay, 0], [ax, ay, 0], [mx, my, -0.06], [bx, by, 0], [0.05 * bx, 0.05 * by, 0]]
    around.forEach((p, j) => points.push(...middle, ...p, ...around[(j + 1) % around.length]))
  }
  const shape = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(points, 3))
  shape.computeVertexNormals()
  return shape
}

/** Folded away inside its box. It opens tipped toward us, so that he can see how big it is. */
function sail(): Group {
  const poles = [0, 1].map((i) => new CylinderGeometry(0.022, 0.022, SAIL_REACH * 2, 8).rotateZ((i * Math.PI) / 2))
  const g = new Group().add(solid(once('sail', sailShape), sailFoil()), solid(once('sail-poles', () => mergeGeometries(poles)), COLORS.dark))
  g.name = SAIL
  g.position.set(0, 0.18, -0.5)
  g.rotation.set(-0.75, 0, 0)
  return g
}

/** Opens a light sail, from folded away (0) to all the way out (1). */
export function openSail(model: Object3D, open: number): void {
  model.traverse((o) => {
    if (o.name !== SAIL) return
    o.visible = open > 0.02
    o.scale.setScalar(Math.max(0.01, open))
  })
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
    case 'ionEngine':
      g.add(
        solid(once('ion-bell', () => mergeGeometries([bell(0.3, 0.27, 0.17), hoop(0.27, 0.022, 0.02)])), bellMetal()),
        solid(once('ion-ring', () => mergeGeometries([drum(0.25, 0.03, 0.06, 0.01), hoop(0.292, 0.016, 0.1)])), ionGlow()),
        solid(once('ion-plates', () => mergeGeometries([drum(0.37, 0.16, 0.21, 0.016), drum(RADIUS, 0.46, 0.56, 0.02)])), metal()),
        solid(once('ion-tanks', gasTanks), paint('#e8a93a', 'foil')),
        solarWing(1),
        solarWing(-1),
      )
      openWings(g, 0)
      return g
    case 'fusionEngine':
      return g.add(
        solid(once('fusion-bell', () => mergeGeometries([bell(0.12, 0.3, 0.2), hoop(0.3, 0.018, 0.012)])), bellMetal()),
        solid(once('fusion-heart', () => new CylinderGeometry(0.2, 0.2, 0.46, 40).translate(0, 0.44, 0)), plasma()),
        solid(once('fusion-magnets', magnets), '#d98a34'),
        solid(once('fusion-plates', () => mergeGeometries([drum(0.38, 0.17, 0.22, 0.016), drum(RADIUS, 0.68, 0.78, 0.02)])), metal()),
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
    case 'sunShield':
      return g.add(
        solid(once('shield', () => turned(0.05, 0.2, (t) => 0.62 * Math.cos((t * Math.PI) / 2) ** 0.6)), COLORS.white),
        solid(once('shield-rim', () => mergeGeometries([hoop(0.615, 0.03, 0.05), drum(0.6, 0.03, 0.06, 0.01), drum(0.2, 0, 0.05, 0.02)])), paint('#e8a93a', 'foil')),
      )
    case 'lightSail':
      g.add(
        solid(once('sail-box', () => pipe(RADIUS - 0.03, 0.05, 0.31)), paint('#e9edf5', 'foil')),
        solid(once('sail-lids', () => mergeGeometries([drum(RADIUS + 0.014, 0, 0.055, 0.016), drum(RADIUS + 0.004, 0.305, 0.36, 0.016)])), metal()),
        solid(once('sail-rolls', () => mergeGeometries([0, 1, 2, 3].map((i) => new CylinderGeometry(0.075, 0.075, 0.25, 16).translate(0.36, 0.18, 0).rotateY(Math.PI / 4 + (i * Math.PI) / 2)))), COLORS.yellow),
        sail(),
      )
      openSail(g, 0)
      return g
    case 'solarWings':
      g.add(...giantWings())
      openWings(g, 0)
      return g
    case 'nuclearBattery':
      return g.add(...batteries())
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
  if (d.shield) place({ at: 'shield' }, 'sunShield')
  if (d.wings) place({ at: 'wings' }, 'solarWings')
  if (d.battery) place({ at: 'battery' }, 'nuclearBattery')
  const tops = parts.filter((p) => p.kind !== 'fins').map((p) => p.y + HEIGHTS[p.kind])
  return { group, parts, height: Math.max(0, ...tops) }
}
