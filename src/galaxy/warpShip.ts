import { Color, ConeGeometry, CylinderGeometry, Group, LatheGeometry, MathUtils, Mesh, MeshBasicMaterial, SphereGeometry, TorusGeometry, Vector2 } from 'three'
import { calm } from '../core/engine'
import { once } from '../core/once'
import { Flame } from '../world/effects'
import { COLORS, paint, solid } from '../world/paint'

const RINGS = [-0.75, 0.55]

/**
 * The warp ship, the same one for every star. Its nose points to the right, and it looks at us. About 3.4 long.
 * It is a character, so it has a face.
 */
export class WarpShip {
  readonly group = new Group()
  private readonly body = new Group()
  private readonly flame = new Flame(0.8, 'ion')
  private readonly glows = RINGS.map(() => new MeshBasicMaterial({ color: '#143a52' }))
  private readonly eyes = new Group()
  private readonly mouth: Mesh
  private time = Math.random() * 9
  private talking = 0

  constructor() {
    const shape = (name: string, make: () => ConeGeometry | LatheGeometry | SphereGeometry | TorusGeometry | CylinderGeometry) => once(`warp-ship-${name}`, make)
    const hull = solid(shape('hull', hullShape), paint(COLORS.white, 'panels'))
    const nose = solid(shape('nose', () => new SphereGeometry(0.17, 24, 16)), COLORS.red)
    nose.position.x = 1.66
    const engine = solid(shape('engine', () => new ConeGeometry(0.42, 0.5, 32, 1, true).rotateZ(-Math.PI / 2)), paint(COLORS.metal, 'metal'))
    engine.position.x = -1.68
    this.body.add(hull, nose, engine)
    RINGS.forEach((x, i) => {
      const ring = solid(shape('ring', () => new TorusGeometry(1.05, 0.1, 16, 64).rotateY(Math.PI / 2)), paint(COLORS.steel, 'metal'))
      const glow = new Mesh(shape('glow', () => new TorusGeometry(0.955, 0.05, 12, 64).rotateY(Math.PI / 2)), this.glows[i])
      const struts = [0, 1, 2].map((n) => {
        const strut = solid(shape('strut', () => new CylinderGeometry(0.05, 0.07, 0.5, 12).translate(0, 0.78, 0)), COLORS.blue)
        strut.rotation.x = (n * Math.PI * 2) / 3 + Math.PI
        return strut
      })
      const all = new Group().add(ring, glow, ...struts)
      all.position.x = x
      this.body.add(all)
    })
    for (const [x, turn] of [[0.98, 0.1], [1.3, 0.3]]) {
      const eye = new Group()
      eye.position.set(x, 0.17, x < 1.1 ? 0.4 : 0.3)
      eye.rotation.y = turn
      const pupil = solid(shape('pupil', () => new SphereGeometry(0.068, 16, 12)), COLORS.dark)
      pupil.position.set(0.02, 0, 0.09)
      eye.add(solid(shape('eye', () => new SphereGeometry(0.135, 24, 16)), COLORS.white), pupil)
      this.eyes.add(eye)
    }
    this.mouth = solid(shape('mouth', () => new TorusGeometry(0.15, 0.036, 10, 24, Math.PI * 0.9).rotateZ(Math.PI * 1.05)), COLORS.red)
    this.mouth.position.set(1.13, -0.07, 0.44)
    this.mouth.rotation.set(0, 0.32, 0.06)
    this.flame.group.rotation.z = -Math.PI / 2
    this.flame.group.position.x = -1.75
    this.body.add(this.eyes, this.mouth, this.flame.group)
    // A bit toward us, so that the whole face shows.
    this.body.rotation.y = -0.38
    this.group.add(this.body)
  }

  /** Its mouth moves for this many seconds. */
  talk(seconds: number): void {
    this.talking = seconds
  }

  /** `power` goes from 0 to 1, and lights up the rings one after the other. */
  update(dt: number, power: number): void {
    this.time += dt
    this.talking = Math.max(0, this.talking - dt)
    const open = this.talking ? 0.8 + Math.abs(Math.sin(this.time * 11)) * 0.9 : 1
    this.mouth.scale.y = MathUtils.damp(this.mouth.scale.y, open, 30, dt)
    this.eyes.scale.y = this.time % 4.2 < 0.13 ? 0.15 : 1
    this.glows.forEach((glow, i) => glow.color.lerpColors(OFF, ON, MathUtils.clamp(power * 2 - i, 0.12, 1)))
    this.flame.power(0.25 + power * 0.75)
    if (!calm.matches) this.body.position.y = Math.sin(this.time * 1.7) * 0.08
  }
}

const OFF = new Color('#143a52')
const ON = new Color('#8ff4ff').multiplyScalar(1.6)

/** Round and friendly, with a point at the front. */
function hullShape(): LatheGeometry {
  const points = Array.from({ length: 41 }, (_, i) => {
    const t = i / 40
    return new Vector2(0.56 * Math.sin(Math.PI * (0.13 + t * 0.87) ** 0.92) ** 0.7 + 0.001, -1.6 + t * 3.3)
  })
  return new LatheGeometry(points, 48).rotateZ(-Math.PI / 2)
}
