import {
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  Object3D,
  PlaneGeometry,
  RingGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  type BufferGeometry,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../core/once'
import { drum, paint, solid } from '../world/paint'
import { MAP, type Line, type Point } from './tugSky'

const BRASS = '#d9a441'
/** Paper sticks out past the map a bit. */
const PAPER = { x: MAP.x * 2 + 0.7, y: MAP.y * 2 + 0.7 }

/** Where things lie on top of each other, from the paper up. */
const HEIGHT = { hole: 0.012, pencil: 0.022, ring: 0.03 }

const flat = (geometry: BufferGeometry, material: MeshBasicMaterial | MeshPhysicalMaterial, z: number): Mesh => {
  const mesh = new Mesh(geometry, material)
  mesh.position.z = z
  mesh.raycast = () => undefined
  return mesh
}

function picture(name: string, width: number, height: number, draw: (c: CanvasRenderingContext2D) => void): CanvasTexture {
  return once(name, () => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    draw(canvas.getContext('2d')!)
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    map.anisotropy = 8
    return map
  })
}

const chance = (i: number): number => Math.abs(Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1

/** Dark blue paper with a grid, faint stars and pencil marks, like an old star chart. */
const chart = (): CanvasTexture =>
  picture('star-chart', 2048, Math.round((2048 * PAPER.y) / PAPER.x), (c) => {
    const { width: w, height: h } = c.canvas
    c.fillStyle = '#1b3a74'
    c.fillRect(0, 0, w, h)
    // Older paper is lighter in some places.
    for (let i = 0; i < 40; i++) {
      const [x, y, r] = [chance(i) * w, chance(i + 50) * h, 120 + chance(i + 90) * 260]
      const spot = c.createRadialGradient(x, y, 0, x, y, r)
      spot.addColorStop(0, i % 2 ? 'rgba(90, 130, 200, 0.10)' : 'rgba(6, 14, 44, 0.14)')
      spot.addColorStop(1, 'rgba(0, 0, 0, 0)')
      c.fillStyle = spot
      c.fillRect(x - r, y - r, r * 2, r * 2)
    }
    const unit = w / PAPER.x
    c.strokeStyle = 'rgba(190, 214, 255, 0.16)'
    c.lineWidth = 2
    for (let x = -MAP.x; x <= MAP.x; x += 1.5) line(c, w / 2 + x * unit, h / 2 - MAP.y * unit, w / 2 + x * unit, h / 2 + MAP.y * unit)
    for (let y = -3; y <= 3; y += 1.5) line(c, w / 2 - MAP.x * unit, h / 2 + y * unit, w / 2 + MAP.x * unit, h / 2 + y * unit)
    c.strokeStyle = 'rgba(214, 228, 255, 0.5)'
    c.lineWidth = 5
    c.strokeRect(w / 2 - MAP.x * unit, h / 2 - MAP.y * unit, MAP.x * 2 * unit, MAP.y * 2 * unit)
    for (let i = 0; i < 210; i++) {
      c.fillStyle = `rgba(235, 242, 255, ${0.16 + chance(i + 400) * 0.34})`
      c.beginPath()
      c.arc(chance(i + 200) * w, chance(i + 300) * h, 1.2 + chance(i + 500) * 3, 0, Math.PI * 2)
      c.fill()
    }
  })

function line(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number): void {
  c.beginPath()
  c.moveTo(x0, y0)
  c.lineTo(x1, y1)
  c.stroke()
}

const wood = (): CanvasTexture =>
  picture('desk-wood', 1024, 1024, (c) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = ['#6d4024', '#75472a', '#683b21', '#7a4b2d'][Math.floor(chance(i) * 4)]
      c.fillRect(0, i * 128, 1024, 128)
      for (let j = 0; j < 26; j++) {
        c.strokeStyle = `rgba(38, 18, 8, ${0.08 + chance(i * 40 + j) * 0.2})`
        c.lineWidth = 1 + chance(j) * 3
        const y = i * 128 + chance(i * 70 + j) * 126
        c.beginPath()
        c.moveTo(0, y)
        c.bezierCurveTo(340, y + (chance(j + i) - 0.5) * 22, 680, y + (chance(j + i + 9) - 0.5) * 22, 1024, y)
        c.stroke()
      }
      c.fillStyle = 'rgba(20, 8, 3, 0.7)'
      c.fillRect(0, i * 128, 1024, 4)
    }
  })

