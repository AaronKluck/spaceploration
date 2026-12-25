import { MathUtils, PerspectiveCamera, Plane, Vector3, type Raycaster } from 'three'
import { COLS } from './balloonCourse'

/** Narrow, so far and near things line up almost like on a map. */
const FIELD_OF_VIEW = 9
const VIEW = Math.tan(MathUtils.degToRad(FIELD_OF_VIEW / 2))
/** The whole course has to fit from side to side. */
const WIDE = COLS + 1
const [LOWEST, HIGHEST] = [1.3, 3.4]

/** Pixels kept free for the speech bubble above, and for the counters below. */
function margins(): { top: number; bottom: number } {
  if (innerWidth <= 760) return { top: 205, bottom: 150 }
  return innerHeight <= 480 ? { top: 88, bottom: 58 } : { top: 138, bottom: 118 }
}

/** Fits the whole course on any screen. On a tall one, the heights are farther apart. */
export class BalloonView {
  readonly camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 1, 600)
  /** From one height to the next. */
  tall = LOWEST
  /** How big to draw things. */
  size = 1
  distance = 1
  private readonly plane = new Plane(new Vector3(0, 0, 1), 0)
  private readonly point = new Vector3()

  constructor(private readonly rows: number) {}

  fit(): void {
    const { top, bottom } = margins()
    const free = 1 - (top + bottom) / innerHeight
    const all = Math.max(WIDE / this.camera.aspect, (this.rows * LOWEST) / free)
    this.tall = Math.min(HIGHEST, (all * free) / this.rows)
    this.size = MathUtils.clamp(this.tall / 1.4, 1, 1.75)
    this.distance = all / 2 / VIEW
    const middle = ((this.rows - 1) / 2) * this.tall - ((bottom - top) / 2 / innerHeight) * all
    this.camera.position.set(0, middle, this.distance)
    this.camera.lookAt(0, middle, 0)
  }

  /** A spot in the air. With `z`, it is nearer or farther away, but still looks to be in the same place. */
  at(col: number, row: number, out = new Vector3(), z = 0): Vector3 {
    const { y } = this.camera.position
    const grow = 1 - z / this.distance
    return out.set((col - (COLS - 1) / 2) * grow, y + (row * this.tall - y) * grow, z)
  }

  /** How big to draw something, so that it stays inside its own spot, with room to spare. Then a gap looks as safe as it is. */
  snug(wide: number, high: number): number {
    return Math.min(0.94 / wide, (0.92 * this.tall) / high)
  }

  /** The ground is just under the lowest height. */
  get floor(): number {
    return -Math.max(this.tall / 2, 0.78 * this.size)
  }

  /** Half of how much fits on the screen, from top to bottom. */
  get reach(): number {
    return this.distance * VIEW
  }

  rowAt({ ray }: Raycaster): number {
    if (!ray.intersectPlane(this.plane, this.point)) return 0
    return MathUtils.clamp(Math.round(this.point.y / this.tall), 0, this.rows - 1)
  }
}
