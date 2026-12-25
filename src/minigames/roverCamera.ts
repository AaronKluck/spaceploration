import { PerspectiveCamera, Vector3 } from 'three'

/** Seen from above, a bit from our side. On an upright screen it is lower, which leaves room for a wider map. */
const VIEW = new Vector3(0, 1.45, 1).normalize()
const VIEW_UPRIGHT = new Vector3(0, 1.1, 1).normalize()
/** The nearest and farthest the camera can be. */
const NEAR = 4
const FAR = 60
/** How many squares the picture moves up to look over the front edge. */
const PEEK = 1.3

interface Box {
  left: number
  right: number
  top: number
  bottom: number
}

/** Fits the map into the part of the screen that the buttons leave free. */
export class RoverCamera {
  readonly camera = new PerspectiveCamera(30, 1, 0.1, 900)
  /** How far the picture is moved, in pixels, and how big a square is. */
  private shift = { x: 0, y: 0, square: 0 }
  private peek = 0

  /** `room` is the free part of the screen, and `size` is how many squares wide the map is. */
  aim(room: DOMRect, size: number): void {
    if (!room.width || !room.height) return
    this.camera.clearViewOffset()
    const box = this.fit(room, corners(size / 2 + 0.1))
    this.shift = {
      x: (box.left + box.right - room.left - room.right) / 2,
      y: (box.top + box.bottom - room.top - room.bottom) / 2,
      square: (box.bottom - box.top) / size,
    }
    this.slide()
  }

  /** Looks over the front edge, from 0 to 1. */
  lookOver(peek: number): void {
    if (peek === this.peek) return
    this.peek = peek
    this.slide()
  }

  /** Tries distances until the map just fits. */
  private fit(room: DOMRect, points: Vector3[]): Box {
    let [near, far] = [NEAR, FAR]
    for (let i = 0; i < 18; i++) {
      const middle = (near + far) / 2
      const { left, right, top, bottom } = this.boxFrom(middle, points)
      if (right - left > room.width || bottom - top > room.height) near = middle
      else far = middle
    }
    return this.boxFrom(far, points)
  }

  /** Where the points are on the screen, seen from this far away. */
  private boxFrom(distance: number, points: Vector3[]): Box {
    this.camera.position.copy(innerHeight > innerWidth ? VIEW_UPRIGHT : VIEW).multiplyScalar(distance)
    this.camera.lookAt(0, 0, 0)
    this.camera.updateMatrixWorld()
    const seen = points.map((p) => p.clone().project(this.camera))
    const xs = seen.map((p) => ((p.x + 1) / 2) * innerWidth)
    const ys = seen.map((p) => ((1 - p.y) / 2) * innerHeight)
    return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) }
  }

  private slide(): void {
    const { x, y, square } = this.shift
    this.camera.setViewOffset(innerWidth, innerHeight, x, y + this.peek * square * PEEK, innerWidth, innerHeight)
  }
}

/** The far edge with room for rocks, and the near edge with the side of the map below it. */
const corners = (half: number): Vector3[] => [-half, half].flatMap((x) => [new Vector3(x, 0.75, -half), new Vector3(x, -0.5, half)])
