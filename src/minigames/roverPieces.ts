import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  LatheGeometry,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector2,
  type BufferGeometry,
  type Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Treasure, World } from '../content/place'
import { once } from '../core/once'
import { quality } from '../core/quality'
import { grainByPlace, grit, mix, paint, solid } from '../world/paint'
import { boulder } from '../world/terrain'
import { HILL_BARS, type Ground } from './roverRules'

/** The things that lie on the rover's map. All of them stand on y = 0. */

/** How high the rover stands on a hill. */
export const HILL_TOP = 0.26
/** How high a ledge is. */
export const LEDGE = 0.7
/** The ground below a ledge is darker, so that he can see at once what is high and what is low. */
const SHADE = '#4a1a1c'
/** How thick a square is, down to the wall of a ledge or the base of the map. */
const THICK = 0.3
/** Where each piece in a pile of ice is, and how big. */
const PILE = [
  [0, 0.24, 0, 0.23],
  [0.2, 0.12, 0.1, 0.13],
  [-0.19, 0.1, 0.12, 0.11],
]

/** One square of the map. `shade` is 0 or 1, for a checkered floor. `low` is the ground below a ledge. */
export function squareOf(kind: Ground, shade: number, { layers, rock }: World, low = false): Group {
  const g = new Group()
  if (kind === 'sand') return g.add(...sand(layers[0]))
  const soil = shade ? layers[0] : mix(layers[0], layers[1], 0.75)
  g.add(tile(low ? mix(soil, SHADE, 0.75) : soil))
  if (kind === 'rock') g.add(...rocks(mix(rock, '#3a1f2a', 0.35)))
  if (kind === 'sun') g.add(...sunnySpot())
  if (kind === 'hill') g.add(solid(once('rover-hill', hill), paint(mix(layers[1], layers[2], 0.6), 'rock')), hillSign())
  return g
}

/** A few chunks of ice in a pile. */
export function iceChunk({ color, glow }: Treasure): Group {
  const shiny = once(
    `rover-ice-${color}`,
    () => new MeshPhysicalMaterial({ color, emissive: glow, emissiveIntensity: 0.55, roughness: 0.1, clearcoat: 1, flatShading: true }),
  )
  const pieces = PILE.map(([x, y, z, r]) => {
    const piece = solid(once(`rover-ice-${r}`, () => new IcosahedronGeometry(r, 0)), shiny)
    piece.position.set(x, y, z)
    piece.rotation.set(r * 9, r * 20, 0)
    return piece
  })
  return new Group().add(...pieces)
}

/** What the squares of a ledge stand on: layers of rock that we see from the side. It is all one piece, which saves time. */
export function wall(places: Vector3[], { layers }: World): Mesh {
  const block = once('rover-wall', () => {
    const [top, bottom] = [-THICK + 0.06, -LEDGE - THICK]
    const layer = (width: number, from: number, to: number) => new RoundedBoxGeometry(width, from - to, width, 3, 0.03).translate(0, (from + to) / 2, 0)
    const middle = (top + bottom) / 2
    return grainByPlace(mergeGeometries([layer(0.98, top, middle), layer(1, middle, bottom)]), 1.6)
  })
  return solid(mergeGeometries(places.map(({ x, y, z }) => block.clone().translate(x, y, z))), paint(layers[2], 'rock'))
}

/** White arrows at the edges of a ledge. They show where the rover can hop down, and which way. */
export function hopArrows(places: { at: Vector3; angle: number }[]): Mesh {
  const s = new Shape()
  s.moveTo(0, 0.1)
  s.lineTo(0.2, -0.06)
  s.lineTo(-0.2, -0.06)
  const arrow = new ShapeGeometry(s).rotateX(Math.PI / 2).translate(0, 0.014, 0.36)
  const all = places.map(({ at, angle }) => arrow.clone().rotateY(angle).translate(at.x, at.y, at.z))
  return new Mesh(mergeGeometries(all), once('rover-hop-paint', () => new MeshBasicMaterial({ color: '#fff8ea', side: DoubleSide })))
}

/** A golden Sun on the ground, in a beam of light. */
function sunnySpot(): Mesh[] {
  const gold = once('rover-sun-paint', () => new MeshBasicMaterial({ color: '#ffd23e' }))
  const beam = once('rover-beam-paint', () => new MeshBasicMaterial({ color: '#ffe89a', map: fade(), transparent: true, opacity: 0.4, blending: AdditiveBlending, side: DoubleSide, depthWrite: false, fog: false }))
  const light = new Mesh(once('rover-beam', () => new CylinderGeometry(0.5, 0.42, 1.5, 32, 1, true).translate(0, 0.76, 0)), beam)
  return [new Mesh(once('rover-sun', sunSign), gold), light]
}

