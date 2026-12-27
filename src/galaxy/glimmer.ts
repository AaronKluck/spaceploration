import { Color, Group, InstancedMesh, Object3D } from 'three'
import { GLIMMER, type Part } from './glimmerParts'

const LIT = new Color()

/**
 * Animals that live in the shade, wherever `places` puts them. In the light they shut themselves up tight, and in the dark
 * they open and glow. Each is about 1 wide, sits on something flat at z = 0, and opens toward +z.
 */
export class Glimmers {
  readonly group = new Group()
  private readonly parts: { part: Part; mesh: InstancedMesh }[]
  private readonly open: number[]
  /** Which ones are in the dark, from 0 to 1. A bit of light between makes them shiver. */
  readonly dark: number[]
  private time = Math.random() * 9
  private readonly spot = new Object3D()
  private readonly color = new Color()

  constructor(private readonly places: Object3D[]) {
    this.open = places.map(() => 0)
    this.dark = places.map(() => 0)
    for (const place of places) place.updateMatrix()
    this.parts = GLIMMER.map((part) => {
      const mesh = new InstancedMesh(part.shape(), part.look(), part.count * places.length)
      mesh.frustumCulled = false
      mesh.castShadow = !part.glow
      return { part, mesh }
    })
    this.group.add(...this.parts.map(({ mesh }) => mesh))
    this.update(0)
  }

  update(dt: number): void {
    this.time += dt
    this.open.forEach((open, i) => (this.open[i] = open + (this.dark[i] - open) * (1 - Math.exp(-dt * (this.dark[i] > open ? 4 : 9)))))
    for (const { part, mesh } of this.parts) this.places.forEach((place, i) => this.pose(part, mesh, place, i))
  }

  private pose({ count, glow, pose }: Part, mesh: InstancedMesh, place: Object3D, animal: number): void {
    const { spot, color } = this
    const open = this.open[animal]
    for (let i = 0; i < count; i++) {
      spot.scale.setScalar(1)
      pose(spot, i, open, this.time + animal * 1.7)
      spot.updateMatrix()
      const at = animal * count + i
      mesh.setMatrixAt(at, spot.matrix.premultiply(place.matrix))
      if (glow) mesh.setColorAt(at, color.set(glow[0]).lerp(LIT.set(glow[1]), open * open))
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }
}
