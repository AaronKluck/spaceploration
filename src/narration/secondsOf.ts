import type { Line } from './narrator'

/** Only for tests: lines whose recordings have to fit what happens on the screen. */
const recordings = import.meta.glob<string>(['./voice/*duck-sagittariusA-*.mp3', './voice/*home-*.mp3', './voice/puzzle-tour-*.mp3'], { eager: true, query: '?inline', import: 'default' })

/** How long the recording of a line is. As text it has 4 letters for 3 bytes, and one second is 8,000 bytes. */
export const secondsOf = ({ id }: Line): number => (recordings[`./voice/${id}.mp3`].length * 0.75) / 8000
