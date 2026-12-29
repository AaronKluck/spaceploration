import type { DrumSong } from '../content/stops'
import { darkness, DRUMS, drumsIn, EVERY, fits, placed, type Drum, type State } from './drumBoard'
import { fewest, luckOf, openings } from './drumThinking'

type Random = () => number

export interface Song {
  /** How many planets pass on every beat. */
  dark: number[]
  /** The circles he sees on every beat. A flare hides some, and a spot on the star adds one. */
  seen: (number | undefined)[]
  /** The beat with the spot. */
  spot?: number
  /** The planets he can choose from. */
  tray: Drum[]
  /** The only way to win. */
  answer: State
}

/** A new song that needs thought. */
export function deal(rules: DrumSong, random: Random = Math.random): Song {
  for (;;) {
    const made = tryDeal(rules, random)
    if (made) return made
  }
}

function tryDeal({ play, extra = 0, twice, gentle, hidden = 0, spot, fair = 0, luck = 1 }: DrumSong, random: Random): Song | undefined {
  // Never at the top, where it would need no turning.
  if (play === 1) return songOf({ g: 1 + Math.floor(random() * 3) }, ['g'])
  const mixed = shuffled([...DRUMS], random)
  const answer: State = {}
  for (const drum of mixed.slice(0, play)) answer[drum] = Math.floor(random() * EVERY[drum])
  const song = songOf(answer, DRUMS.filter((drum) => mixed.indexOf(drum) < play + extra))
  if (twice !== undefined && Math.max(...song.dark) !== (twice ? 2 : 1)) return undefined
  const beats = shuffled([...song.dark.keys()], random)
  if (spot) addSpot(song, beats)
  for (const beat of beats.filter((one) => one !== song.spot).slice(0, hidden)) song.seen[beat] = undefined
  if (ways(song).length > 1) return undefined
  if (gentle && !isGentle(song)) return undefined
  return luckOf(song, fewest) > luck || luckOf(song, openings) < fair ? undefined : song
}

const songOf = (answer: State, tray: Drum[]): Song => ({ dark: darkness(answer), seen: darkness(answer), tray, answer })

function shuffled<T>(list: T[], random: Random): T[] {
  return list.map((one) => [random(), one] as const).sort(([a], [b]) => a - b).map(([, one]) => one)
}

/** Next to one planet at most, so that there is room for its circle. */
function addSpot(song: Song, beats: number[]): void {
  song.spot = beats.find((beat) => song.dark[beat] < 2)!
  song.seen[song.spot] = song.dark[song.spot] + 1
}

/** Every way to put planets on the wheel. */
export function allStates(tray: Drum[]): State[] {
  return tray.reduce<State[]>((states, drum) => states.flatMap((state) => [state, ...Array.from({ length: EVERY[drum] }, (_, first) => ({ ...state, [drum]: first }))]), [{}])
}

/** Every way that goes with what he sees, and with how many planets are playing. */
export const ways = (song: Song): State[] => allStates(song.tray).filter((state) => drumsIn(state).length === drumsIn(song.answer).length && explains(song, state))

/** With a spot on the star, exactly one circle has to be left over. */
function explains({ seen, spot }: Song, state: State): boolean {
  const dark = darkness(state)
  const left = seen.map((circles, beat) => (circles === undefined ? 0 : circles - dark[beat]))
  return left.every((n) => n === 0 || (n === 1 && spot !== undefined)) && left.reduce((sum, n) => sum + n, 0) === (spot === undefined ? 0 : 1)
}

/** Every planet that fits on all its beats is right already, whichever one he starts with. */
function isGentle({ dark, tray, answer }: Song): boolean {
  return tray.every((drum) => Array.from({ length: EVERY[drum] }, (_, first) => first).every((first) => !fits(dark, {}, drum, first) || answer[drum] === first))
}

/** The wheel as he first sees it. After a loss, the ship has put some planets on already. */
export function openingOf({ answer }: Song, helped: number): State {
  return drumsIn(answer).slice(0, helped).reduce<State>((state, drum) => placed(state, drum, answer[drum]), {})
}
