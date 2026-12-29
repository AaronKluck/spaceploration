import { boardOf, type Board, type Tile } from './echoBoard'
import { ECHO_LEVELS } from './echoLevels'
import { ECHO_STATIONS } from './echoStations'

/**
 * Good stations take long to find, so `npm run echo-stations` looks for them ahead of time, and his tablet only picks one.
 * One station looks like `17 S.ab.|. .a.|  A  |GB.. `: its steps, and then its rows. S is where he starts, G is the goal, a
 * and b are plates, and A and B are their gates.
 */
export function pack({ tiles, start, steps }: Board): string {
  const [wide, tall] = (['x', 'y'] as const).map((way) => Math.max(...tiles.map((tile) => tile[way])) + 1)
  const rows = Array.from({ length: tall }, () => Array<string>(wide).fill(' '))
  tiles.forEach(({ x, y, kind, color = 0 }, i) => {
    rows[y][x] = i === start ? 'S' : { floor: '.', goal: 'G', plate: 'ab'[color], door: 'AB'[color] }[kind]
  })
  return `${steps} ${rows.map((row) => row.join('')).join('|')}`
}

const KINDS: Record<string, Pick<Tile, 'kind' | 'color'>> = {
  G: { kind: 'goal' }, a: { kind: 'plate', color: 0 }, b: { kind: 'plate', color: 1 }, A: { kind: 'door', color: 0 }, B: { kind: 'door', color: 1 },
}

/** `turn` mirrors it: 1 is left and right, 2 is up and down, 3 is both. */
export function unpack(text: string, late: number[], turn = 0): Board {
  const at = text.indexOf(' ')
  const rows = text.slice(at + 1).split('|').map((row) => [...row])
  if (turn & 1) for (const row of rows) row.reverse()
  if (turn & 2) rows.reverse()
  const marks = rows.flatMap((row, y) => row.flatMap((mark, x) => (mark === ' ' ? [] : [{ mark, x, y }])))
  const tiles = marks.map(({ mark, x, y }): Tile => ({ x, y, ...(KINDS[mark] ?? { kind: 'floor' }) }))
  return boardOf(tiles, marks.findIndex(({ mark }) => mark === 'S'), late, Number(text.slice(0, at)))
}

/** Every echo is one time around the hole later than the one before. */
export const lateFor = ({ late, echoes = 1 }: { late: number; echoes?: number }): number[] => Array.from({ length: echoes }, (_, i) => late * (i + 1))

const last = new Map<string, number>()

/** One of the stations for this place in the run, but not the one he just had there. */
export function pickStation(stars: number, place: number): Board {
  const all = ECHO_STATIONS[stars - 1][place]
  const key = `${stars} ${place}`
  const old = last.get(key)
  let i = Math.floor(Math.random() * (old === undefined ? all.length : all.length - 1))
  if (old !== undefined && i >= old) i++
  last.set(key, i)
  return unpack(all[i], lateFor(ECHO_LEVELS[stars - 1][place]), Math.floor(Math.random() * 4))
}
