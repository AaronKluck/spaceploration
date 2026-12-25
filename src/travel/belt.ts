import { InstancedMesh, MathUtils, Object3D } from 'three'
import { paint } from '../world/paint'
import { boulder } from '../world/terrain'

const ROCKS = 46

/** A few loose rocks past Mars on the easy map. They shrink away on the real map, where the belt is nearly empty. */
export class Belt {
  readonly rocks = new InstancedMesh(boulder(), paint('#9a8f86', 'rock'), ROCKS)
  private readonly spots = Array.from({ length: ROCKS }, (_, i) => {
    const along = (i + Math.random()) / ROCKS
    return {
      x: 4.9 + Math.sin(along * Math.PI) * 0.8 + (Math.random() - 0.5) * 1.5,
      y: MathUtils.lerp(-7, 7, along),
      z: -2.4 - Math.random() * 2,
      size: 0.07 + Math.random() ** 4 * 0.22,
      turn: Math.random() * 6,
    }
  })
  private readonly rock = new Object3D()
  private time = 0

  constructor() {
    this.rocks.frustumCulled = false
  }

  update(realness: number, dt: number): void {
    this.rocks.visible = realness < 0.5
    if (!this.rocks.visible) return
    this.time += dt
    this.spots.forEach(({ x, y, z, size, turn }, i) => {
      this.rock.position.set(x, y, z)
      this.rock.rotation.set(turn, turn * 2 + this.time * 0.2, 0)
      this.rock.scale.set(size, size * 0.75, size * 0.85).multiplyScalar(1 - realness * 2)
      this.rock.updateMatrix()
      this.rocks.setMatrixAt(i, this.rock.matrix)
    })
    this.rocks.instanceMatrix.needsUpdate = true
  }
}
