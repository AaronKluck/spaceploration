import { DRUM_LINES } from '../content/drumLines'
import type { DrumSong } from '../content/stops'
import type { Line } from '../narration/narrator'
import type { Part } from './drumRim'

/** Something the ship says, and the part of the wheel that blinks meanwhile. */
export type Told = [line: Line, part?: Part]

const RULES: Told[] = [[DRUM_LINES.circles, 'circles'], [DRUM_LINES.none, 'none'], [DRUM_LINES.steps]]

/** What he hears before he starts. With more stars he knows the rules, and only hears what got harder. */
export const rulesFor = (stars: number): Told[] => (stars === 1 ? RULES : [[stars === 2 ? DRUM_LINES.blind : DRUM_LINES.stops]])

/** What this song has that no song before it had. With one star he heard about it for the first time. */
export function newsFor(songs: DrumSong[], index: number, stars: number): Told[] {
  const isNew = (has: (song: DrumSong) => unknown): boolean => !!has(songs[index]) && !songs.slice(0, index).some(has)
  const news: Told[] = []
  if (stars === 1 && isNew((one) => one.play > 1)) news.push([DRUM_LINES.hear])
  if (stars === 1 && isNew((one) => one.twice)) news.push([DRUM_LINES.twice, 'twice'])
  if (stars === 1 && isNew((one) => one.extra)) news.push([DRUM_LINES.extra])
  if (isNew((one) => one.hidden)) news.push([DRUM_LINES.flares, 'flares'])
  if (isNew((one) => one.spot)) news.push([DRUM_LINES.spot, 'circles'])
  return news
}
