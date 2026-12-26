import {
  AdditiveBlending,
  BoxGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { COLORS, paint, solid } from '../world/paint'
import { Flame } from '../world/effects'

/** Everything in the slingshot game that is not a world. All of it is seen from the front, and points to the right. */

/** A small robot with a big dish, like the real Voyagers. */
export function probeModel(): Group {
  const body = new Group()
  body.add(
    solid(new CylinderGeometry(0.19, 0.19, 0.13, 10), paint('#c4862a', 'foil')),
    solid(new SphereGeometry(0.34, 40, 16, 0, Math.PI * 2, 0, 0.95).scale(1, 0.7, 1).rotateX(Math.PI).translate(0, 0.36, 0), dishPaint()),
    solid(new CylinderGeometry(0.012, 0.012, 0.3, 8).translate(0, 0.26, 0), paint(COLORS.metal, 'metal')),
    solid(new SphereGeometry(0.045, 16, 12).translate(0, 0.42, 0), COLORS.red),
    solid(new CylinderGeometry(0.014, 0.014, 0.62, 8).rotateZ(Math.PI / 2).translate(-0.42, 0, 0), paint(COLORS.metal, 'metal')),
    solid(new CylinderGeometry(0.014, 0.014, 0.42, 8).rotateZ(Math.PI / 2).translate(0.34, 0, 0), paint(COLORS.metal, 'metal')),
    solid(new CylinderGeometry(0.05, 0.05, 0.24, 16).rotateZ(Math.PI / 2).translate(-0.66, 0, 0), COLORS.dark),
    solid(new BoxGeometry(0.13, 0.13, 0.13).translate(0.55, 0, 0), COLORS.blue),
  )
  // The dish leans toward us, so that he can see into it.
  body.rotation.set(0.75, 0, -Math.PI / 2)
  return new Group().add(body)
}

function dishPaint(): MeshStandardMaterial {
  const white = paint(COLORS.white).clone()
  white.side = DoubleSide
  return white
}

/** The arms go from the hub to the two tips, which hold the band. */
const PRONG = 0.66
const HUB = new Vector3(-0.4, 0, 0)
const TIP = new Vector3(0.22, PRONG, 0)

/** The launcher: a little space station with two arms, and a stretchy band between them. */
export class Launcher {
  readonly group = new Group()
  private readonly turning = new Group()
  private readonly bands: Mesh[]
  private readonly bandPaint = new MeshStandardMaterial({ color: COLORS.yellow, roughness: 0.5 })

  constructor() {
    const arms = [-1, 1].map((side) =>
      new CylinderGeometry(0.06, 0.1, TIP.distanceTo(HUB), 20)
        .rotateZ(-Math.PI / 2 + side * Math.atan2(PRONG, TIP.x - HUB.x))
        .translate((TIP.x + HUB.x) / 2, (side * PRONG) / 2, 0),
    )
    this.turning.add(
      solid(mergeGeometries(arms), COLORS.red),
      solid(new SphereGeometry(0.2, 32, 24).translate(HUB.x, 0, -0.05), COLORS.white),
      solid(new TorusGeometry(0.22, 0.04, 12, 40).translate(HUB.x, 0, -0.02), paint(COLORS.metal, 'metal')),
      ...[-1, 1].map((side) => solid(new SphereGeometry(0.11, 24, 18).translate(TIP.x, side * PRONG, 0), paint(COLORS.steel, 'metal'))),
      ...[-1, 1].map((side) => solid(new BoxGeometry(0.34, 0.5, 0.02).translate(HUB.x - 0.05, side * 0.6, -0.12), COLORS.blue)),
    )
    this.bands = [-1, 1].map(() => {
      const band = new Mesh(new CylinderGeometry(0.035, 0.035, 1, 10).translate(0, 0.5, 0), this.bandPaint)
      this.turning.add(band)
      return band
    })
    this.group.add(this.turning)
  }

  /** Turns to where the probe will go. `pull` is how far back the band is, and `power` colors it from yellow to red. */
  aim(angle: number, pull: number, power: number): void {
    this.turning.rotation.z = angle
    this.bandPaint.color.set(COLORS.yellow).lerp(HARD, power)
    this.bands.forEach((band, i) => stretch(band, new Vector3(TIP.x, (i ? 1 : -1) * PRONG, 0), new Vector3(-pull, 0, 0)))
  }
}

const HARD = new Color('#ff2413')
const UP = new Vector3(0, 1, 0)

/** Puts a cylinder of length 1 between two points. */
function stretch(mesh: Mesh, from: Vector3, to: Vector3): void {
  const along = to.clone().sub(from)
  mesh.position.copy(from)
  mesh.scale.set(1, along.length(), 1)
  mesh.quaternion.setFromUnitVectors(UP, along.normalize())
}

const LAMPS = 16

/** The ring to fly through, of radius 1, with lamps all around. */
export class Gate {
  readonly group = new Group()
  /** A closed ring is dark, because he has to go through another one first. */
  open = true
  private readonly lamps = new MeshBasicMaterial()
  private readonly inside = new MeshBasicMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending })
  private readonly rim: MeshStandardMaterial
  private flash = 0
  private clock = 0

  constructor(private readonly color: string = COLORS.yellow) {
    this.rim = paint(color).clone()
    const lamps: BufferGeometry[] = Array.from({ length: LAMPS }, (_, i) => {
      const a = (i / LAMPS) * Math.PI * 2
      return new SphereGeometry(0.045, 12, 10).translate(Math.cos(a), Math.sin(a), 0.09)
    })
    this.group.add(
      solid(new TorusGeometry(1, 0.085, 20, 96), this.rim),
      new Mesh(mergeGeometries(lamps), this.lamps),
      new Mesh(new RingGeometry(0, 1, 64), this.inside),
    )
  }

  /** The probe went through. */
  cheer(): void {
    this.flash = 1
  }

  update(dt: number): void {
    this.clock += dt
    this.flash = Math.max(0, this.flash - dt * 0.8)
    this.group.rotation.z += dt * (0.25 + this.flash * 9)
    this.inside.opacity = this.open ? 0.12 + Math.sin(this.clock * 3) * 0.05 + this.flash * 0.6 : 0
    this.inside.color.set(this.flash ? '#7dff9a' : this.color)
    this.lamps.color.set(this.open ? '#fff2a8' : '#5a5570')
    this.rim.color.set(this.open ? this.color : '#7d7894')
  }
}

/** The next world, far away. */
export function farWorld(ball: string, ring: string): Group {
  const hoop = new Mesh(new RingGeometry(1.35, 2.15, 72), new MeshStandardMaterial({ color: ring, emissive: ring, emissiveIntensity: 0.45, roughness: 0.9, side: DoubleSide }))
  hoop.rotation.set(1.2, 0.3, 0)
  return new Group().add(solid(new SphereGeometry(1, 48, 32), paint(ball, 'cloth')), hoop)
}

/** A small fire behind the probe, right after it is let go. */
export function spark(): Flame {
  const flame = new Flame(0.45)
  flame.group.rotation.z = -Math.PI / 2
  flame.group.position.x = -0.3
  return flame
}
