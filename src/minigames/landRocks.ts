/** The "rocks" twist, without any 3D: a row of rocks with one clear spot to land in. */

export const RING = 2.3
/** The rocks reach this far to each side. */
export const FIELD_EDGE = 8.5
const SPACING = 1.7
/** How far the lander sticks out to each side. A bit less than it looks, to be kind. */
const LANDER = 1

export interface Rock {
  x: number
  /** From its middle to its side. */
  wide: number
  tall: number
  smashed: boolean
}

export interface RockField {
  /** Where the lander starts, on the other side from the ring. */
  start: number
  ring: number
  rocks: Rock[]
}

/** Rocks everywhere but the ring, with one tall stack in the way. */
export function newRockField(random: () => number = Math.random): RockField {
  const side = random() < 0.5 ? -1 : 1
  const ring = side * (3 + random() * 1.2)
  const inTheWay = rowOfRocks(ring, -side, random)
  inTheWay[1].tall = 4.6
  return { start: -side * 3.6, ring, rocks: [...inTheWay, ...rowOfRocks(ring, side, random)] }
}

/** Rocks from the ring to the edge. `way` is -1 for left and 1 for right. */
function rowOfRocks(ring: number, way: number, random: () => number): Rock[] {
  const rocks: Rock[] = []
  for (let x = ring + way * (RING + 1); Math.abs(x) < FIELD_EDGE; x += way * SPACING) {
    rocks.push({ x, wide: 0.75 + random() * 0.2, tall: 1 + random() * 1.1, smashed: false })
  }
  return rocks
}

/** Smashes every rock under the lander if it touches one, so the same spot is clear next time. */
export function smashRocks({ rocks }: RockField, x: number, height: number): boolean {
  const under = rocks.filter((r) => !r.smashed && Math.abs(r.x - x) < r.wide + LANDER)
  if (!under.some((r) => height < r.tall)) return false
  for (const rock of under) rock.smashed = true
  return true
}
