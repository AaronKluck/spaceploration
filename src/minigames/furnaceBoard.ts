/**
 * The star furnace. Lanes run from the middle of a star to its edge, and only the outermost piece of a lane can move. Two
 * pieces of the same kind get squeezed into one that is heavier.
 */

/** From light to heavy. Nothing comes after iron. */
export const KINDS = ['hydrogen', 'helium', 'carbon', 'oxygen', 'silicon', 'iron'] as const
/** The kind of a piece, counted from 1. */
export type Piece = number
export const IRON: Piece = KINDS.length

export interface Board {
  /** What is in each lane at the start, from the middle outward. */
  lanes: Piece[][]
  /** How many pieces fit into one lane. */
  deep: number
  /** What he has to make: everything that is not a lump of iron, in one piece. */
  goal: Piece
  heat: number
  /** How many pieces the star can burp out. */
  burps: number
}

export interface State {
  lanes: Piece[][]
  /** How many moves without a squeeze are left. */
  heat: number
  burps: number
}

/** The outermost piece of one lane goes to another lane, or out of the star. */
export interface Move {
  from: number
  to: number | 'out'
}

export interface Result {
  state: State
  /** What the piece turned into on its way, one squeeze after the other. */
  made: Piece[]
}

export const startOf = ({ lanes, heat, burps }: Board): State => ({ lanes, heat, burps })

/** Everything is in one piece, apart from the lumps of iron. If he makes iron himself, nothing else is left. */
export function isWon({ goal }: Board, { lanes }: State): boolean {
  const light = lanes.flat().filter((piece) => piece !== IRON)
  return goal === IRON ? !light.length : light.length === 1 && light[0] === goal
}

/** What happens if he does this, or nothing if he can't. A squeeze gives the heat for the move back, but iron gives nothing. */
export function after(board: Board, state: State, { from, to }: Move): Result | undefined {
  const piece = state.lanes[from]?.at(-1)
  if (!piece || from === to) return undefined
  const lanes = state.lanes.map((lane, i) => (i === from ? lane.slice(0, -1) : lane))
  if (to === 'out') return state.burps ? { state: { ...state, lanes, burps: state.burps - 1 }, made: [] } : undefined
  const lane = [...lanes[to]]
  const made: Piece[] = []
  let now = piece
  while (now < IRON && lane.at(-1) === now) {
    lane.pop()
    made.push(++now)
  }
  if (lane.length >= board.deep) return undefined
  lane.push(now)
  lanes[to] = lane
  const heat = state.heat - (made.length && now < IRON ? 0 : 1)
  return heat < 0 ? undefined : { state: { ...state, lanes, heat }, made }
}

export function movesFrom(board: Board, state: State): Move[] {
  return state.lanes.flatMap((_, from) => [...state.lanes.keys(), 'out' as const].map((to) => ({ from, to })).filter((move) => after(board, state, move)))
}
