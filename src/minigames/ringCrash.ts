import { PerspectiveCamera } from 'three'
import { RING_LINES } from '../content/lines'
import type { RingRules, Sight } from '../content/place'
import { puzzleLines } from '../content/script'
import { later, type Screen } from '../core/engine'
import { play } from '../core/sound'
import { isSaying, quiet, say, speakingTime, type Line } from '../narration/narrator'
import { save } from '../save/save'
import { light } from '../world/paint'
import { sceneIn } from '../world/sky'
import { givePrize } from './prize'
import { keepRun, runAt } from './puzzleStars'
import { afterThrow, chunksOn, hit, isClear, turned, type Board, type Spot } from './ringBoard'
import { deal, type Deal } from './ringDeal'
import { RingPanel } from './ringPanel'
import { fitBoard } from './ringPlaces'
import { CHANCES } from './ringPlayers'
import { RingStage } from './ringStage'

/** After this many lost boards in a row, a ring shows where to start. For one, two and three stars. */
const HINT_AFTER = [1, 2, 2]

/** Break all the ice in the rings with a few snowballs, by starting chain reactions. More `stars` are harder. */
export function ringScreen(place: Sight, rules: RingRules, stars: number): Screen {
  const boards = rules.levels[stars - 1]
  const { scene } = sceneIn('space', 200)
  const camera = new PerspectiveCamera(32, 1, 0.1, 500)
  light(scene, 8)
  const stage = new RingStage(scene, place.id)
  const panel = new RingPanel(place, { throwIt, peek })

  let done = runAt(place.id, stars)
  /** Boards lost since the last one he won. */
  let lost = 0
  let round: Deal
  let board: Board
  let left = 0
  let chance = 0
  let picked: Spot | undefined
  /** He switched on "Next turn?". */
  let ahead = false
  let state: 'aiming' | 'turning' | 'ahead' | 'busy' | 'over' = 'busy'
  const told = new Set<Line>()
  newBoard()

  function newBoard(): void {
    round = deal(boards[done])
    chance = 0
    panel.showBoards(done, boards.length)
    panel.canPeek = !!round.rules.turning && round.rules.throws > 1
    lay()
  }

  /** The board as it was dealt, with all the snowballs. */
  function lay(): void {
    board = round.board
    left = round.rules.throws
    stage.show(board)
    letHimAim()
    if (showsStart()) stage.showHint(round.answer[0])
  }

  function letHimAim(): void {
    state = 'aiming'
    pick(undefined)
    panel.showSnowballs(left, round.rules.throws)
  }

  // ---------- Picking a chunk ----------

  function pick(spot: Spot | undefined): void {
    picked = spot
    showWays(board, spot)
    panel.state = spot === undefined ? 'picking' : 'ready'
  }

  function showWays(now: Board, spot: Spot | undefined): void {
    stage.aim(spot, now)
  }

  function tap(spot: Spot): void {
    const now = state === 'ahead' ? turned(board) : board
    const thing = now.get(spot)
    if ((state !== 'aiming' && state !== 'ahead') || !thing) return
    if (thing === 'moon') {
      play('thunk')
      stage.wiggle(spot)
      return remind(RING_LINES.moon)
    }
    play('tap')
    if (state === 'ahead') return showWays(now, spot)
    pick(spot)
    if (thing === 'solid') remind(RING_LINES.solid)
    else explainLines()
  }

  function explainLines(): void {
    if (stars > 1) return once(RING_LINES.leftover)
    if (round.rules.crossing && !told.has(RING_LINES.ways)) return once(RING_LINES.ways)
    // That one is worth hearing to the end.
    if (!isSaying(RING_LINES.ways)) once(RING_LINES.whole)
  }

  /** Turns the rings ahead of time, so that he can try chunks there, or turns them back. What he picked before stays picked. */
  function peek(): void {
    if (state !== 'aiming' && state !== 'ahead' && state !== 'turning') return
    ahead = !ahead
    state = 'turning'
    panel.state = ahead ? 'ahead' : 'picking'
    stage.look(ahead, () => {
      state = ahead ? 'ahead' : 'aiming'
      if (!ahead) pick(picked)
    })
  }

  /** Once in this visit. */
  function once(line: Line): void {
    if (told.has(line)) return
    told.add(line)
    say(line)
  }

  function remind(line: Line): void {
    if (!isSaying(line)) say(line)
  }

  // ---------- A throw ----------

  function throwIt(): void {
    if (state !== 'aiming' || picked === undefined) return
    state = 'busy'
    panel.state = 'busy'
    quiet()
    panel.showSnowballs(--left, round.rules.throws)
    run(picked, next)
  }

  /** The chain reaction, and then the turn of the rings. */
  function run(spot: Spot, then: () => void): void {
    const { waves } = hit(board, spot)
    const { turning = false } = round.rules
    const after = afterThrow(board, spot, turning)
    stage.crash(spot, waves, () => {
      board = after
      if (turning && !isClear(board) && left) stage.turn(then)
      else then()
    })
  }

  function next(): void {
    if (isClear(board)) return win()
    if (!left) return miss()
    letHimAim()
    once(round.rules.turning ? RING_LINES.turned : RING_LINES.another)
  }

  function win(): void {
    state = 'over'
    done++
    lost = 0
    panel.showBoards(done, boards.length)
    stage.cheer()
    play('fanfare')
    if (done === boards.length) return finish()
    keepRun(place.id, stars, done)
    const line = tellAbout(done) ?? RING_LINES.next
    say(line)
    later(2200, newBoard)
  }

  function finish(): void {
    panel.hideTools()
    say(RING_LINES.clear)
    stage.dive(() => givePrize(panel.ui, place, rules, 'You cleared the rings again!', stars))
  }

  /** Not all of it broke. He gets one more chance on the same board. */
  function miss(): void {
    state = 'over'
    stage.tease(board)
    if (++chance === CHANCES) return lose()
    play('thunk')
    say(chunksOn(board).length === 1 ? RING_LINES.one : RING_LINES.missed)
    later(2400, lay)
  }

  /** He sees how it could have gone, and then he gets a new board and more help. */
  function lose(): void {
    lost++
    play('whoops')
    say(RING_LINES.lost)
    later(3200, () => {
      board = round.board
      stage.show(board)
      later(700, () => showWay(round.answer))
    })
  }

  function showWay([spot, ...rest]: Spot[]): void {
    if (spot === undefined) return later(700, () => panel.offerRetry(startOver))
    left = rest.length
    stage.showHint(spot)
    later(900, () => run(spot, () => showWay(rest)))
  }

  function startOver(): void {
    newBoard()
    say(showsStart() ? RING_LINES.ring : RING_LINES.leftover)
  }

  function showsStart(): boolean {
    return lost >= HINT_AFTER[stars - 1]
  }

  // ---------- Telling him what is new ----------

  /** What is new on this board, if anything. */
  function tellAbout(i: number): Line | undefined {
    const [now, before] = [boards[i], boards[i - 1]]
    if (now.turning && !before?.turning) return RING_LINES.turning
    if (now.moons && !before?.moons) return RING_LINES.moon
    if (now.throws > 1 && before?.throws === 1) return RING_LINES.two
    return undefined
  }

  function introduce(): void {
    if (stars > 1) return say(tellAbout(0) ?? RING_LINES.leftover)
    say(puzzleLines(place)!.intro)
    if (save.earned.includes(rules.reward)) return
    later(speakingTime(rules.intro), () => picked === undefined && state === 'aiming' && say(RING_LINES.pick))
  }
  later(500, introduce)

  return {
    scene,
    camera,
    ui: panel.ui,
    tap(ray) {
      const spot = stage.tapped(ray)?.spot
      if (spot !== undefined) tap(spot)
    },
    update: (dt) => stage.update(dt),
    resize: () => fitBoard(camera),
    dispose: quiet,
  }
}
