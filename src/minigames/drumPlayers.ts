/** Pretend players for the planet drums. They only see what he sees. */
import { drumsIn, EVERY, fits, isWon, placed, type State } from './drumBoard'
import type { Song } from './drumDeal'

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

/** Turns one planet after the other until it fits, and never thinks about the next one. */
export const fitter: Player = (song, random) => {
  let state: State = {}
  while (drumsIn(state).length < count(song)) {
    const free = song.tray.filter((drum) => state[drum] === undefined)
    const good = free.flatMap((drum) => Array.from({ length: EVERY[drum] }, (_, first) => ({ drum, first }))).filter(({ drum, first }) => fits(song.dark, state, drum, first))
    if (!good.length) return guesser(song, random)
    const { drum, first } = pick(good, random)
    state = placed(state, drum, first)
  }
  return state
}

/** Plays one song until it is right, or until the tries are gone. */
export function wins(song: Song, player: Player, tries: number, random: Random): boolean {
  return Array.from({ length: tries }).some(() => isWon(song.dark, player(song, random)))
}
