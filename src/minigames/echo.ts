import { ECHO_CHEERS, ECHO_LINES, ECHO_OOPS } from '../content/echoLines'
import type { Stop } from '../content/stops'
import type { Prize } from '../content/place'
import { later, type Screen } from '../core/engine'
import { play } from '../core/sound'
import '../galaxy/galaxy.css'
import { quiet, say, speakingTime, type Line } from '../narration/narrator'
import './lava.css'
import './echo.css'
import { after, isWon, movesFrom, opensIn, standing, startOf, type Trail } from './echoBoard'
import { deal, DealAhead, type Station } from './echoDeal'
import { EchoPanel } from './echoPanel'
import { EchoStage } from './echoStage'
import { EchoMind } from './echoThinking'
import { givePrize } from './prize'
import { keepRun, runAt } from './puzzleStars'

const TRIES = 3
/** Milliseconds of every picture for making the next station. */
const WORK = 3
/** Help he gets: numbers show when his echo opens a gate, and a yellow ring shows a good step. Every station he loses adds one. */
const HELP = { numbers: 2, good: 3 }

export interface EchoRules extends Prize {
  kind: 'echo'
  /** One station after another, for every star. */
  levels: Station[][]
}

/** He walks to the crystal, and his echo does the same a few steps later. Together they get through the gates. More `stars` are harder. */
export function echoScreen(stop: Pick<Stop, 'id'>, rules: EchoRules, stars: number): Screen {
  const stations = rules.levels[stars - 1]
  const stage = new EchoStage()
  const panel = new EchoPanel(stop, () => step(trail[0]), retry)

  let done = Math.min(runAt(stop.id, stars), stations.length - 1)
  let losses = 0
  let tries = TRIES
  let board = deal(stations[done])
  let ahead = nextOne()
  let mind = new EchoMind(board)
  let trail: Trail = startOf(board)
  let left = board.steps
  let mode: 'ready' | 'busy' = 'ready'
  /** Tapped while he was still walking. */
  let next: number | undefined
  const heard = new Set<Line>()
  const help = (): number => 3 - stars + losses
  stage.lay(board, trail)
  begin()

  function nextOne(): DealAhead | undefined {
    return stations[done + 1] && new DealAhead(stations[done + 1])
  }

  function begin(): void {
    trail = startOf(board)
    left = board.steps
    next = undefined
    stage.reset(trail)
    panel.showStations(done, stations.length)
    ready()
  }

  function newStation(made = deal(stations[done])): void {
    board = made
    mind = new EchoMind(board)
    tries = TRIES
    stage.lay(board, startOf(board))
    begin()
  }

  /** He can take a step now. */
  function ready(): void {
    mode = 'ready'
    panel.showBeams(tries, TRIES)
    panel.showLamp(left, board.steps)
    panel.canRetry(left < board.steps)
    const good = help() >= HELP.good && mind.toGo(trail) <= left ? mind.way(trail)[0] : undefined
    panel.canWait(true, good === trail[0])
    const counts = new Map<number, number>()
    if (help() >= HELP.numbers) {
      board.tiles.forEach(({ kind }, i) => {
        const steps = kind === 'door' && i !== trail[0] ? opensIn(board, trail, i) : undefined
        if (steps) counts.set(i, steps)
      })
    }
    stage.show({ moves: movesFrom(board, trail).filter((to) => to !== trail[0]), good, counts })
    talk()
    const tapped = next
    next = undefined
    if (tapped !== undefined) tap(tapped)
  }

  /** The first time something new happens, the ship says what it is. */
  function talk(): void {
    const there = standing(board, trail)
    if (trail[0] !== trail[1] && !heard.has(ECHO_LINES.two)) return tell(ECHO_LINES.two)
    const { kind } = board.tiles[trail[0]]
    if (kind === 'plate') return tell(ECHO_LINES.plate)
    const gate = board.next[trail[0]].find((i) => board.tiles[i].kind === 'door')
    if (gate === undefined) return
    const steps = opensIn(board, trail, gate)
    if (steps === 0 && there.slice(1).some((i) => board.tiles[i].kind === 'plate')) tell(ECHO_LINES.opened)
    else if (steps) tell(ECHO_LINES.wait)
  }

  // ---------- Walking ----------

  function tap(tile: number | undefined): void {
    // Tapping himself does nothing. There is a button for waiting, and every step counts.
    if (tile === undefined || tile === trail[0]) return
    if (mode !== 'ready') return void (next = tile)
    if (movesFrom(board, trail).includes(tile)) return step(tile)
    if (!board.next[trail[0]].includes(tile)) return
    stage.shake(tile)
    play('beep')
    tell(ECHO_LINES.closed)
  }

  function step(to: number): void {
    if (mode !== 'ready') return
    mode = 'busy'
    trail = after(trail, to)
    left--
    panel.canWait(false)
    panel.showLamp(left, board.steps)
    stage.step(trail, () => (isWon(board, trail) ? win() : left ? ready() : lose()))
  }

  // ---------- Winning and losing ----------

  function win(): void {
    done++
    losses = 0
    keepRun(stop.id, stars, done)
    panel.showStations(done, stations.length)
    panel.canRetry(false)
    stage.dance()
    play('fanfare')
    if (done === stations.length) return later(2400, celebrate)
    const cheer = ECHO_CHEERS[(done + stars) % ECHO_CHEERS.length]
    later(300, () => shipSays(cheer))
    later(Math.max(2400, speakingTime(cheer.text)), () => {
      const made = ahead!.finish()
      ahead = nextOne()
      newStation(made)
      quiet()
      if (board.tiles.some(({ color }) => color === 1)) tell(ECHO_LINES.shapes)
    })
  }

  function celebrate(): void {
    panel.hideTools()
    givePrize(panel.ui, stop, rules, 'You and your echo did it!', stars)
  }

  /** His lamp is empty. */
  function lose(): void {
    mode = 'busy'
    useTry()
    play('whoops')
    const line = !tries ? ECHO_LINES.watch : heard.has(ECHO_LINES.dark) ? ECHO_OOPS[(tries + done) % ECHO_OOPS.length] : ECHO_LINES.dark
    heard.add(line)
    later(500, () => shipSays(line))
    later(1200, () => stage.beamUp())
    later(Math.max(2900, tries ? 0 : speakingTime(line.text) * 0.6), () => (tries ? begin() : showWay()))
  }

  function useTry(): void {
    tries--
    panel.showBeams(tries, TRIES)
    panel.canRetry(false)
    panel.canWait(false)
  }

  /** A way that works, and then a new station. In a long run he also goes back one. */
  function showWay(): void {
    begin()
    mode = 'busy'
    panel.canWait(false)
    panel.canRetry(false)
    stage.show({ moves: [], counts: new Map() })
    const walk = ([to, ...rest]: number[]): void => {
      if (to === undefined) {
        stage.dance()
        return later(2300, afterLoss)
      }
      trail = after(trail, to)
      stage.step(trail, () => later(140, () => walk(rest)))
    }
    later(500, () => walk(mind.way(trail)))
  }

  function afterLoss(): void {
    losses++
    if (stars > 1 && done) {
      done--
      keepRun(stop.id, stars, done)
      ahead = nextOne()
    }
    newStation()
    if (help() >= HELP.good) tell(ECHO_LINES.hint)
  }

  /** Starting over costs a try, or he could just try everything. */
  function retry(): void {
    if (mode !== 'ready' || left === board.steps) return
    mode = 'busy'
    useTry()
    quiet()
    shipSays(tries ? ECHO_LINES.again : ECHO_LINES.watch)
    stage.beamUp()
    later(1500, () => (tries ? begin() : showWay()))
  }

  // ---------- What to say ----------

  function tell(line: Line): void {
    if (heard.has(line)) return
    heard.add(line)
    shipSays(line)
  }

  function shipSays(line: Line): void {
    say(line)
    stage.ship.talk(speakingTime(line.text) / 1000 - 1)
  }

  // Only the first star explains it.
  if (stars > 1) for (const line of [ECHO_LINES.two, ECHO_LINES.plate, ECHO_LINES.opened, ECHO_LINES.wait, ECHO_LINES.shapes]) heard.add(line)
  later(500, () => tell(ECHO_LINES.intro))
  if (import.meta.env.DEV) Object.assign(globalThis, { echo: { tap, way: () => mind.way(trail), now: () => ({ mode, left, done, tries, trail, board }) } })

  return {
    scene: stage.scene,
    camera: stage.view.camera,
    ui: panel.ui,
    tap: (ray) => tap(stage.pick(ray)),
    update(dt) {
      ahead?.work(WORK)
      stage.update(dt)
    },
    dispose: quiet,
  }
}