/** The desk, with the star chart on it. */
export function desk(): Group {
  const top = flat(new PlaneGeometry(46, 46), new MeshPhysicalMaterial({ map: wood(), roughness: 0.55, clearcoat: 0.2 }), -0.08)
  const paper = solid(new BoxGeometry(PAPER.x, PAPER.y, 0.05).translate(0, 0, -0.026), new MeshPhysicalMaterial({ map: chart(), roughness: 0.95 }))
  top.receiveShadow = true
  return new Group().add(top, paper, ...tools())
}

/** A real pencil and a brass ruler, lying around. */
function tools(): Object3D[] {
  const pencil = new Group().add(
    solid(new CylinderGeometry(0.1, 0.1, 2.6, 6), '#f0a51c'),
    solid(new CylinderGeometry(0.1, 0.02, 0.34, 6).translate(0, -1.47, 0), '#f1d3a4'),
    solid(new CylinderGeometry(0.03, 0.005, 0.1, 6).translate(0, -1.62, 0), '#20242c'),
    solid(new CylinderGeometry(0.105, 0.105, 0.3, 16).translate(0, 1.42, 0), '#e8697c'),
  )
  pencil.position.set(3.4, -MAP.y - 0.82, 0.05)
  pencil.rotation.z = 1.42
  const ruler = solid(new BoxGeometry(4.2, 0.42, 0.06), paint(BRASS, 'metal'))
  ruler.position.set(-1.6, MAP.y + 0.8, 0)
  ruler.rotation.z = 0.05
  return [pencil, ruler]
}

/** An empty ring: this is where the ball of ice should be. */
export function homeRing(at: Point, color: string): Mesh {
  const ring = flat(once('home-ring', () => dashes(0.4, 0.05, 10)), once(`ring-${color}`, () => new MeshBasicMaterial({ color })), HEIGHT.ring)
  ring.position.x = at.x
  ring.position.y = at.y
  return ring
}

function dashes(r: number, wide: number, count: number): BufferGeometry {
  const one = (Math.PI * 2) / count
  return mergeGeometries(Array.from({ length: count }, (_, i) => new RingGeometry(r - wide, r + wide, 6, 1, i * one, one * 0.62)))
}

/** A small number next to a ring: 1 for last night, and 2 for tonight. */
export function numberTag(number: number, at: Point, color: string): Mesh {
  const digit = picture(`tug-digit-${number}`, 128, 128, (c) => {
    c.fillStyle = '#fff'
    c.font = "bold 112px Andika, 'Comic Sans MS', sans-serif"
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(`${number}`, 64, 68)
  })
  const tag = flat(once('tug-digit', () => new PlaneGeometry(0.62, 0.62)), once(`tug-digit-${number}-look`, () => new MeshBasicMaterial({ map: digit, color, transparent: true, depthWrite: false })), HEIGHT.ring)
  tag.position.x = at.x
  tag.position.y = at.y
  return tag
}

/** A dot for every night, with a line between them, to show how the hidden world moves. */
export function trail(spots: Point[], colors: string[]): Group {
  const g = new Group()
  spots.forEach((at, i) => {
    const dot = flat(once('trail-dot', () => new CircleGeometry(0.2, 32)), new MeshBasicMaterial({ color: colors[i] }), HEIGHT.ring + 0.006)
    dot.position.x = at.x
    dot.position.y = at.y
    g.add(dot)
    if (!i) return
    const from = spots[i - 1]
    const long = Math.hypot(at.x - from.x, at.y - from.y)
    const angle = Math.atan2(at.y - from.y, at.x - from.x)
    for (let by = 0.45; by < long - 0.4; by += 0.3) {
      const dash = flat(once('trail-dash', () => new CircleGeometry(0.06, 12)), once('trail-dash-look', () => new MeshBasicMaterial({ color: '#ffffff' })), HEIGHT.ring + 0.004)
      dash.position.x = from.x + Math.cos(angle) * by
      dash.position.y = from.y + Math.sin(angle) * by
      g.add(dash)
    }
  })
  return g
}

