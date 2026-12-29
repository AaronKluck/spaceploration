import { boardOf, platesOf, type Board, type Kind, type Tile } from './echoBoard'
import { chance, guesser, hurrier, thinker, tricky, watcher } from './echoPlayers'
import { lateFor } from './echoShelf'
import { EchoMind } from './echoThinking'

type Random = () => number

/** Steps at random may not win more often than this. */
const GUESSING = 0.1

export interface Station {
  /** The most tiles across and down. */
  size: { wide: number; tall: number }
  tiles: number
  /** How many colors of doors. */
  doors: number
  /** How many steps his echo is behind him. A second echo is twice as late. */
  late: number
  echoes?: number
  /** How many plates of the first color have to be held at the same time. */
  plates?: number
  /** How many times the fewest steps he gets. */
  spare: number
  /** The straight way to the goal goes over the plate, and the door opens just as he gets there. */
  straight?: true
  /** The doors may open just as he gets there, even if he has not noticed his echo yet. */
  byItself?: true
  /** Somebody who only thinks about the next door always wins. */
  gentle?: true
  /** How often somebody like that may win on the others, from 0 to 1. */
  luck?: number
  /** Somebody who knows all the rules, but only thinks this many steps ahead, loses most of the time. */
  think?: number
  /** Somebody who follows the ship's trick nearly always wins. */
  trick?: true
}

/** Tries to make one station at random. Most of them are no good, and then it returns nothing. */
export function tryDeal(rules: Station, random: Random): Board | undefined {
  const { doors, late, echoes = 1, plates = 1 } = rules
  const cells = lump(rules, random)
  if (!cells) return undefined
  // The goal is the end of the way, and he walks straight through a gate, never around a corner. Picking from the right
  // tiles is much faster than trying all of them.
  const plain = boardOf(cells.map(([x, y]): Tile => ({ x, y, kind: 'floor' })), 0, [], 0)
  const any = shuffled(cells.map((_, i) => i), random)
  const goal = any.find((i) => plain.next[i].length === 1)
  if (goal === undefined) return undefined
  const gates = any.filter((i) => i !== goal && isStraight(plain, i) && !isJoined(plain, i)).slice(0, doors)
  if (gates.length < doors || gates.some((i) => plain.next[i].some((n) => gates.includes(n)))) return undefined
  const [start, ...rest] = any.filter((i) => i !== goal && !gates.includes(i))
  // On the first station, the echo steps on the plate just when he gets to the gate.
  if (rules.straight) {
    const plate = rest.findIndex((i) => walk({ ...plain, start: i, goal: gates[0] }, () => true) === late + 1)
    if (plate < 0) return undefined
    rest.push(...rest.splice(plate, 1))
  }
  const special = new Map<number, { kind: Kind; color?: number }>([[goal, { kind: 'goal' }]])
  gates.forEach((gate, color) => {
    special.set(gate, { kind: 'door', color })
    for (let i = 0; i < (color ? 1 : plates); i++) special.set(rest.pop()!, { kind: 'plate', color })
  })
  const tiles = cells.map(([x, y], i): Tile => ({ x, y, kind: 'floor', ...special.get(i) }))
  const all = lateFor(rules)
  const board = boardOf(tiles, start, all, 0)
  if (gates.some((gate) => isOpenedAlone(board, gate))) return undefined
  // Every door has to matter, and he can't do it without his echoes.
  if (tiles.some(({ kind }, i) => kind === 'door' && walk(board, (n) => n !== i) < Infinity)) return undefined
  if (rules.straight && !isForced(board)) return undefined
  if (new EchoMind({ ...board, late: [] }).shortest < Infinity) return undefined
  if (echoes > 1 && all.some((one) => new EchoMind({ ...board, late: [one] }).shortest < Infinity)) return undefined
  const { shortest } = new EchoMind(board)
  if (shortest === Infinity) return undefined
  const straight = walk(board, () => true)
  if (rules.straight ? shortest !== straight : shortest === straight) return undefined
  board.steps = Math.ceil(shortest * rules.spare)
  if (chance(board, guesser) > GUESSING) return undefined
  if (!rules.byItself && chance(board, hurrier) > GUESSING) return undefined
  const odds = chance(board, watcher)
  if (rules.gentle ? odds < 0.999 : odds > (rules.luck ?? 1)) return undefined
  if (rules.trick && chance(board, tricky) < 0.9) return undefined
  if (rules.think && chance(board, thinker(rules.think)) > 0.34) return undefined
  return board
}

const isStraight = ({ tiles, next }: Board, i: number): boolean => {
  const [a, b, c] = next[i].map((n) => tiles[n])
  return !!b && !c && (a.x === b.x || a.y === b.y)
}

/** Its only plate is right beside it, so he can step from there into the door, without any echo. */
export function isOpenedAlone(board: Board, door: number): boolean {
  const plates = platesOf(board, door)
  return plates.length === 1 && board.next[door].includes(plates[0])
}

/** All the other tiles still touch without this one. */
function isJoined({ next }: Board, gone: number): boolean {
  const seen = new Set([gone, next[gone][0]])
  for (const i of seen) if (i !== gone) for (const n of next[i]) seen.add(n)
  return seen.size === next.length
}

/** How far it is to the goal if every door were open. */
function walk({ next, start, goal }: Board, isFree: (tile: number) => boolean): number {
  const seen = new Set([start])
  let edge = [start]
  for (let steps = 0; edge.length; steps++) {
    if (edge.includes(goal)) return steps
    edge = edge.flatMap((i) => next[i]).filter((i) => !seen.has(i) && isFree(i) && !!seen.add(i))
  }
  return Infinity
}

/** There is no way around the plates. */
const isForced = (board: Board): boolean => board.tiles.every(({ kind }, i) => kind !== 'plate' || walk(board, (n) => n !== i) === Infinity)

/** Squares that all touch, and fill the whole width and height. */
function lump({ size: { wide, tall }, tiles }: Station, random: Random): [number, number][] | undefined {
  const all = Array.from({ length: wide * tall }, (_, i): [number, number] => [i % wide, Math.floor(i / wide)])
  const cells = [all[Math.floor(random() * all.length)]]
  while (cells.length < tiles) {
    const edge = all.filter(([x, y]) => !cells.some(([a, b]) => a === x && b === y) && cells.some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) === 1))
    cells.push(edge[Math.floor(random() * edge.length)])
  }
  const isFull = [wide, tall].every((most, i) => new Set(cells.map((at) => at[i])).size === most)
  return isFull ? cells : undefined
}

function shuffled<T>(list: T[], random: Random): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
