import { imaginedLines } from '../content/galaxyLines'
import { LAVA_CHEERS, LAVA_LINES, LAVA_OOPS } from '../content/lavaLines'
import type { Field, LavaRules, Stop } from '../content/stops'
import { later, type Screen } from '../core/engine'
import { play } from '../core/sound'
import '../galaxy/galaxy.css'
import { quiet, say, speakingTime, type Line } from '../narration/narrator'
import './lava.css'
import { after, cutOff, hopsFrom, isWon, startOf, waiting, type Hop, type State } from './lavaBoard'
import { deal, DealAhead } from './lavaDeal'
import { LavaPanel } from './lavaPanel'
import { LavaStage } from './lavaStage'
import { isTrap, LavaMind } from './lavaThinking'
import { givePrize } from './prize'
import { keepRun, runAt } from './puzzleStars'

const TRIES = 3
/** Milliseconds of every picture for making the next field. */
const WORK = 3

/**
 * What the game tells him. With one star he sees before a hop that somebody would get left behind, with two only after it,
 * and with three he has to find out. Every loss adds one more, but only for that field, also when he comes back to it later.
 */
const HELP = { after: 1, before: 2, good: 3 }

/** Pick up all the little ones and hop home. Every stone sinks behind him. More `stars` are harder. */
export function lavaScreen(stop: Stop, rules: LavaRules, stars: number): Screen {
  const fields = rules.levels[stars - 1]
  const stage = new LavaStage()
  const panel = new LavaPanel(stop, retry)

  let done = Math.min(runAt(stop.id, stars), fields.length - 1)
  /** How often he lost each field. */
  const losses = fields.map(() => 0)
  let tries = TRIES
  let board = deal(fields[done])
  let ahead = nextOne()
  let mind = new LavaMind(board)
  let state: State = startOf(board)
  let mode: 'ready' | 'busy' = 'ready'
  /** Tapped while the hopper was still in the air. */
  let next: number | undefined
  const heard = new Set<Line>()
  const help = (): number => 3 - stars + losses[done]
  stage.lay(board)
  begin()

  function nextOne(): DealAhead | undefined {
    return fields[done + 1] && new DealAhead(fields[done + 1])
  }

  function begin(): void {
    state = startOf(board)
    next = undefined
    stage.reset()
    panel.showFields(done, fields.length)
    ready()
  }

  function newField(made = deal(fields[done])): void {
    board = made
    mind = new LavaMind(board)
    tries = TRIES
    stage.lay(board)
    begin()
  }

  /** He can hop now. */
  function ready(): void {
    mode = 'ready'
    panel.showBeams(tries, TRIES)
    panel.canRetry(state.at !== board.start)
    const hops = hopsFrom(board, state)
    const good = help() >= HELP.good ? mind.way(state)[0] : undefined
    const marks = hops.map((hop) => ({ hop, isTrap: help() >= HELP.before && isTrap(board, state, hop), isGood: hop.tap === good?.tap }))
    stage.mark(marks)
    if (good) tell(LAVA_LINES.hint)
    else if (marks.some((one) => one.isTrap)) tell(LAVA_LINES.cross)
    else if (!waiting(board, state).length) tell(LAVA_LINES.home)
    const tapped = next
    next = undefined
    if (tapped !== undefined) tap(tapped)
  }

  // ---------- Hopping ----------

  function tap(stone: number | undefined): void {
    if (stone === undefined || stone === state.at) return
    if (mode !== 'ready') return void (next = stone)
    const hop = hopsFrom(board, state).find((one) => one.tap === stone)
    if (!hop) {
      stage.shake(stone)
      play('beep')
      if (stone === board.home && board.hops[state.at].some(({ to }) => to === stone)) tell(LAVA_LINES.notYet)
      return
    }
    mode = 'busy'
    quiet()
    state = after(board, state, hop)
    stage.hop(hop, state, landed)
  }

  function landed(): void {
    if (isWon(board, state)) return win()
    const isStuck = !hopsFrom(board, state).length
    const alone = cutOff(board, state)
    if (isStuck || (help() >= HELP.after && alone.length)) return lose(alone, isStuck)
    ready()
  }

  // ---------- Winning and losing ----------

  function win(): void {
    done++
    keepRun(stop.id, stars, done)
    panel.showFields(done, fields.length)
    panel.canRetry(false)
    stage.dance()
    play('fanfare')
    if (done === fields.length) return later(2400, celebrate)
    const cheer = LAVA_CHEERS[(done + stars) % LAVA_CHEERS.length]
    later(300, () => shipSays(cheer))
    later(Math.max(2400, speakingTime(cheer.text)), () => {
      const made = ahead!.finish()
      ahead = nextOne()
      quiet()
      newField(made)
      const news = newsFor(done)
      if (news) tell(news)
    })
  }

  function celebrate(): void {
    panel.hideTools()
    givePrize(panel.ui, stop, rules, 'Everybody is home again!', stars)
  }

  function lose(alone: number[], isStuck: boolean): void {
    mode = 'busy'
    useTry()
    stage.leaveBehind(alone)
    play('whoops')
    const line = tries ? oopsFor(whyLost(isStuck && !alone.length)) : LAVA_LINES.watch
    later(700, () => shipSays(line))
    later(1700, () => stage.beamUp())
    later(Math.max(3100, 900 + (tries ? 0 : speakingTime(line.text) * 0.6)), () => (tries ? begin() : showWay()))
  }

  function useTry(): void {
    tries--
    panel.showBeams(tries, TRIES)
    panel.canRetry(false)
  }

  /** A way that works, and then new stones. In a long run he also goes back one. */
  function showWay(): void {
    begin()
    mode = 'busy'
    stage.mark([])
    const way = mind.way(state)
    const walk = ([hop, ...rest]: Hop[]): void => {
      if (!hop) {
        stage.dance()
        return later(2300, afterLoss)
      }
      state = after(board, state, hop)
      stage.hop(hop, state, () => later(120, () => walk(rest)))
    }
    later(500, () => walk(way))
  }

  function afterLoss(): void {
    losses[done]++
    if (stars > 1 && done) {
      done--
      keepRun(stop.id, stars, done)
      ahead = nextOne()
    }
    newField()
  }

  /** Starting over costs a try, or he could just try everything. */
  function retry(): void {
    if (mode !== 'ready' || state.at === board.start) return
    mode = 'busy'
    useTry()
    quiet()
    shipSays(tries ? LAVA_LINES.again : LAVA_LINES.watch)
    stage.beamUp()
    later(1400, () => (tries ? begin() : showWay()))
  }

  // ---------- What to say ----------

  /** With two stars, his second lost try brings a trick. */
  function whyLost(isStuck: boolean): Line {
    if (stars === 2 && tries === 1 && !heard.has(LAVA_LINES.lonely)) return LAVA_LINES.lonely
    return isStuck ? LAVA_LINES.stuck : LAVA_LINES.cutOff
  }

  function oopsFor(long: Line): Line {
    if (heard.has(long)) return LAVA_OOPS[(tries + done) % LAVA_OOPS.length]
    heard.add(long)
    return long
  }

  /** What this field has that the ones before it did not. */
  function newsFor(index: number): Line | undefined {
    const isNew = (has: (field: Field) => unknown): boolean => !!has(fields[index]) && !fields.slice(0, index).some(has)
    if (isNew((field) => field.jets)) return LAVA_LINES.jets
    if (isNew((field) => field.thick)) return LAVA_LINES.thick
    return undefined
  }

  function tell(line: Line): void {
    if (heard.has(line)) return
    heard.add(line)
    shipSays(line)
  }

  function shipSays(line: Line): void {
    say(line)
    stage.ship.talk(speakingTime(line.text) / 1000 - 1)
  }

  later(500, () => {
    if (stars > 1) return tell(newsFor(done) ?? LAVA_LINES.steps)
    const { puzzle: intro } = imaginedLines(stop)
    heard.add(LAVA_LINES.cross)
    tell(intro)
    later(speakingTime(intro.text), () => {
      heard.delete(LAVA_LINES.cross)
      if (state.at === board.start) tell(LAVA_LINES.steps)
    })
  })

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