/** A little robot spacecraft in gold foil, with two blue wings. */
export function probeModel(): Group {
  const wings = [-1, 1].map((side) => new BoxGeometry(0.42, 0.3, 0.03).translate(side * 0.4, 0, 0))
  const g = new Group().add(
    solid(once('probe-body', () => new BoxGeometry(0.32, 0.34, 0.3)), paint('#e0a72e', 'foil')),
    solid(once('probe-wings', () => mergeGeometries(wings)), paint('#2b56b8', 'panels')),
    solid(once('probe-dish', () => new CylinderGeometry(0.2, 0.07, 0.09, 28).rotateX(Math.PI / 2).translate(0, 0, 0.22)), '#f2f0ea'),
    solid(once('probe-tip', () => new CylinderGeometry(0.015, 0.015, 0.14, 8).rotateX(Math.PI / 2).translate(0, 0, 0.32)), '#d0220f'),
  )
  g.position.z = 0.3
  return g
}

/** Lumpy, frosty ice. */
export function iceBall(tint = '#e4f6ff', glow = '#3f9ddb'): Mesh {
  const shape = once('ice-ball', () => {
    const g = new IcosahedronGeometry(0.32, 2)
    const p = g.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
      const lump = 1 + 0.08 * Math.sin(x * 13 + 1) * Math.sin(y * 15) + 0.06 * Math.sin(z * 19 + 2)
      p.setXYZ(i, x * lump, y * lump, z * lump)
    }
    g.computeVertexNormals()
    return g
  })
  // It glows a bit, or it would look like gray rock in the lamp light.
  const ice = once(`ice-ball-${tint}`, () => new MeshPhysicalMaterial({ color: tint, emissive: glow, emissiveIntensity: 0.42, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.15, flatShading: true }))
  const ball = solid(shape, ice)
  ball.position.z = 0.28
  return ball
}

/** Points from the ring to the ball, for when he needs more help. */
export function arrow(from: Point, to: Point): Group {
  const paintIt = once('tug-arrow', () => new MeshBasicMaterial({ color: '#ffd23e' }))
  const head = once('tug-arrow-head', () => new CircleGeometry(0.24, 3))
  const g = new Group()
  const angle = Math.atan2(to.y - from.y, to.x - from.x)
  for (const by of [0.62, 1.0]) {
    const tip = flat(head, paintIt, HEIGHT.ring)
    tip.position.x = to.x + Math.cos(angle) * by
    tip.position.y = to.y + Math.sin(angle) * by
    tip.rotation.z = angle
    g.add(tip)
  }
  return g
}

/** How well he can see a pencil line, and one that is not aligned yet. */
const BRIGHT = 0.92
const DIM = 0.1

/** A line on the chart, from a ring to the edge, or to where it stops. */
export class PencilLine {
  readonly mesh: Mesh<BufferGeometry, MeshBasicMaterial>

  constructor() {
    const shape = once('pencil-line', () => new PlaneGeometry(1, 0.085).translate(0.5, 0, 0))
    this.mesh = new Mesh(shape, new MeshBasicMaterial({ color: '#fff3d0', transparent: true }))
    this.mesh.position.z = HEIGHT.pencil
    this.mesh.raycast = () => undefined
  }

  draw({ from, angle, long }: Line, color = '#fff3d0', isDim = false): void {
    this.mesh.position.x = from.x
    this.mesh.position.y = from.y
    this.mesh.rotation.z = angle
    this.mesh.scale.x = long ?? toEdge(from, angle)
    this.mesh.material.color.set(color)
    this.mesh.material.opacity = isDim ? DIM : BRIGHT
  }
}

/** How far it is from here to the edge of the map. */
function toEdge({ x, y }: Point, angle: number): number {
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)]
  const across = Math.abs(dx) < 0.001 ? Infinity : ((dx > 0 ? MAP.x : -MAP.x) - x) / dx
  const up = Math.abs(dy) < 0.001 ? Infinity : ((dy > 0 ? MAP.y : -MAP.y) - y) / dy
  return Math.min(across, up)
}

