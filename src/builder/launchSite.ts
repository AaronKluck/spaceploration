import {
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  SRGBColorSpace,
  Vector3,
  type BufferGeometry,
  type Material,
  type Object3D,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../core/once'
import { island } from '../world/island'
import { COLORS, drum, paint, solid } from '../world/paint'
import { cloud } from '../world/props'

export const PAD_HEIGHT = 0.3
const PAD_RADIUS = 2.35
const CLOUDS = [[-7, 9, -9, 1], [6.5, 12, -11, 1.2], [-4, 19, -8, 1.1], [5, 26, -9, 1.3], [-6, 34, -10, 1.4]]

export interface LaunchSite {
  group: Group
  /** Swings the walkway out of the rocket's way, or back to its door. */
  swing(away: boolean, dt: number): void
}

/** The grassy island with the launch pad. Built once, since there is a lot of it. */
export const launchSite = (): LaunchSite => once('launch-site', build)

function build(): LaunchSite {
  const group = new Group()
  const { tower, arm } = towerAndArm()
  group.add(island(), pad(), tower)
  for (const [x, y, z, s] of CLOUDS) {
    const c = cloud()
    c.position.set(x, y, z)
    c.scale.multiplyScalar(s)
    group.add(c)
  }
  const swing = (away: boolean, dt: number) => {
    arm.rotation.y = MathUtils.damp(arm.rotation.y, away ? 1.1 : -0.3, 4, dt)
  }
  return { group, swing }
}

// ---------- The pad ----------

function pad(): Group {
  const g = new Group()
  const side = mergeGeometries([drum(PAD_RADIUS, 0, PAD_HEIGHT, 0.05, 128), drum(PAD_RADIUS + 0.22, -0.2, 0.12, 0.04, 128)])
  const top = solid(
    new CircleGeometry(PAD_RADIUS - 0.05, 128).rotateX(-Math.PI / 2).translate(0, PAD_HEIGHT + 0.002, 0),
    new MeshStandardMaterial({ map: padMarkings(), roughness: 0.88 }),
  )
  top.castShadow = false
  // Clamps that hold the rocket up.
  const around = (make: () => BufferGeometry) => mergeGeometries([0, 1, 2, 3].map((i) => make().rotateY((i * Math.PI) / 2)))
  g.add(
    solid(side, '#b4b3b1'),
    top,
    solid(around(() => new BoxGeometry(0.16, 0.34, 0.12).translate(0.62, 0.45, 0)), paint(COLORS.metal, 'metal')),
    solid(around(() => new BoxGeometry(0.26, 0.08, 0.2).translate(0.64, 0.33, 0)), COLORS.yellow),
  )
  return g
}

/** Worn concrete, warning stripes, and soot in the middle. */
function padMarkings(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const c = canvas.getContext('2d')!
  const FULL = Math.PI * 2
  c.translate(1024, 1024)
  c.fillStyle = '#c9c8c6'
  c.fillRect(-1024, -1024, 2048, 2048)
  for (let i = 0; i < 9000; i++) {
    const v = 150 + Math.random() * 95
    c.fillStyle = `rgba(${v}, ${v}, ${v - 4}, 0.16)`
    c.beginPath()
    c.arc((Math.random() - 0.5) * 2048, (Math.random() - 0.5) * 2048, 2 + Math.random() * 26, 0, FULL)
    c.fill()
  }
  c.strokeStyle = 'rgba(70, 72, 82, 0.5)'
  c.lineWidth = 5
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * FULL + 0.39
    c.beginPath()
    c.moveTo(Math.cos(a) * 430, Math.sin(a) * 430)
    c.lineTo(Math.cos(a) * 1024, Math.sin(a) * 1024)
    c.stroke()
  }
  c.strokeStyle = COLORS.yellow
  c.lineWidth = 62
  c.beginPath()
  c.arc(0, 0, 720, 0, FULL)
  c.stroke()
  for (let i = 0; i < 48; i++) {
    c.fillStyle = i % 2 ? '#2b2e36' : COLORS.yellow
    c.beginPath()
    c.arc(0, 0, 985, (i / 48) * FULL, ((i + 1) / 48) * FULL)
    c.arc(0, 0, 905, ((i + 1) / 48) * FULL, (i / 48) * FULL, true)
    c.fill()
  }
  const soot = c.createRadialGradient(0, 0, 40, 0, 0, 620)
  soot.addColorStop(0, 'rgba(30, 28, 36, 0.85)')
  soot.addColorStop(0.45, 'rgba(40, 38, 46, 0.35)')
  soot.addColorStop(1, 'rgba(40, 38, 46, 0)')
  c.fillStyle = soot
  c.fillRect(-1024, -1024, 2048, 2048)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

// ---------- The tower ----------

const HALF = 0.46
const FLOORS = 6
const FLOOR_HEIGHT = 0.98
const TOP = FLOORS * FLOOR_HEIGHT

/** A rod from one point to another. */
function rod(a: Vector3, b: Vector3, thick: number): BufferGeometry {
  const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize())
  const middle = a.clone().lerp(b, 0.5)
  return new CylinderGeometry(thick, thick, a.distanceTo(b), 10).applyQuaternion(turn).translate(middle.x, middle.y, middle.z)
}

