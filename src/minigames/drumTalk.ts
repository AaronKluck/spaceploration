import { DRUM_LINES } from '../content/galaxyLines'
import type { DrumSong } from '../content/stops'
import type { Line } from '../narration/narrator'
import type { Part } from './drumStage'

/** Something the ship says, and the part of the wheel that blinks meanwhile. */
export type Told = [line: Line, part?: Part]

export const RULES: Told[] = [[DRUM_LINES.circles, 'circles'], [DRUM_LINES.none, 'none'], [DRUM_LINES.steps]]

/** What this song has that no song before it had. */
export function newsFor(songs: DrumSong[], index: number): Told[] {
  const isNew = (has: (song: DrumSong) => unknown): boolean => !!has(songs[index]) && !songs.slice(0, index).some(has)
  const news: Told[] = []
  if (isNew((one) => one.play > 1)) news.push([DRUM_LINES.hear])
  if (isNew((one) => one.twice)) news.push([DRUM_LINES.twice, 'twice'])
  if (isNew((one) => one.extra)) news.push([DRUM_LINES.extra])
  return news
}
