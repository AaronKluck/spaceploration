/** Pretend players for the planet drums. They only see what he sees. */
import { drumsIn, EVERY, isWon, placed, type State } from './drumBoard'
import { ways, type Song } from './drumDeal'
import { fewest, openings } from './drumThinking'

type Random = () => number
export type Player = (song: Song, random: Random) => State

const pick = <T>(list: T[], random: Random): T => list[Math.floor(random() * list.length)]
const count = ({ answer }: Song): number => drumsIn(answer).length

/** Puts any planets anywhere, as many as are playing. */
export const guesser: Player = (song, random) => {
  let state: State = {}
  while (drumsIn(state).length < count(song)) {
    const drum = pick(song.tray, random)
    state = placed(state, drum, Math.floor(random() * EVERY[drum]))
  }
  return state
}

/** Goes on with one of these until the wheel is full. If nothing fits any more, it only guesses. */
const steps = (choices: typeof openings): Player => (song, random) => {
  let state: State = {}
  while (drumsIn(state).length < count(song)) {
    const next = choices(song, state).flatMap(({ drum, firsts }) => firsts.map((first) => ({ drum, first })))
    if (!next.length) return guesser(song, random)
    const { drum, first } = pick(next, random)
    state = placed(state, drum, first)
  }
  return state
}

/** Turns one planet after the other until it fits, and never thinks about the next one. */
export const fitter = steps(openings)

/** Starts with the planet that has the fewest places left. */
export const careful = steps(fewest)

/** The trick that the ship tells him: starts with the planet that has the most dots, and leaves out the ones that fit nowhere. */
export const mostDots = steps((song, state) => openings(song, state).slice(0, 1))

/** Knows every way that goes with what it sees, and there is only one. */
export const thinker: Player = (song) => ways(song)[0]

/** Plays one song until it is right, or until the tries are gone. */
export function wins(song: Song, player: Player, tries: number, random: Random): boolean {
  return Array.from({ length: tries }).some(() => isWon(song.dark, player(song, random)))
}
