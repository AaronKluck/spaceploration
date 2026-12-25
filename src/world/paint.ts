import {
  CanvasTexture,
  Color,
  DirectionalLight,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  RepeatWrapping,
  Scene,
  Vector2,
  Vector3,
  type BufferGeometry,
  type Material,
} from 'three'
import { once } from '../core/once'
import { quality } from '../core/quality'

/** The Space Model look: painted metal, panel lines, real-feeling light. */

export const COLORS = {
  red: '#d0220f',
  blue: '#0f52b8',
  yellow: '#f59a00',
  white: '#f4f3ee',
  metal: '#80858f',
  steel: '#a9adb8',
  dark: '#3a3f4a',
}

/** Which way sunlight comes from, unless a screen says otherwise. */
export const SUN = new Vector3(-8, 6.5, 7)

type Finish = 'paint' | 'panels' | 'metal' | 'foil' | 'cloth' | 'rock' | 'frost'
const FINISHES: Record<Finish, { roughness: number; metalness: number; clearcoat: number }> = {
  paint: { roughness: 0.34, metalness: 0.12, clearcoat: 0.25 },
  panels: { roughness: 0.34, metalness: 0.12, clearcoat: 0.25 },
  metal: { roughness: 0.32, metalness: 0.85, clearcoat: 0 },
  foil: { roughness: 0.42, metalness: 1, clearcoat: 0 },
  cloth: { roughness: 0.92, metalness: 0, clearcoat: 0 },
  rock: { roughness: 0.95, metalness: 0, clearcoat: 0 },
  frost: { roughness: 0.3, metalness: 0, clearcoat: 0.7 },
}
const paints = new Map<string, MeshPhysicalMaterial>()

/** Shared paint. Do not change the returned material: others are using it. */
export function paint(color: string, finish: Finish = 'paint'): MeshPhysicalMaterial {
  const key = `${finish} ${color}`
  let m = paints.get(key)
  if (!m) {
    m = new MeshPhysicalMaterial({ color, clearcoatRoughness: 0.2, ...FINISHES[finish] })
    if (finish === 'panels') {
      m.map = m.bumpMap = panelLines()
      m.bumpScale = 1.5
    }
    if (finish === 'foil' || finish === 'rock' || finish === 'frost') {
      m.bumpMap = grain()
      m.bumpScale = finish === 'foil' ? 9 : 6
    }
    if (finish === 'rock' || finish === 'frost') m.map = speckle()
    paints.set(key, m)
  }
  return m
}

