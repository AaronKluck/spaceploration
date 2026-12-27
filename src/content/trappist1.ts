import type { DrumSong } from './stops'

/** One star: he sees at once what fits. First a song without doubles, then one planet too many, and then three planets. */
export const SONGS: DrumSong[][] = [
  [
    { play: 2, gentle: true },
    { play: 2, extra: 1, twice: true, gentle: true },
    { play: 3, twice: true },
  ],
]
