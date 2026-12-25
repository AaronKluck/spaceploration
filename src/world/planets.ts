import {
  BufferGeometry,
  CanvasTexture,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  type Material,
} from 'three'
import { worlds, type WorldId } from './worlds'

const SKIN_W = 1536
const SKIN_H = 768

function paintSkin(id: WorldId): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = SKIN_W
  canvas.height = SKIN_H
  const ctx = canvas.getContext('2d')!
  const image = ctx.createImageData(SKIN_W, SKIN_H)
  const palette = new Map<string, [number, number, number]>()
  const dir = new Vector3()
  const rgb = { r: 0, g: 0, b: 0 }
  for (let y = 0; y < SKIN_H; y++) {
    const theta = ((y + 0.5) / SKIN_H) * Math.PI
    for (let x = 0; x < SKIN_W; x++) {
      const phi = ((x + 0.5) / SKIN_W) * Math.PI * 2
      dir.set(-Math.cos(phi) * Math.sin(theta), Math.cos(theta), Math.sin(phi) * Math.sin(theta))
      const { color } = worlds[id].surface(dir)
      let bytes = palette.get(color)
      if (!bytes) {
        new Color(color).getRGB(rgb, SRGBColorSpace)
        bytes = [rgb.r * 255, rgb.g * 255, rgb.b * 255]
        palette.set(color, bytes)
      }
      const i = (y * SKIN_W + x) * 4
      image.data[i] = bytes[0]
      image.data[i + 1] = bytes[1]
      image.data[i + 2] = bytes[2]
      image.data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** A ball of radius 1, pushed in and out by the world's heights. */
function reliefSphere(id: WorldId): BufferGeometry {
  const cols = 256
  const rows = 128
  const g = new SphereGeometry(1, cols, rows)
  const pos = g.getAttribute('position')
  const dir = new Vector3()
  const near = new Vector3()
  const world = worlds[id]
  for (let i = 0; i < pos.count; i++) {
    dir.fromBufferAttribute(pos, i).normalize()
    let height = world.surface(dir).height
    // Average nearby spots so steps become soft slopes.
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
      height += world.surface(near.set(dir.x + a * 0.012, dir.y + b * 0.012, dir.z - a * 0.012).normalize()).height
    dir.multiplyScalar(1 + (height / 5) * 0.8)
    pos.setXYZ(i, dir.x, dir.y, dir.z)
  }
  g.computeVertexNormals()
  // The first and last columns are the same place, so give them the same normal.
  const normal = g.getAttribute('normal')
  const a = new Vector3()
  const b = new Vector3()
  for (let row = 0; row <= rows; row++) {
    const first = row * (cols + 1)
    const last = first + cols
    a.fromBufferAttribute(normal, first).add(b.fromBufferAttribute(normal, last)).normalize()
    normal.setXYZ(first, a.x, a.y, a.z)
    normal.setXYZ(last, a.x, a.y, a.z)
  }
  return g
}

const planets = new Map<WorldId, { geometry: BufferGeometry; material: Material }>()

/** Makes a planet's shape and paint ahead of time, so opening a screen does not stutter. */
export function preparePlanet(id: WorldId): void {
  if (planets.has(id)) return
  const map = paintSkin(id)
  const material =
    id === 'sun'
      ? new MeshBasicMaterial({ map, toneMapped: false })
      : new MeshPhysicalMaterial({ map, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.25 })
  planets.set(id, { geometry: reliefSphere(id), material })
}

/** A planet of radius 1. The inner ball spins; the outer group holds the tilt. */
export function planet(id: WorldId): { group: Group; ball: Mesh } {
  preparePlanet(id)
  const { geometry, material } = planets.get(id)!
  const ball = new Mesh(geometry, material)
  ball.castShadow = ball.receiveShadow = id !== 'sun'
  const group = new Group()
  group.add(ball)
  group.rotation.z = worlds[id].tilt
  return { group, ball }
}