function sunSign(): BufferGeometry {
  const rays = Array.from({ length: 8 }, (_, i) => new PlaneGeometry(0.075, 0.13).translate(0, 0.35, 0).rotateZ((i / 8) * Math.PI * 2))
  return mergeGeometries([new CircleGeometry(0.23, 32), ...rays]).rotateX(-Math.PI / 2).translate(0, 0.012, 0)
}

/** Bright at the bottom, and nothing at the top. */
function fade(): CanvasTexture {
  const canvas = document.createElement('canvas')
  ;[canvas.width, canvas.height] = [4, 64]
  const c = canvas.getContext('2d')!
  const shades = c.createLinearGradient(0, 0, 0, 64)
  shades.addColorStop(0, '#000')
  shades.addColorStop(1, '#fff')
  c.fillStyle = shades
  c.fillRect(0, 0, 4, 64)
  return new CanvasTexture(canvas)
}

/** The base below throws the shadow of the whole map. */
function tile(color: string): Mesh {
  const shape = once('rover-tile', () => grainByPlace(new RoundedBoxGeometry(0.96, 0.3, 0.96, 4, 0.05).translate(0, -0.15, 0), 1.6))
  return noShadow(solid(shape, paint(color, 'rock')))
}

/** A big rock that fills the square, and small ones beside it. */
function rocks(color: string): Mesh[] {
  const turn = Math.random() * 6
  const [big, ...small] = [[0, 0, 0.95], [0.3, 0.32, 0.3], [-0.33, 0.28, 0.24]].map(([x, z, size], i) =>
    boulder(quality.light ? 4 : 7)
      .clone()
      .rotateY(turn + i)
      .scale(size, size * 0.72, size)
      .translate(x, size * 0.24, z),
  )
  return [solid(big, paint(color, 'rock')), noShadow(solid(mergeGeometries(small), paint(color, 'rock')))]
}

/** A low mound with room for the rover on top. */
function hill(): BufferGeometry {
  const side = [[0.001, 1], [0.3, 1], [0.35, 0.96], [0.4, 0.74], [0.44, 0.36], [0.475, 0.08], [0.5, -0.05]]
  const shape = new LatheGeometry(side.map(([r, h]) => new Vector2(r * 1.02, h * HILL_TOP)).reverse(), 40)
  return grainByPlace(shape, 1.2)
}

/** A pit of soft, pale sand with ripples running to the middle. */
function sand(soil: string): Mesh[] {
  const pale = mix(soil, '#ffe9a8', 0.78)
  const soft = once(`rover-sand-${pale}`, () => new MeshStandardMaterial({ color: pale, vertexColors: true, roughness: 1, bumpMap: grit(), bumpScale: 2 }))
  const side = once('rover-sand-side', () => new BoxGeometry(0.96, 0.12, 0.96).translate(0, -0.24, 0))
  return [solid(once('rover-sand', ripples), soft), solid(side, paint(pale, 'cloth'))].map(noShadow)
}

function ripples(): BufferGeometry {
  const shape = new PlaneGeometry(0.96, 0.96, 40, 40).rotateX(-Math.PI / 2)
  const p = shape.getAttribute('position')
  const shades = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)]
    const r = Math.min(1, Math.hypot(x, z) * 2)
    const ripple = Math.cos(r * 21 + Math.atan2(z, x)) * (1 - MathUtils.smoothstep(r, 0.8, 1))
    p.setY(i, -0.02 - 0.13 * (1 - r * r) + ripple * 0.012)
    shades.fill(0.86 + ripple * 0.12 - (1 - r) * 0.22, i * 3, i * 3 + 3)
  }
  shape.setAttribute('color', new Float32BufferAttribute(shades, 3))
  shape.computeVertexNormals()
  return shape
}

/** Says how many bars of battery the hill uses up. */
function hillSign(): Sprite {
  const sign = new Sprite(once('rover-hill-sign', () => new SpriteMaterial({ map: paintSign(), fog: false })))
  sign.scale.set(0.5, 0.31, 1)
  sign.position.set(0, HILL_TOP + 0.3, 0)
  return sign
}

/** A battery that looks like the one in his panel. */
function paintSign(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 208
  canvas.height = 128
  const c = canvas.getContext('2d')!
  const box = (x: number, y: number, w: number, h: number, r: number, color: string) => {
    c.fillStyle = color
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
  }
  box(180, 42, 24, 44, 10, '#fff8ea')
  box(4, 8, 184, 112, 26, '#fff8ea')
  for (let i = 0; i < HILL_BARS; i++) box(28 + i * 48, 28, 38, 72, 10, '#2f9e4f')
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

/** For small and flat things, which saves time. */
function noShadow(mesh: Mesh): Mesh {
  mesh.castShadow = false
  return mesh
}
