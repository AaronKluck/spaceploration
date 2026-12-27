import { BoxGeometry, CanvasTexture, CircleGeometry, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PlaneGeometry, type BufferGeometry, type Sprite } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../core/once'
import { paint, solid } from '../world/paint'
import { cloud } from '../world/props'
import type { Piece } from './shadowBoard'

/** Easy to tell apart, and none of them looks like a glimmer. */
const PAINTS = ['#f2b01e', '#1f6fe0', '#2aa35a', '#e8582a', '#12a3a8']

/** One piece, made of blocks. The middle of the box around it is at 0. */
export function pieceModel(piece: Piece, number: number): Group {
  const [wide, deep] = [Math.max(...piece.map(({ x }) => x)) + 1, Math.max(...piece.map(({ y }) => y)) + 1]
  const highAt = (x: number, y: number): number => piece.find((part) => part.x === x && part.y === y)?.high ?? 0
  const shapes = piece.flatMap(({ x, y, high }) => {
    const place = (shape: BufferGeometry, dx: number, dy: number, up: number) => shape.translate(x + dx - (wide - 1) / 2, up, y + dy - (deep - 1) / 2)
    const blocks: BufferGeometry[] = Array.from({ length: high }, (_, i) => place(new RoundedBoxGeometry(0.94, 0.97, 0.94, 3, 0.07), 0, 0, i + 0.5))
    // Joined to its neighbors, so that it looks like one piece.
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const both = Math.min(high, highAt(x + dx, y + dy))
      if (both) blocks.push(place(new BoxGeometry(dx ? 0.3 : 0.78, both - 0.16, dy ? 0.3 : 0.78), dx / 2, dy / 2, both / 2))
    }
    return blocks
  })
  const under = piece.map(({ x, y }) => new PlaneGeometry(2.1, 2.1).rotateX(-Math.PI / 2).translate(x - (wide - 1) / 2, 0.035, y - (deep - 1) / 2))
  return new Group().add(solid(mergeGeometries(shapes.map((shape) => (shape.index ? shape.toNonIndexed() : shape))), paint(PAINTS[number % PAINTS.length])), dim(mergeGeometries(under)))
}

/** The soft dark spot where something stands. */
function dim(shape: BufferGeometry): Mesh {
  const mesh = new Mesh(shape, once('shadow-dim', () => new MeshBasicMaterial({ map: softSquare(), color: '#2a1238', transparent: true, opacity: 0.55, depthWrite: false })))
  mesh.raycast = () => undefined
  return mesh
}

function softSquare(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const c = canvas.getContext('2d')!
  // Many thin squares, one inside the other, get denser toward the middle.
  c.fillStyle = 'rgba(255, 255, 255, 0.13)'
  for (let i = 0; i < 20; i++) c.fillRect(i, i, 64 - i * 2, 64 - i * 2)
  return new CanvasTexture(canvas)
}

/** The squares of the floor, some of them green under the piece he holds. */
export function tile(isEven: boolean): Mesh {
  const mesh = new Mesh(once('shadow-tile', () => new PlaneGeometry(0.93, 0.93).rotateX(-Math.PI / 2)), paint(isEven ? '#f6e6d6' : '#ead3c8', 'cloth'))
  mesh.receiveShadow = true
  return mesh
}

/** Goes from the squares to a wall: this long, and in the color of its sun. */
export function lane(long: number, sun: 'gold' | 'red'): Mesh {
  const mesh = new Mesh(once('shadow-lane', () => new PlaneGeometry(0.6, 1).rotateX(-Math.PI / 2)), paint(sun === 'gold' ? '#c79a45' : '#b4524f', 'cloth'))
  mesh.scale.z = long * 0.86
  mesh.rotation.y = sun === 'gold' ? 0 : Math.PI / 2
  return mesh
}

export const ghostTile = (): Mesh => new Mesh(once('shadow-tile', () => new PlaneGeometry(0.93, 0.93).rotateX(-Math.PI / 2)), once('shadow-ghost', () => new MeshBasicMaterial({ color: '#37d67a', transparent: true, opacity: 0.75, depthWrite: false })))

/** Nothing can stand here, and it throws no shadow. */
export const puddle = (): Mesh => new Mesh(once('shadow-puddle', () => new CircleGeometry(0.4, 26).rotateX(-Math.PI / 2)), once('shadow-water', () => new MeshPhysicalMaterial({ color: '#1f6f9c', roughness: 0.08, clearcoat: 1 })))

/** A soft cloud that hides a sun. */
export function sunCloud(): Sprite {
  const sprite = cloud()
  sprite.material = once('shadow-cloud', () => {
    const material = sprite.material.clone()
    material.color.set('#f7d3dc')
    material.opacity = 1
    return material
  })
  return sprite
}
