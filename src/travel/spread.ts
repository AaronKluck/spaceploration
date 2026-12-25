/** Keeps names on the real map from covering each other. No 3D in here, so it can be tested on its own. */

export interface Spot {
  x: number
  y: number
}

/** Something that takes up space, around its middle. */
export interface Box extends Spot {
  width: number
  height: number
}

export interface Room {
  width: number
  top: number
  bottom: number
}

/** How wide a circle is, with a little space around it. */
const CIRCLE = 30
/** Between a circle and its name, and between two names. */
const GAP = 8

/** Steps away from the best spot, the shortest first. Sideways steps are bigger, because names are wide. */
const STEPS: Spot[] = grid(16, 24)
  .flatMap((x) => grid(24, 10).map((y) => ({ x, y })))
  .sort((a, b) => length(a) - length(b))

/**
 * Where the middle of each name goes. The best spot is right under its circle, and otherwise the nearest free one.
 * `tags` holds the middle of each circle and the size of its name. Names also stay off everything in `taken`.
 */
export function spread(tags: Box[], room: Room, taken: Box[] = []): Spot[] {
  const full = [...taken, ...tags.map(({ x, y }) => ({ x, y, width: CIRCLE, height: CIRCLE }))]
  return tags.map(({ x, y, width, height }) => {
    const best = { x, y: y + CIRCLE / 2 + GAP + height / 2 }
    const tries = STEPS.map((step) => keepInside({ x: best.x + step.x, y: best.y + step.y, width, height }, room))
    const name = tries.find((spot) => !full.some((box) => touches(spot, box))) ?? tries[0]
    full.push({ ...name, width: width + GAP, height: height + GAP })
    return { x: name.x, y: name.y }
  })
}

const touches = (a: Box, b: Box): boolean =>
  Math.abs(a.x - b.x) < (a.width + b.width) / 2 && Math.abs(a.y - b.y) < (a.height + b.height) / 2

const keepInside = (box: Box, room: Room): Box => ({
  ...box,
  x: clamp(box.x, box.width / 2 + GAP, room.width - box.width / 2 - GAP),
  y: clamp(box.y, room.top + box.height / 2, room.bottom - box.height / 2),
})

const clamp = (value: number, low: number, high: number): number => Math.max(low, Math.min(high, value))

function length({ x, y }: Spot): number {
  return Math.hypot(x, y)
}

function grid(count: number, step: number): number[] {
  return Array.from({ length: count * 2 + 1 }, (_, i) => (i - count) * step)
}
