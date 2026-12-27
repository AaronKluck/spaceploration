import type { DrumSong } from './stops'

/** One star: he sees at once what fits. First only a triangle, to see how dots and circles line up. Then two planets that meet somewhere, and then one more that is not playing. */
export const SONGS: DrumSong[][] = [
  [
    { play: 1 },
    { play: 2, twice: true, gentle: true },
    { play: 2, extra: 1, twice: true, gentle: true },
  ],
]
