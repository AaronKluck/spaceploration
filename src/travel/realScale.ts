import {
  BufferGeometry,
  Group,
  InstancedMesh,
  LineBasicMaterial,
  LineLoop,
  Matrix4,
  MeshBasicMaterial,
  SphereGeometry,
  Vector3,
} from 'three'
import { AU, EARTH_REAL, MARS_AU, MOON_DISTANCE, real, SUN_X } from './bodies'

const EARTHS = 30

/** Extra drawings for the real map: paths around the Sun, and a row of Earths reaching the Moon. */
export class RealScale {
  readonly group = new Group()
  private readonly orbitPaint = new LineBasicMaterial({ color: '#a99be0', transparent: true, opacity: 0 })
  private readonly rowPaint = new MeshBasicMaterial({ color: '#8fc4ff', transparent: true, opacity: 0 })
  private readonly orbits = [orbit(AU, this.orbitPaint), orbit(AU * MARS_AU, this.orbitPaint)]
  private readonly row = new InstancedMesh(new SphereGeometry(real(6371) * 0.94, 20, 14), this.rowPaint, EARTHS)

  constructor() {
    this.group.add(...this.orbits, this.row)
    const m = new Matrix4()
    for (let i = 0; i < EARTHS; i++) {
      this.row.setMatrixAt(i, m.makeTranslation(EARTH_REAL.x + MOON_DISTANCE * ((i + 0.5) / EARTHS), 0, 0))
    }
    this.row.frustumCulled = false
  }

  /** `realness` is how far the map has changed; `closeness` is how far it has zoomed in on Earth. */
  show(realness: number, closeness: number): void {
    this.orbitPaint.opacity = realness * 0.6 * (1 - closeness)
    this.rowPaint.opacity = realness * closeness * 0.4
    this.row.visible = this.rowPaint.opacity > 0
    for (const o of this.orbits) o.visible = this.orbitPaint.opacity > 0
  }
}

function orbit(radius: number, paint: LineBasicMaterial): LineLoop {
  const points = Array.from({ length: 160 }, (_, i) => {
    const a = (i / 160) * Math.PI * 2
    return new Vector3(SUN_X + Math.cos(a) * radius, 0, Math.sin(a) * radius)
  })
  return new LineLoop(new BufferGeometry().setFromPoints(points), paint)
}