export function solid(geometry: BufferGeometry, material: Material | string): Mesh {
  const mesh = new Mesh(geometry, typeof material === 'string' ? paint(material) : material)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

/** Sunlight plus a cool glow from behind. `reach` is how much of the scene gets shadows. */
export function light(scene: Scene, reach: number, from = SUN): DirectionalLight {
  const sun = new DirectionalLight('#fff1dc', 4.4)
  sun.position.copy(from).setLength(reach * 3)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(quality.light ? 1024 : 4096)
  const cam = sun.shadow.camera
  cam.left = cam.bottom = -reach
  cam.right = cam.top = reach
  cam.near = 0.1
  cam.far = reach * 6
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.025
  sun.shadow.radius = 2.5
  const rim = new DirectionalLight('#a9c8ff', 0.7)
  rim.position.set(9, 5, -7)
  scene.add(sun, sun.target, rim)
  return sun
}

/** A ring or drum with soft edges, standing on y0. */
export function drum(r: number, y0: number, y1: number, bevel = 0.02, sides = 64): BufferGeometry {
  const points = [new Vector2(0.0001, y0)]
  for (const [y, side] of [[y0 + bevel, -1], [y1 - bevel, 1]]) {
    for (let i = 0; i <= 5; i++) {
      const a = ((side < 0 ? i - 5 : i) / 5) * (Math.PI / 2)
      points.push(new Vector2(r - bevel + Math.cos(a) * bevel, y + Math.sin(a) * bevel))
    }
  }
  points.push(new Vector2(0.0001, y1))
  return new LatheGeometry(points, sides)
}

// ---------- Textures, each drawn once ----------

function draw(name: string, width: number, height: number, make: (c: CanvasRenderingContext2D) => void): CanvasTexture {
  return once(`texture-${name}`, () => {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    make(canvas.getContext('2d')!)
    const texture = new CanvasTexture(canvas)
    texture.wrapS = texture.wrapT = RepeatWrapping
    texture.anisotropy = 8
    return texture
  })
}

/** Thin seams between metal panels, and rows of rivets. */
const panelLines = (): CanvasTexture =>
  draw('panels', 2048, 512, (c) => {
    c.fillStyle = '#ffffff'
    c.fillRect(0, 0, 2048, 512)
    c.fillStyle = 'rgba(40, 44, 60, 0.55)'
    for (let i = 0; i < 8; i++) {
      c.fillRect(i * 256 + 126, 0, 5, 512)
      if (i % 2) c.fillRect(i * 256 - 126, 176, 256, 4)
    }
    for (const y of [26, 486]) {
      for (let x = 16; x < 2048; x += 32) {
        c.beginPath()
        c.arc(x, y, 6, 0, Math.PI * 2)
        c.fill()
      }
    }
  })

/** Repeating soft noise, for surfaces that should not look perfectly flat. */
export const grain = (): CanvasTexture => draw('grain', 512, 512, (c) => paintNoise(c, 6, 0, 240))
/** The same noise, but pale, for tinting rock. */
const speckle = (): CanvasTexture => draw('speckle', 512, 512, (c) => paintNoise(c, 6, 85, 335))
/** Only the fine part, for wide ground, where bigger spots would show that the picture repeats. */
export const grit = (): CanvasTexture => draw('grit', 512, 512, (c) => paintNoise(c, 32, 110, 330))

/** `cells` is how many of the biggest spots fit across. */
function paintNoise(c: CanvasRenderingContext2D, cells: number, darkest: number, brightest: number): void {
  const size = c.canvas.width
  const image = c.createImageData(size, size)
  const sizes = [1, 2, 4, 8, 16, 32].map((n) => n * cells).filter((n) => n < 200)
  const total = sizes.reduce((sum, _, i) => sum + 0.62 ** i, 0)
  const layers = sizes.map((n, i) => ({ cells: n, at: noiseGrid(n, i + 1), amount: 0.62 ** i / total }))
  for (let i = 0; i < size * size; i++) {
    const [x, y] = [(i % size) / size, Math.floor(i / size) / size]
    const n = layers.reduce((sum, l) => sum + l.at(x * l.cells, y * l.cells) * l.amount, 0)
    const v = darkest + (brightest - darkest) * n
    image.data.set([v, v, v, 255], i * 4)
  }
  c.putImageData(image, 0, 0)
}

/** Smooth random values that repeat every `cells` steps. */
function noiseGrid(cells: number, seed: number): (x: number, y: number) => number {
  const values = Array.from({ length: cells * cells }, (_, i) => Math.abs(Math.sin(i * 127.1 + seed * 311.7) * 43758.5453) % 1)
  const value = (x: number, y: number) => values[(y % cells) * cells + (x % cells)]
  const smooth = (t: number) => t * t * (3 - 2 * t)
  return (x, y) => {
    const [i, j] = [Math.floor(x), Math.floor(y)]
    const [u, v] = [smooth(x - i), smooth(y - j)]
    return (value(i, j) * (1 - u) + value(i + 1, j) * u) * (1 - v) + (value(i, j + 1) * (1 - u) + value(i + 1, j + 1) * u) * v
  }
}

export const mix = (a: string, b: string, t: number): string => `#${new Color(a).lerp(new Color(b), t).getHexString()}`

/** Lays textures over a shape by where each point is, so big and small shapes get the same grain. */
export function grainByPlace<G extends BufferGeometry>(shape: G, size: number, shift = 0): G {
  const [p, n, uv] = ['position', 'normal', 'uv'].map((name) => shape.getAttribute(name))
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))]
    const u = x > y && x > z ? p.getZ(i) : p.getX(i)
    const v = y >= x && y >= z ? p.getZ(i) : p.getY(i)
    uv.setXY(i, u / size + shift, v / size + shift * 0.6)
  }
  return shape
}
