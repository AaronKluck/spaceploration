import { Group, MathUtils, type Vector3 } from 'three'
import { aimAt, distance, HALF_PICTURE, probeAt, sightAlong, SIGHT, sizeOf, spotOf, type Board, type Wish } from './flybyBoard'
import { cone, type Beam } from './flybyModels'
import { placeOf } from './flybyMoons'
import { inPicture, type Plan } from './flybyPlan'

/** How long the start of a beam is, at the stops where he is not. */
const STUB = 0.95
/** The beam gets this much wider for a moon at its edge, in degrees at most. */
const MARGIN = 5

/** Shows where the camera points: for every planned picture, and for the one being taken. */
export class FlybyBeams {
  readonly group = new Group()
  private fading: Beam[] = []

  /** All the way over everything in the picture at this stop, and only the start of it at the others. */
  show(board: Board, plan: Plan, now: number, bad: ReadonlySet<number>): void {
    this.clear()
    plan.forEach((wish, stop) => {
      if (!wish) return
      const beam = stop === now ? fullBeam(board, wish, stop) : cone(-HALF_PICTURE, HALF_PICTURE, () => STUB)
      beam.material.opacity = stop === now ? 0.42 : 0.75
      if (bad.has(stop)) beam.material.color.set('#ff5a4a')
      this.place(beam, placeOf(probeAt(board, stop), 0.02), aimAt(board, wish, stop))
    })
  }

  /** A picture, taken right now. It fades away. */
  flash(from: Vector3, aim: number, isGood: boolean): void {
    this.clear()
    const beam = cone(-HALF_PICTURE, HALF_PICTURE, () => SIGHT * 0.9)
    beam.material.color.set(isGood ? '#ffffff' : '#ff9a8a')
    this.place(beam, from, aim)
    this.fading = [beam]
  }

  clear(): void {
    for (const { geometry, material } of this.group.children as Beam[]) {
      geometry.dispose()
      material.dispose()
    }
    this.group.clear()
    this.fading = []
  }

  update(dt: number): void {
    for (const beam of this.fading) beam.material.opacity *= Math.exp(-3.2 * dt)
  }

  private place(beam: Beam, from: Vector3, aim: number): void {
    beam.position.copy(from)
    beam.rotation.y = MathUtils.degToRad(aim)
    this.group.add(beam)
  }
}

/** Reaches the farthest moon in the picture, and covers those at its edge. Big things still throw a shadow in it. */
function fullBeam(board: Board, aimed: Wish, stop: number): Beam {
  const aim = aimAt(board, aimed, stop)
  const things = [aimed, ...inPicture(board, aimed, stop)].map((wish) => ({ ...sizeFrom(board, wish, stop), off: turnTo(aim, aimAt(board, wish, stop)) }))
  const far = Math.max(...things.map(({ end }) => end))
  const from = Math.min(-HALF_PICTURE, ...things.map(({ off, wide }) => off - wide))
  const to = Math.max(HALF_PICTURE, ...things.map(({ off, wide }) => off + wide))
  return cone(from, to, (direction) => Math.min(far, sightAlong(board, stop, aim + direction)))
}

/** Where something ends, seen from this stop, and how many degrees it takes up on each side. */
function sizeFrom(board: Board, wish: Wish, stop: number): { end: number; wide: number } {
  const [away, size] = [distance(probeAt(board, stop), spotOf(board, wish, stop)), sizeOf(wish)]
  return { end: away + Math.min(size, 0.3), wide: Math.min(MARGIN, MathUtils.radToDeg(Math.asin(Math.min(1, size / away)))) }
}

/** The short way from one direction to another, in degrees. Below 0 is to the right. */
const turnTo = (from: number, to: number): number => MathUtils.euclideanModulo(to - from + 180, 360) - 180
