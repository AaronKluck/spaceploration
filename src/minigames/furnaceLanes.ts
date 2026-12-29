import { MathUtils, Vector3 } from 'three'
import type { Board } from './furnaceBoard'

/** From the middle to the first piece, and from there to the edge of the star behind the last one. */
const [FIRST, REST] = [1.2, 1.2]

/** Where the lanes of a star are. The first one points up, or two of them do. */
export class FurnaceLanes {
  readonly count: number
  /** The angle of the first lane. */
  readonly turn: number
  /** How far the last piece in a lane is from the middle, and the edge of the star. */
  readonly reach: number
  readonly edge: number

  constructor({ lanes, deep }: Board) {
    this.count = lanes.length
    this.turn = Math.PI / 2 + (this.count % 2 ? 0 : Math.PI / this.count)
    this.reach = FIRST + deep - 1
    this.edge = this.reach + REST
  }

  way(lane: number, far: number): Vector3 {
    const a = this.turn - (lane * Math.PI * 2) / this.count
    return new Vector3(Math.cos(a) * far, Math.sin(a) * far, 0)
  }

  spot(lane: number, i: number): Vector3 {
    return this.way(lane, FIRST + i).setZ(0.4)
  }

  /** The lane at this point, or the space outside of the star. */
  at({ x, y }: Vector3): number | 'out' | undefined {
    const far = Math.hypot(x, y)
    if (far > this.edge - 0.1) return 'out'
    if (far < 0.45) return undefined
    const turns = (this.turn - Math.atan2(y, x)) / (Math.PI * 2)
    return MathUtils.euclideanModulo(Math.round(turns * this.count), this.count)
  }
}

/** Pixels that the buttons and the words need: left, right, bottom and top. */
export function freeSpace(): [number, number, number, number] {
  if (innerWidth < innerHeight) return [6, 6, Math.min(210, innerHeight * 0.25), Math.min(220, innerHeight * 0.26)]
  return innerHeight < 500 ? [70, 210, 8, 8] : [90, 260, 24, 24]
}
