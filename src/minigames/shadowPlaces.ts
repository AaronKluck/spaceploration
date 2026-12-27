import { Vector3 } from 'three'
import type { Board, Piece } from './shadowBoard'
import { ABOVE } from './shadowWall'

/** The walls are this far behind the last squares, so that what he builds hides less of them. */
export const GAP = 1.35
/** Between the loose pieces, sideways and toward us. */
const APART = [2.4, 3.1]
/** The free part of a screen, from -1 to 1: left, right, bottom, top. */
export type Room = [left: number, right: number, bottom: number, top: number]

/** A flat stone: its middle, and how far it reaches sideways and toward us. */
export interface Slab {
  at: Vector3
  wide: number
  deep: number
}

/** Everything is measured on the hill. */
export interface Places {
  /** Where each loose piece waits. */
  slots: Vector3[]
  /** Under the floor, and under the loose pieces. */
  slabs: [Slab, Slab]
  /** Everything he has to see fits between these. */
  corners: Vector3[]
  room: Room
}

/** The floor in the middle, and the loose pieces on its right, or in front of it on a tall screen. */
export function placesFor({ size, tall, pieces }: Board, isTall: boolean): Places {
  // From the middle to the left and right corners, to the one in front, and to where the walls end.
  const [side, front, back] = [size + GAP, size, -GAP].map((n) => n * Math.SQRT1_2)
  const isFull = pieces.length > 3
  const inRow = isTall ? Math.ceil(pieces.length / (isFull ? 2 : 1)) : isFull ? 2 : 1
  const rows = Math.ceil(pieces.length / inRow)
  const tray = isTall ? new Vector3(0, 0, front + 2.1 + (rows - 1) * 1.55) : new Vector3(side + 2.3 + (isFull ? 1 : 0), 0, -0.4)
  // The highest ones are at the back, so that they don't hide the others.
  const order = pieces.map((_, i) => i).sort((a, b) => highOf(pieces[b]) - highOf(pieces[a]))
  const slots = pieces.map((_, i) => {
    const at = order.indexOf(i)
    return tray.clone().add(new Vector3(((at % inRow) - (inRow - 1) / 2) * APART[0], 0, (Math.floor(at / inRow) - (rows - 1) / 2) * APART[1]))
  })
  const walls = [new Vector3(-side, 0, back), new Vector3(side, 0, back), new Vector3(-side, tall + ABOVE, back), new Vector3(0, tall + ABOVE, back - side), new Vector3(0, 0, front)]
  return {
    slots,
    slabs: [
      { at: new Vector3(0, 0, back), wide: side + 0.6, deep: side + 0.6 },
      { at: tray.setY(-0.04), wide: ((inRow - 1) / 2) * APART[0] + 1.75, deep: ((rows - 1) / 2) * APART[1] + 1.75 },
    ],
    corners: [...walls, ...slots.flatMap((at) => [at.clone().add(new Vector3(-1.1, 0, 0.9)), at.clone().add(new Vector3(1.1, 1.6, 0))])],
    room: roomOf(isTall),
  }
}

const highOf = (piece: Piece): number => Math.max(...piece.map(({ high }) => high))

/** What the buttons and the words leave free. */
function roomOf(isTall: boolean): Room {
  const ends = Math.min(150, innerHeight * 0.17)
  const [left, right, bottom, top] = isTall ? [12, 12, ends, ends] : innerHeight < 500 ? [70, 20, 14, 14] : [90, 30, 110, 96]
  return [(left / innerWidth) * 2 - 1, 1 - (right / innerWidth) * 2, (bottom / innerHeight) * 2 - 1, 1 - (top / innerHeight) * 2]
}
