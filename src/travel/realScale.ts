import {
  BufferGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  LineBasicMaterial,
  LineLoop,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  SphereGeometry,
  Vector3,
} from 'three'
import {
  AU,
  BELT_AU,
  EARTH_REAL,
  JUPITER_AU,
  MARS_AU,
  MERCURY_AU,
  MOON_DISTANCE,
  NEPTUNE_AU,
  PLUTO_AU,
  real,
  SATURN_AU,
  SUN_X,
  URANUS_AU,
  VENUS_AU,
} from './bodies'

const EARTHS = 30

/** Extra drawings for the real map: paths around the Sun, a haze where the asteroid belt is, and a row of Earths reaching the Moon. */
export class RealScale {
  readonly group = new Group()
  private readonly orbitPaint = new LineBasicMaterial({ color: '#a99be0', transparent: true, opacity: 0 })
  private readonly rowPaint = new MeshBasicMaterial({ color: '#8fc4ff', transparent: true, opacity: 0 })
  private readonly orbits = [1, MARS_AU, VENUS_AU, MERCURY_AU, JUPITER_AU, SATURN_AU, URANUS_AU, NEPTUNE_AU, PLUTO_AU].map((far) => orbit(AU * far, this.orbitPaint))
  // Not rocks: the real ones are far too small and far apart to see.
  private readonly beltPaint = new MeshBasicMaterial({ color: '#c9a77a', transparent: true, opacity: 0, side: DoubleSide, depthWrite: false })
  private readonly belt = new Mesh(new RingGeometry(AU * BELT_AU.from, AU * BELT_AU.to, 160).rotateX(Math.PI / 2), this.beltPaint)
  private readonly row = new InstancedMesh(new SphereGeometry(real(6371) * 0.94, 20, 14), this.rowPaint, EARTHS)

  constructor() {
    this.belt.position.x = SUN_X
    this.group.add(...this.orbits, this.belt, this.row)
    const m = new Matrix4()
    for (let i = 0; i < EARTHS; i++) {
      this.row.setMatrixAt(i, m.makeTranslation(EARTH_REAL.x + MOON_DISTANCE * ((i + 0.5) / EARTHS), 0, 0))
    }
    this.row.frustumCulled = false
  }

  /** `realness` is how far the map has changed; `closeness` is how far it has zoomed in on Earth. */
  show(realness: number, closeness: number): void {
    this.orbitPaint.opacity = realness * 0.6 * (1 - closeness)
    this.beltPaint.opacity = realness * 0.13 * (1 - closeness)
    this.belt.visible = this.beltPaint.opacity > 0
    this.rowPaint.opacity = realness * closeness * 0.4
    this.row.visible = this.rowPaint.opacity > 0
    for (const o of this.orbits) o.visible = this.orbitPaint.opacity > 0
  }
}

function orbit(radius: number, paint: LineBasicMaterial): LineLoop {
  // Enough corners to look round, even on the biggest circle.
  const corners = 720
  const points = Array.from({ length: corners }, (_, i) => {
    const a = (i / corners) * Math.PI * 2
    return new Vector3(SUN_X + Math.cos(a) * radius, 0, Math.sin(a) * radius)
  })
  return new LineLoop(new BufferGeometry().setFromPoints(points), paint)
}
