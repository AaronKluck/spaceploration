import { CanvasTexture, CircleGeometry, DoubleSide, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry, type BufferGeometry, type Material } from 'three'
import { once } from '../core/once'
import { shining } from '../world/kuiper/ruinsBuilt'
import type { StarColor } from './foldRules'

export const STAR_COLORS: Record<StarColor, string> = { gold: '#ffb400', blue: '#22b4ff' }

/** Gold stars have five points. Blue ones have four, so he does not need the color to tell them apart. */
const starShape = (color: StarColor): BufferGeometry =>
  once(`fold-star-${color}`, () => {
    const [points, inner] = color === 'gold' ? [5, 0.52] : [4, 0.42]
    const shape = new Shape()
    for (let i = 0; i < points * 2; i++) {
      const r = (i % 2 ? inner : 1) * (color === 'gold' ? 0.27 : 0.31)
      const a = (i / points) * Math.PI + Math.PI / 2
      if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r)
      else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    return new ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.045, bevelThickness: 0.05, bevelSegments: 3 }).translate(0, 0, -0.025)
  })

const clear = (color: string, opacity: number): Material => once(`fold-clear-${color}`, () => new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }))

export const starModel = (color: StarColor): Mesh => new Mesh(starShape(color), shining(STAR_COLORS[color], 0.45))

/** Where a star would land. */
export const ghostStar = (color: StarColor): Mesh => new Mesh(starShape(color), clear(STAR_COLORS[color], 0.5))

const ball = (): BufferGeometry => once('fold-hole-ball', () => new SphereGeometry(0.2, 24, 16))
const swirl = (): BufferGeometry => once('fold-hole-swirl', () => new TorusGeometry(0.29, 0.05, 8, 40, Math.PI * 1.55))

/** A black ball with bright gas racing around it. */
export function holeModel(): Group {
  const [outer, inner] = [new Mesh(swirl(), shining('#ff5a2a', 1.1)), new Mesh(swirl(), shining('#ff9d3a', 1.1))]
  inner.scale.setScalar(0.82)
  inner.rotation.z = Math.PI
  return new Group().add(new Mesh(ball(), once('fold-black', () => new MeshBasicMaterial({ color: '#05030c' }))), new Group().add(outer, inner))
}

/** Where a black hole would land. */
export const ghostHole = (): Group => new Group().add(new Mesh(once('fold-hole-disc', () => new CircleGeometry(0.2, 24)), clear('#120724', 0.75)), new Mesh(swirl(), clear('#ff6a3a', 0.6)))

/** One square of the sheet: see-through, with a bright edge and a few tiny stars. */
export const tileMaterial = (): MeshBasicMaterial =>
  once('fold-tile', () => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const c = canvas.getContext('2d')!
    c.fillStyle = 'rgba(255, 255, 255, 0.5)'
    c.strokeStyle = 'rgba(255, 255, 255, 0.95)'
    c.lineWidth = 5
    c.beginPath()
    c.roundRect(5, 5, 118, 118, 18)
    c.fill()
    c.stroke()
    c.fillStyle = '#fff'
    for (const [x, y, r] of [[28, 40, 2.4], [96, 26, 1.8], [104, 92, 2.6], [38, 100, 1.8], [70, 66, 1.4]]) {
      c.beginPath()
      c.arc(x, y, r, 0, Math.PI * 2)
      c.fill()
    }
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    return new MeshBasicMaterial({ map, transparent: true, side: DoubleSide, depthWrite: false })
  })

/** The strange metal, but polished. */
export const polished = (color: string): Material => once(`fold-polished-${color}`, () => new MeshPhysicalMaterial({ color, roughness: 0.25, metalness: 0.75 }))
