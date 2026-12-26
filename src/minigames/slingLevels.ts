import type { SlingTwist } from '../content/place'
import type { Circle, Level, Point } from './slingGravity'

/**
 * Each level shows one thing about gravity. All of them can be won, but aiming straight at a ring never works.
 * - `far`, `close`, `soft`, `onward`: the plain throws.
 * - `both...`: through a blue ring first. Its place decides how hard he has to pull.
 * - `moving...`: the gate goes around the planet with a moon.
 * - `next`, `watchMoon`: nothing new to explain, in any of them.
 */
export type LessonId =
  | ('far' | 'close' | 'soft' | 'onward')
  | ('both' | 'bothSoft' | 'bothMiddle' | 'bothOnward')
  | ('moving' | 'movingAway' | 'movingBoth' | 'movingAll')
  | ('next' | 'watchMoon')

export interface Lesson {
  id: LessonId
  level: Level
  /** The next world waits behind the gate. */
  onward?: boolean
}

const START = -6
const gate = (x: number, y: number, r = 1.35): Circle => ({ x, y, r })
const stop = (x: number, y: number): Circle => ({ x, y, r: 1 })
const moon = (x: number, y: number, r = 0.6): Circle => ({ x, y, r })
/** Moves around the planet, and never leaves the picture. */
const movingGate = (x: number, y: number): Circle => gate(x, y, 1.15)
/** So close to the planet that it is much faster than the gate. */
const fastMoon = (x: number, y: number): Circle => moon(x, y, 0.5)

const LESSONS: Record<SlingTwist, Lesson[]> = {
  bend: [
    // Pass the planet far away, and the path bends a little.
    { id: 'far', level: { from: { x: START, y: -1.1 }, gate: gate(5.1, 2.1), moons: [] } },
    // Pass closer, and it bends more. A moon is in the way of the wide path around the other side.
    { id: 'close', level: { from: { x: START, y: -2.3 }, gate: gate(4.2, 3.1), moons: [moon(0.4, 3.7)] } },
    // Throw softly, and it bends the most. No hard throw can turn this far.
    { id: 'soft', level: { from: { x: START, y: -1.3 }, gate: gate(2, 3.6), moons: [moon(-4.2, 1.2)] } },
    // Slip in between a moon and the planet, and off to the next world.
    { id: 'onward', onward: true, level: { from: { x: START, y: -1.9 }, gate: gate(5.7, 1.5), moons: [moon(1.7, -2.8), moon(2, 4)] } },
  ],
  stop: [
    // Any hard throw goes through both, if he aims just beside the blue ring.
    { id: 'both', level: { from: { x: START, y: -1 }, stop: stop(-3.2, 0.7), gate: gate(4, 2.7), moons: [] } },
    // Only a soft throw bends enough after the blue ring.
    { id: 'bothSoft', level: { from: { x: START, y: -1.5 }, stop: stop(2.4, -1.9), gate: gate(3.3, 3.6), moons: [] } },
    // Not too hard, and not too soft.
    { id: 'bothMiddle', level: { from: { x: START, y: -0.6 }, stop: stop(-3.4, -0.8), gate: gate(3.3, 2.8), moons: [] } },
    // Any pull can work, if the path comes down on the right side of the moon.
    { id: 'watchMoon', level: { from: { x: START, y: -0.6 }, stop: stop(-2.9, 0.8), gate: gate(3.7, -2.8), moons: [moon(3, 1)] } },
    // Softly again, but the blue ring is far away, and a moon is close to the way.
    { id: 'bothOnward', onward: true, level: { from: { x: START, y: -0.8 }, stop: stop(2.5, 3), gate: gate(5.2, -1.2), moons: [moon(4.5, 2.2)] } },
  ],
  orbit: [
    // It comes toward him.
    { id: 'moving', level: { from: { x: START, y: -1.4 }, gate: movingGate(0.1, 3.8), moons: [], orbit: 1 } },
    // It goes around the back of the planet, so he throws to the side where nothing is yet.
    { id: 'next', level: { from: { x: START, y: -1.1 }, gate: movingGate(3.1, 2.2), moons: [], orbit: -1 } },
    // It flies away from him, and another moon goes around much faster.
    { id: 'movingAway', level: { from: { x: START, y: -0.8 }, gate: gate(-3.7, 1, 1.05), moons: [fastMoon(-1.3, 1.8)], orbit: -1 } },
    // Through the blue ring, and then the gate comes around the planet to meet the probe.
    { id: 'movingBoth', level: { from: { x: START, y: -1.1 }, stop: stop(0.7, -3.5), gate: movingGate(0.1, 3.8), moons: [], orbit: -1 } },
    // The same, but the gate comes from behind him.
    { id: 'next', level: { from: { x: START, y: -2.2 }, stop: stop(-2.6, -1.8), gate: movingGate(-3.8, 0.3), moons: [], orbit: -1 } },
    // Everything at once.
    { id: 'watchMoon', level: { from: { x: START, y: -1.3 }, stop: stop(0.6, 2.7), gate: movingGate(-2.5, -2.9), moons: [fastMoon(-1.8, 1.8)], orbit: 1 } },
    // Everything at once, and only softly.
    { id: 'movingAll', level: { from: { x: START, y: -2.3 }, stop: stop(3.5, -2.1), gate: movingGate(-2.5, 2.9), moons: [fastMoon(0.2, -2.5)], orbit: -1 } },
  ],
}

const flip = <P extends Point>(p: P): P => ({ ...p, y: -p.y })
const flipLevel = ({ from, gate, moons, stop, orbit }: Level): Level => ({
  from: flip(from),
  gate: flip(gate),
  moons: moons.map(flip),
  stop: stop && flip(stop),
  orbit: orbit && (orbit === 1 ? -1 : 1),
})

/** Half of the levels are upside down, so a second visit is not the same again. */
export const dealLevels = (twist: SlingTwist = 'bend', random: () => number = Math.random): Lesson[] =>
  LESSONS[twist].map((lesson) => (random() < 0.5 ? lesson : { ...lesson, level: flipLevel(lesson.level) }))
