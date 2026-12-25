import { Color, InstancedMesh, Object3D, Vector3 } from 'three'
import { quality } from '../core/quality'
import { paint } from '../world/paint'
import { boulder } from '../world/terrain'

/** With more rocks than this in the air, the oldest ones vanish. */
const MOST = 120
const GRAVITY = 9
/** Rocks this low are out of sight on every screen. */
const GONE = -12

interface Rock {
  body: Object3D
  speed: Vector3
  spin: Vector3
  color: Color
}

const spread = (size: number): number => (Math.random() - 0.5) * 2 * size

/** The pieces that fly out of a broken block. They are drawn all at once, and forgotten when they have fallen away. */
export class DigRocks {
  readonly mesh = new InstancedMesh(boulder(4), paint('#ffffff', 'rock'), MOST)
  private rocks: Rock[] = []

  constructor() {
    this.mesh.castShadow = !quality.light
    this.mesh.receiveShadow = true
    this.mesh.frustumCulled = false
    // One rock out of sight, so the first tap does not have to wait while rocks are made ready to draw.
    this.throw(new Vector3(0, GONE + 1, 0), new Color(), 1)
  }

  get throwShadows(): boolean {
    return this.mesh.castShadow && this.mesh.count > 0
  }

  throw(from: Vector3, color: Color, count: number, size = 1): void {
    for (let i = 0; i < count; i++) {
      const body = new Object3D()
      body.scale.setScalar(size * (0.2 + Math.random() * 0.25))
      body.position.copy(from).add(new Vector3(spread(0.35), spread(0.35), 0.4))
      const speed = new Vector3(spread(2), 2 + Math.random() * 2.5, 3 + Math.random() * 2)
      this.rocks.push({ body, speed, spin: new Vector3().randomDirection().multiplyScalar(9), color })
    }
    this.rocks = this.rocks.slice(-MOST)
  }

  update(dt: number): void {
    this.rocks.forEach((rock) => fly(rock, dt))
    this.rocks = this.rocks.filter(({ body }) => body.position.y > GONE)
    this.rocks.forEach(({ body, color }, i) => {
      this.mesh.setMatrixAt(i, body.matrix)
      this.mesh.setColorAt(i, color)
    })
    this.mesh.count = this.rocks.length
    this.mesh.instanceMatrix.needsUpdate = true
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true
  }
}

function fly({ body, speed, spin }: Rock, dt: number): void {
  speed.y -= GRAVITY * dt
  body.position.addScaledVector(speed, dt)
  const { x, y, z } = body.rotation
  body.rotation.set(x + spin.x * dt, y + spin.y * dt, z + spin.z * dt)
  body.updateMatrix()
}