/** The ring that shows where the telescope will look. */
export function aimRing(): Group {
  const glow = new MeshBasicMaterial({ color: '#ffd23e' })
  const inside = new MeshBasicMaterial({ color: '#ffd23e', transparent: true, opacity: 0.16, depthWrite: false })
  const cross = [0, 1, 2, 3].map((i) => new PlaneGeometry(0.22, 0.06).translate(0.88, 0, 0).rotateZ((i * Math.PI) / 2))
  return new Group().add(flat(new CircleGeometry(1, 48), inside, HEIGHT.ring), flat(new RingGeometry(0.93, 1.02, 64), glow, HEIGHT.ring + 0.004), flat(mergeGeometries(cross), glow, HEIGHT.ring + 0.004))
}

/** Looks through the paper, out into space. */
export function peephole(): Group {
  const sky = picture('peephole-sky', 256, 256, (c) => {
    const glow = c.createRadialGradient(128, 128, 10, 128, 128, 128)
    glow.addColorStop(0, '#1c1552')
    glow.addColorStop(1, '#05030f')
    c.fillStyle = glow
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 46; i++) {
      c.fillStyle = `rgba(255, 255, 255, ${0.35 + chance(i) * 0.65})`
      c.beginPath()
      c.arc(chance(i + 11) * 256, chance(i + 77) * 256, 0.8 + chance(i + 31) * 2.2, 0, Math.PI * 2)
      c.fill()
    }
  })
  const rim = solid(once('peephole-rim', () => new TorusGeometry(1, 0.07, 14, 64)), paint(BRASS, 'metal'))
  rim.position.z = 0.04
  return new Group().add(flat(once('peephole', () => new CircleGeometry(1, 48)), once('peephole-look', () => new MeshBasicMaterial({ map: sky })), HEIGHT.hole + 0.03), rim)
}

/** Blue light at the edge of a look that was nearly right. */
export function glint(): Mesh {
  const shine = new MeshBasicMaterial({ color: new Color('#7fd0ff').multiplyScalar(1.6), transparent: true, opacity: 0.95, side: DoubleSide })
  return flat(new RingGeometry(0.7, 0.95, 24, 1, -0.5, 1), shine, 0.07)
}

/** A brass telescope that leans over the chart. Its front end points along x. */
export function telescope(): { group: Group; tube: Group } {
  const brass = () => paint(BRASS, 'metal')
  const lying = (shape: BufferGeometry) => shape.rotateZ(-Math.PI / 2)
  const tube = new Group().add(
    solid(lying(drum(0.3, -0.7, 0.75)), paint('#7a2f1c')),
    solid(lying(drum(0.22, -1.35, -0.65)), brass()),
    solid(lying(mergeGeometries([drum(0.34, 0.66, 0.92), drum(0.33, -0.74, -0.6), drum(0.27, -1.45, -1.3)])), brass()),
    solid(lying(new CircleGeometry(0.29, 32).rotateX(-Math.PI / 2).translate(0, 0.925, 0)), new MeshPhysicalMaterial({ color: '#0f4f86', roughness: 0.05, clearcoat: 1, emissive: '#2f8ed0', emissiveIntensity: 0.5 })),
  )
  tube.position.z = 1.05
  tube.rotation.y = 0.28
  const legs = [0, 1, 2].map((i) => new CylinderGeometry(0.05, 0.07, 1.15, 12).rotateX(Math.PI / 2).translate(0, 0, 0).rotateY(0.42).translate(0.24, 0, 0.45).rotateZ((i * Math.PI * 2) / 3 + 0.5))
  const swivel = new Group().add(tube)
  const group = new Group().add(solid(mergeGeometries(legs), '#5c3520'), solid(new SphereGeometry(0.17, 24, 16).translate(0, 0, 0.92), brass()), swivel)
  return { group, tube: swivel }
}

/** A small rocky or icy world, for the maps before the last one. */
export function littleWorld(color: string): Mesh {
  return solid(once('little-world', () => new SphereGeometry(1, 48, 32)), paint(color, 'rock'))
}
