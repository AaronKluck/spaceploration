import { ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial } from 'three'
import { planet } from '../world/planets'

/** How big Earth is next to the duck, and how high the ground is that it stands on. A big duck, so that we see both. */
const EARTH = 3
const GROUND = -0.75
/** The arrows are this far to the side of the duck, beside its head and its feet. */
const ASIDE = 1.15
const [HEAD, FEET] = [0.85, -0.5]

/** An arrow that points down. The longer and wider it is, the harder the pull. */
class PullArrow {
  readonly group = new Group()
  private readonly shaft: Mesh
  private readonly tip: Mesh

  constructor(high: number, paint: MeshBasicMaterial) {
    this.shaft = new Mesh(new CylinderGeometry(0.07, 0.07, 1, 20).translate(0, -0.5, 0), paint)
    this.tip = new Mesh(new ConeGeometry(0.19, 0.3, 28).rotateX(Math.PI).translate(0, -0.15, 0), paint)
    // On top of Earth, which would hide the lower one.
    this.shaft.renderOrder = this.tip.renderOrder = 5
    this.group.add(this.shaft, this.tip)
    this.group.position.set(ASIDE, high, 0)
  }

  pull(long: number): void {
    this.group.visible = long > 0.02
    this.shaft.scale.y = Math.max(0.02, long)
    this.tip.position.y = -long
    // It grows out of nothing.
    const wide = Math.min(1, long / 0.2 + 0.1) * (1 + Math.max(0, long - 0.6) * 0.6)
    this.group.scale.set(wide, Math.min(1, wide), 1)
  }
}

/** Shows why the feet are pulled harder: two arrows beside the duck, and Earth below it. */
export class PullPicture {
  readonly group = new Group()
  private readonly paint = new MeshBasicMaterial({ color: '#ff5fa8', toneMapped: false, transparent: true, depthTest: false })
  private readonly head = new PullArrow(HEAD, this.paint)
  private readonly feet = new PullArrow(FEET, this.paint)
  private readonly earth = planet('earth', true)

  constructor() {
    this.earth.group.scale.setScalar(EARTH)
    this.group.add(this.head.group, this.feet.group, this.earth.group)
  }

  /** At `near` 1 the duck stands on Earth, and at 0 Earth is out of the picture. */
  update(dt: number, near: number, head: number, feet: number): void {
    this.earth.group.visible = near > 0
    this.earth.group.position.y = GROUND - EARTH - 6 * (1 - near)
    this.earth.ball.rotation.y += dt * 0.08
    this.head.pull(head)
    this.feet.pull(feet)
  }
}