/** Posts, cross-bracing and floors, and the walkway that reaches the cabin. */
function towerAndArm(): { tower: Group; arm: Object3D } {
  const red: BufferGeometry[] = []
  const gray: BufferGeometry[] = [rod(new Vector3(0, TOP, 0), new Vector3(0, TOP + 1.1, 0), 0.03)]
  const corners = [[-HALF, -HALF], [HALF, -HALF], [HALF, HALF], [-HALF, HALF]]
  for (const [x, z] of corners) red.push(rod(new Vector3(x, 0, z), new Vector3(x, TOP, z), 0.055))
  for (let floor = 1; floor <= FLOORS; floor++) {
    const y = floor * FLOOR_HEIGHT
    gray.push(new BoxGeometry(HALF * 2 + 0.16, 0.05, HALF * 2 + 0.16).translate(0, y, 0))
    corners.forEach(([x, z], i) => {
      const [nx, nz] = corners[(i + 1) % 4]
      const [from, to] = (floor + i) % 2 ? [y, y - FLOOR_HEIGHT] : [y - FLOOR_HEIGHT, y]
      red.push(rod(new Vector3(x, from, z), new Vector3(nx, to, nz), 0.022))
      gray.push(rod(new Vector3(x, y + 0.3, z), new Vector3(nx, y + 0.3, nz), 0.012))
    })
  }
  const arm = walkway()
  const tower = new Group()
  tower.add(...inColors(red, gray), arm)
  tower.position.set(-2.95, 0, -0.9)
  return { tower, arm }
}

function walkway(): Group {
  const rails: BufferGeometry[] = []
  for (const z of [-0.2, 0.2]) {
    rails.push(new BoxGeometry(2, 0.035, 0.035).translate(1.4, 0.34, z))
    for (let x = 0.45; x < 2.5; x += 0.48) rails.push(new BoxGeometry(0.03, 0.34, 0.03).translate(x, 0.17, z))
  }
  const arm = new Group()
  arm.add(...inColors(rails, [new BoxGeometry(2, 0.07, 0.42).translate(1.4, 0, 0)]))
  arm.position.y = 3 * FLOOR_HEIGHT + 0.05
  return arm
}

function inColors(red: BufferGeometry[], gray: BufferGeometry[]): Mesh[] {
  const parts: [BufferGeometry[], Material][] = [[red, paint(COLORS.red)], [gray, paint(COLORS.metal, 'metal')]]
  return parts.map(([shapes, material]) => solid(mergeGeometries(shapes), material))
}
