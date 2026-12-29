import type { Station } from './echoDeal'

/** One star: his echo opens the gates, and he hardly has to plan. On the first one it even happens by itself. */
const EASY: Station[] = [
  { size: { wide: 5, tall: 3 }, tiles: 9, doors: 1, late: 4, spare: 3, straight: true, gentle: true },
  { size: { wide: 5, tall: 3 }, tiles: 11, doors: 1, late: 4, spare: 2.5, gentle: true },
  { size: { wide: 5, tall: 4 }, tiles: 13, doors: 2, late: 4, spare: 2.2, gentle: true },
]

/** Two stars: two gates in one walk, and then gates that need him and his echo on two buttons at the same time. */
const MIDDLE: Station[] = [
  { size: { wide: 5, tall: 4 }, tiles: 13, doors: 2, late: 4, spare: 1.8, gentle: true },
  { size: { wide: 5, tall: 4 }, tiles: 12, doors: 1, plates: 2, late: 3, spare: 2 },
  { size: { wide: 5, tall: 4 }, tiles: 13, doors: 2, late: 4, spare: 1.7, luck: 0.4, think: 5 },
  { size: { wide: 5, tall: 4 }, tiles: 13, doors: 1, plates: 2, late: 4, spare: 1.7, luck: 0.4, think: 5 },
  { size: { wide: 5, tall: 4 }, tiles: 14, doors: 2, plates: 2, late: 3, spare: 1.7, luck: 0.4, think: 5 },
]

/** Three stars: few steps to spare, and from the third one on there is a second echo. */
const HARD: Station[] = [
  { size: { wide: 5, tall: 4 }, tiles: 14, doors: 2, late: 4, spare: 1.4, luck: 0.1, think: 6 },
  { size: { wide: 5, tall: 4 }, tiles: 14, doors: 2, plates: 2, late: 4, spare: 1.4, luck: 0.1, think: 6 },
  { size: { wide: 5, tall: 4 }, tiles: 14, doors: 1, plates: 2, late: 3, echoes: 2, spare: 1.5, luck: 0.1, think: 7 },
  { size: { wide: 5, tall: 4 }, tiles: 15, doors: 2, late: 5, spare: 1.4, luck: 0.1, think: 7 },
  { size: { wide: 5, tall: 4 }, tiles: 14, doors: 2, plates: 2, late: 5, spare: 1.35, luck: 0.1, think: 7 },
  { size: { wide: 5, tall: 4 }, tiles: 14, doors: 1, plates: 3, late: 3, echoes: 2, spare: 1.35, luck: 0.1, think: 7 },
  { size: { wide: 5, tall: 4 }, tiles: 14, doors: 2, plates: 2, late: 3, echoes: 2, spare: 1.35, luck: 0.1, think: 7 },
]

export const ECHO_LEVELS = [EASY, MIDDLE, HARD]
