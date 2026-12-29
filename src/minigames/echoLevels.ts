import type { Station } from './echoDeal'

/** One star: his echo opens the gates, and he hardly has to plan. On the first one it even happens by itself. On the last one he has to notice it. */
const EASY: Station[] = [
  { size: { wide: 5, tall: 3 }, tiles: 9, doors: 1, late: 4, spare: 3, straight: true, byItself: true, gentle: true },
  { size: { wide: 5, tall: 3 }, tiles: 11, doors: 1, late: 4, spare: 2.5, byItself: true, gentle: true },
  { size: { wide: 5, tall: 4 }, tiles: 13, doors: 2, late: 4, spare: 2.2, gentle: true },
]

/** Two stars: two gates in one walk, and then gates that need him and his echo on two buttons at the same time. All the hard ones have a trick, and the ship tells him. */
const MIDDLE: Station[] = [
  { size: { wide: 5, tall: 4 }, tiles: 13, doors: 2, late: 4, spare: 1.8, gentle: true },
  { size: { wide: 5, tall: 4 }, tiles: 12, doors: 1, plates: 2, late: 3, spare: 2, trick: true },
  { size: { wide: 5, tall: 4 }, tiles: 13, doors: 2, late: 4, spare: 1.7, luck: 0.4, think: 5, trick: true },
  { size: { wide: 5, tall: 4 }, tiles: 13, doors: 1, plates: 2, late: 4, spare: 1.7, luck: 0.4, think: 5, trick: true },
  { size: { wide: 5, tall: 4 }, tiles: 14, doors: 2, plates: 2, late: 3, spare: 1.7, luck: 0.4, think: 5, trick: true },
]

/** Three stars: few steps to spare, and later a second echo. All have two colors of gates, because he goes back one when he loses, and that should not be a lot easier. */
const HARD: Station[] = [
  { size: { wide: 5, tall: 4 }, tiles: 14, doors: 2, late: 4, spare: 1.4, luck: 0.1, think: 6 },
  { size: { wide: 5, tall: 4 }, tiles: 14, doors: 2, plates: 2, late: 4, spare: 1.4, luck: 0.1, think: 6 },
  { size: { wide: 5, tall: 4 }, tiles: 14, doors: 2, plates: 2, late: 3, echoes: 2, spare: 1.5, luck: 0.1, think: 6 },
  { size: { wide: 5, tall: 4 }, tiles: 15, doors: 2, late: 5, spare: 1.4, luck: 0.1, think: 7 },
  { size: { wide: 5, tall: 4 }, tiles: 14, doors: 2, plates: 2, late: 5, spare: 1.35, luck: 0.1, think: 7 },
  { size: { wide: 5, tall: 4 }, tiles: 15, doors: 2, plates: 3, late: 3, echoes: 2, spare: 1.35, luck: 0.1, think: 7 },
  { size: { wide: 5, tall: 4 }, tiles: 14, doors: 2, plates: 2, late: 3, echoes: 2, spare: 1.35, luck: 0.1, think: 7 },
]

export const ECHO_LEVELS = [EASY, MIDDLE, HARD]
