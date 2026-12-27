import type { DrumSong } from '../content/stops'
import { darkness, DRUMS, drumsIn, EVERY, fits, isWon, placed, type Drum, type State } from './drumBoard'

type Random = () => number

export interface Song {
  /** How dark the star gets on every beat. */
  dark: number[]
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

function tryDeal({ play, extra = 0, twice, gentle }: DrumSong, random: Random): Song | undefined {
  const mixed = DRUMS.map((drum) => [random(), drum] as const).sort(([a], [b]) => a - b).map(([, drum]) => drum)
  // Never at the top, where it would need no turning.
  if (play === 1) return songOf({ g: 1 + Math.floor(random() * 3) }, ['g'])
  const answer: State = {}
  for (const drum of mixed.slice(0, play)) answer[drum] = Math.floor(random() * EVERY[drum])
  const song = songOf(answer, DRUMS.filter((drum) => mixed.indexOf(drum) < play + extra))
  if (Math.max(...song.dark) !== (twice ? 2 : 1)) return undefined
  if (ways(song).length > 1) return undefined
  if (gentle && !isGentle(song)) return undefined
  return song
}

const songOf = (answer: State, tray: Drum[]): Song => ({ dark: darkness(answer), tray, answer })

/** Every way to put planets on the wheel. */
export function allStates(tray: Drum[]): State[] {
  return tray.reduce<State[]>((states, drum) => states.flatMap((state) => [state, ...Array.from({ length: EVERY[drum] }, (_, first) => ({ ...state, [drum]: first }))]), [{}])
}

export const ways = ({ dark, tray }: Song): State[] => allStates(tray).filter((state) => isWon(dark, state))

/** Every planet that fits on all its beats is right already, whichever one he starts with. */
function isGentle({ dark, tray, answer }: Song): boolean {
  return tray.every((drum) => Array.from({ length: EVERY[drum] }, (_, first) => first).every((first) => !fits(dark, {}, drum, first) || answer[drum] === first))
}

/** The wheel as he first sees it. After a loss, the ship has put some planets on already. */
export function openingOf({ answer }: Song, helped: number): State {
  return drumsIn(answer).slice(0, helped).reduce<State>((state, drum) => placed(state, drum, answer[drum]), {})
}
