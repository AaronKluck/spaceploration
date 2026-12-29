import { Group, MathUtils, Mesh, MeshBasicMaterial, SphereGeometry, TorusGeometry } from 'three'
import { calm } from '../core/engine'

/** A path of a planet: how far from the Sun, with 1 for the edge of Betelgeuse at 764 times the radius of our Sun, and its color. */
const PATHS: [far: number, size: number, color: string][] = [[0.109, 0.011, '#c9bdb0'], [0.203, 0.015, '#ffe6b0'], [0.281, 0.017, '#5fb8ff'], [0.429, 0.015, '#ffd9c9'], [1.465, 0.045, '#ffdcae']]
const OUR_SUN = 0.009
/** Seconds until the first path, and between one and the next: as fast as the ship names the planets. */
export const [FIRST, NEXT] = [2, 0.95]

/** Thin rings in front of the star, each with its planet. */
export class PlanetPaths {
  readonly group = new Group()
  private readonly rings = PATHS.map(([far, size, color], i) => {
    const planet = dot(size, color)
    planet.position.x = far
    const ring = new Group().add(new Mesh(new TorusGeometry(far, i < 4 ? 0.0046 : 0.007, 6, 120), planet.material), planet)
    ring.rotation.z = 2.2 + i * 1.7
    return { ring, paint: planet.material, far }
  })
  private readonly sun = dot(OUR_SUN, '#ffffff')
  private time = Infinity
  fade = 0

  constructor() {
    this.group.add(this.sun, ...this.rings.map(({ ring }) => ring))
    // Right in front of the star, and smaller, because it is closer to us there.
    this.group.position.z = 1.02
    this.group.scale.setScalar(0.79)
    this.update(0)
  }

  start(): void {
    this.time = 0
  }

  stop(): void {
    this.time = Infinity
  }

  update(dt: number): void {
    this.time += dt
    const isOn = this.time < FIRST + NEXT * PATHS.length + 8
    const fade = (this.fade = MathUtils.damp(this.fade, isOn ? 1 : 0, 2.4, dt))
    this.group.visible = fade > 0.02
    this.sun.material.opacity = fade
    this.rings.forEach(({ ring, paint, far }, i) => {
      const grown = MathUtils.smoothstep(this.time, FIRST + i * NEXT, FIRST + i * NEXT + 0.7)
      paint.opacity = grown * fade
      ring.scale.setScalar(MathUtils.lerp(0.4, 1, grown))
      // The closer, the faster, as the real ones do.
      if (!calm.matches) ring.rotation.z += (dt * 0.045) / Math.sqrt(far) ** 3
    })
  }
}

function dot(size: number, color: string): Mesh<SphereGeometry, MeshBasicMaterial> {
  const mesh = new Mesh(new SphereGeometry(1, 16, 12), new MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }))
  mesh.scale.setScalar(size)
  return mesh
}
