import type { Level, Point } from './slingGravity'

/** Each level shows one thing about gravity. All of them can be won, but aiming straight at the gate never works. */
export type LessonId = 'far' | 'close' | 'soft' | 'onward'

export interface Lesson {
  id: LessonId
  level: Level
}

const GATE = 1.35
const MOON = 0.6
const gate = (x: number, y: number) => ({ x, y, r: GATE })
const moon = (x: number, y: number) => ({ x, y, r: MOON })

const LESSONS: Lesson[] = [
  // Pass the planet far away, and the path bends a little.
  { id: 'far', level: { from: { x: -6, y: -1.1 }, gate: gate(5.1, 2.1), moons: [] } },
  // Pass closer, and it bends more. A moon is in the way of the wide path around the other side.
  { id: 'close', level: { from: { x: -6, y: -2.3 }, gate: gate(4.2, 3.1), moons: [moon(0.4, 3.7)] } },
  // Throw softly, and it bends the most. No hard throw can turn this far.
  { id: 'soft', level: { from: { x: -6, y: -1.3 }, gate: gate(2, 3.6), moons: [moon(-4.2, 1.2)] } },
  // Slip in between a moon and the planet, and off to the next world.
  { id: 'onward', level: { from: { x: -6, y: -1.9 }, gate: gate(5.7, 1.5), moons: [moon(1.7, -2.8), moon(2, 4)] } },
]

const flip = <P extends Point>(p: P): P => ({ ...p, y: -p.y })
const flipLevel = ({ from, gate, moons }: Level): Level => ({ from: flip(from), gate: flip(gate), moons: moons.map(flip) })

/** Half of the levels are upside down, so a second visit is not the same again. */
export const dealLevels = (random: () => number = Math.random): Lesson[] =>
  LESSONS.map((lesson) => (random() < 0.5 ? lesson : { ...lesson, level: flipLevel(lesson.level) }))
