import { Vector3 } from 'three'
import type { Board } from './shelterBoard'

/** Where everything is on the screen. One square is `size` wide in the frame, and `small` beside it. */
export interface Layout {
  size: number
  small: number
  frame: Vector3
  tray: { middle: Vector3; wide: number; tall: number }
  /** Where each piece waits. */
  slots: Vector3[]
  /** How high the shell walkers stand, and how big they are. */
  ground: number
  walker: { z: number; size: number }
  star: [x: number, y: number]
}

/** The tray is on the right. */
const WIDE = {
  most: 5.4,
  frame: new Vector3(-2.35, 3.42, 0),
  tray: { middle: new Vector3(3.35, 3.35, -0.25), wide: 4.1, tall: 4.9 },
  manyAcross: 2,
  ground: 0,
  walker: { z: 0.7, size: 1.15 },
  star: [-9, 4] as [number, number],
}

/** The tray is at the bottom, and the shell walkers stand on top of it. */
const TALL = {
  most: 5,
  frame: new Vector3(0, 7, 0),
  tray: { middle: new Vector3(0, 2, -0.25), wide: 5.5, tall: 3.5 },
  manyAcross: 3,
  ground: 3.78,
  walker: { z: 0.1, size: 1 },
  star: [2, 13] as [number, number],
}

/** With this many pieces or fewer, they fit in two rows of two. */
const FEW = 4

export function layoutFor({ wide, tall, pieces }: Board, isTall: boolean): Layout {
  const { most, manyAcross, tray, ...same } = isTall ? TALL : WIDE
  const across = pieces.length > FEW ? manyAcross : 2
  const down = pieces.length > FEW ? 6 / manyAcross : 2
  const [w, h] = [tray.wide / across, tray.tall / down]
  return {
    ...same,
    tray,
    size: Math.min(most / wide, 4.1 / tall, 1.25),
    small: Math.min(0.46, (Math.min(w, h) * 0.98) / 4.3),
    slots: pieces.map((_, i) => new Vector3(tray.middle.x + ((i % across) - (across - 1) / 2) * w, tray.middle.y + ((down - 1) / 2 - Math.floor(i / across)) * h, 0)),
  }
}
