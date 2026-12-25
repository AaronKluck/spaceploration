import {
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  type BufferGeometry,
  type Material,
} from 'three'
import { badgeMaterial, type Badge } from '../builder/rocketModel'
import { paint } from './kit'
import type { Look } from './looks'

const R = 0.42

export function solid(geometry: BufferGeometry, material: Material): Mesh {
  const mesh = new Mesh(geometry, material)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

/** A ring or drum with soft edges. */
export function drum(r: number, y0: number, y1: number, bevel = 0.02, sides = 96): BufferGeometry {
  const points = [new Vector2(0.0001, y0)]
  for (let i = 0; i <= 5; i++) {
    const a = (i / 5) * (Math.PI / 2)
    points.push(new Vector2(r - bevel + Math.sin(a) * bevel, y0 + bevel - Math.cos(a) * bevel))
  }
  for (let i = 0; i <= 5; i++) {
    const a = (i / 5) * (Math.PI / 2)
    points.push(new Vector2(r - bevel + Math.cos(a) * bevel, y1 - bevel + Math.sin(a) * bevel))
  }
  points.push(new Vector2(0.0001, y1))
  return new LatheGeometry(points, sides)
}

const pipe = (r: number, y0: number, y1: number): BufferGeometry =>
  new CylinderGeometry(r, r, y1 - y0, 96, 1, true).translate(0, (y0 + y1) / 2, 0)

function nose(r: number, y: number, tall: number): BufferGeometry {
  const points: Vector2[] = []
  for (let i = 0; i <= 40; i++) {
    const t = i / 40
    points.push(new Vector2(Math.max(0.0001, r * Math.cos((t * Math.PI) / 2) ** 0.72), y + t * tall))
  }
  return new LatheGeometry(points, 96)
}

function bell(top: number, bottom: number, tall: number): BufferGeometry {
  const points: Vector2[] = []
  for (let i = 0; i <= 24; i++) {
    const t = i / 24
    points.push(new Vector2(bottom + (top - bottom) * t ** 1.7, t * tall))
  }
  return new LatheGeometry(points, 64)
}

export class RocketKit {
  constructor(private readonly look: Look) {}

  /** The same rocket the game's "Help me" button builds, plus boosters. */
  rocket(): Group {
    const g = new Group()
    const { red, blue } = this.look.colors
    let y = 0
    const add = (part: Group, tall: number) => {
      part.position.y = y
      y += tall
      g.add(part)
    }
    add(this.engine(), 0.52)
    add(this.tank(red, 'fuel'), 0.6)
    add(this.tank(blue, 'oxygen'), 0.6)
    add(this.tank(red, 'fuel'), 0.6)
    add(this.tank(blue, 'oxygen'), 0.6)
    add(this.cabin(), 1.35)
    g.add(this.fins())
    for (const side of [-1, 1]) {
      const b = this.booster()
      b.position.x = side * 0.64
      g.add(b)
    }
    return g
  }

  private get metal(): Material {
    return paint(this.look, this.look.colors.metal, { metal: true })
  }

  private tank(color: string, badge: Badge): Group {
    const g = new Group()
    g.add(
      solid(pipe(R, 0.05, 0.57), paint(this.look, color, { panels: true })),
      solid(drum(R + 0.014, 0, 0.055, 0.016), this.metal),
      solid(drum(R + 0.004, 0.545, 0.6, 0.02), paint(this.look, color)),
    )
    const sticker = solid(new CylinderGeometry(R + 0.004, R + 0.004, 0.36, 24, 1, true, -0.43, 0.86).translate(0, 0.31, 0), badgeMaterial(badge))
    sticker.castShadow = false
    g.add(sticker)
    return g
  }

  private engine(): Group {
    const g = new Group()
    const cone = paint(this.look, '#a9adb8', { metal: true })
    cone.side = DoubleSide
    g.add(solid(bell(0.15, 0.34, 0.34), cone), solid(drum(R, 0.3, 0.52, 0.03), this.metal))
    for (const y of [0.05, 0.13, 0.21]) {
      const r = 0.15 + (0.34 - 0.15) * (1 - y / 0.34) ** 1.05
      g.add(solid(new TorusGeometry(r - 0.012, 0.011, 10, 64).rotateX(Math.PI / 2).translate(0, y, 0), this.metal))
    }
    g.add(solid(new TorusGeometry(R - 0.012, 0.03, 14, 96).rotateX(Math.PI / 2).translate(0, 0.41, 0), paint(this.look, this.look.colors.yellow)))
    return g
  }

  private cabin(): Group {
    const { white, yellow, red } = this.look.colors
    const g = new Group()
    g.add(
      solid(pipe(R, 0.05, 0.62), paint(this.look, white, { panels: true })),
      solid(drum(R + 0.014, 0, 0.055, 0.016), this.metal),
      solid(drum(R + 0.006, 0.6, 0.655, 0.012), paint(this.look, red)),
      solid(nose(R, 0.65, 0.68), paint(this.look, yellow)),
      solid(new SphereGeometry(0.028, 20, 14).translate(0, 1.35, 0), this.metal),
      solid(new TorusGeometry(0.165, 0.036, 20, 64).translate(0, 0.33, 0.405), this.metal),
    )
    const glass = new MeshPhysicalMaterial({ color: '#0f4f86', roughness: 0.04, metalness: 0.1, clearcoat: 1, emissive: '#1d6fa8', emissiveIntensity: 0.35 })
    g.add(solid(new SphereGeometry(0.155, 40, 24).scale(1, 1, 0.36).translate(0, 0.33, 0.4), glass))
    if (this.look.paint.rivets) {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2
        g.add(solid(new SphereGeometry(0.011, 10, 8).translate(Math.cos(a) * 0.166, 0.33 + Math.sin(a) * 0.166, 0.44), this.metal))
      }
    }
    return g
  }

  private fins(): Group {
    const g = new Group()
    const shape = new Shape()
    shape.moveTo(0.38, 1.0)
    shape.bezierCurveTo(0.56, 0.86, 0.9, 0.62, 0.95, 0.1)
    shape.quadraticCurveTo(0.96, 0.0, 0.88, 0.03)
    shape.bezierCurveTo(0.7, 0.18, 0.55, 0.28, 0.38, 0.32)
    for (let i = 0; i < 4; i++) {
      const fin = new ExtrudeGeometry(shape, { depth: 0.035, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 5, curveSegments: 24 })
      g.add(solid(fin.translate(0, 0, -0.018).rotateY(Math.PI / 4 + (i * Math.PI) / 2), paint(this.look, this.look.colors.yellow)))
    }
    return g
  }

  private booster(): Group {
    const { white, red } = this.look.colors
    const g = new Group()
    g.add(
      solid(pipe(0.18, 0.22, 1.2), paint(this.look, white, { panels: true })),
      solid(drum(0.19, 0.18, 0.24, 0.014), this.metal),
      solid(drum(0.186, 0.44, 0.58, 0.008), paint(this.look, red)),
      solid(nose(0.18, 1.2, 0.34), paint(this.look, red)),
      solid(bell(0.08, 0.15, 0.19), this.metal),
    )
    return g
  }
}
