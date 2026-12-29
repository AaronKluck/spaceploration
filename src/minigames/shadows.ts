import { imaginedLines } from '../content/galaxyLines'
import { SHADOW_CHEERS, SHADOW_LINES, SHADOW_OOPS } from '../content/shadowLines'
import type { ShadowRules, Stop, Tower } from '../content/stops'
import { later, type Screen } from '../core/engine'
import { play } from '../core/sound'
import '../galaxy/galaxy.css'
import { quiet, say, speakingTime, type Line } from '../narration/narrator'
import { remember, save } from '../save/save'
import { givePrize } from './prize'
import { keepRun, runAt } from './puzzleStars'
import { built, isWon, moved, picturesOf, type Board, type Put, type State } from './shadowBoard'
import { deal, DealAhead, movesFor, openingOf, SHINES } from './shadowDeal'
import { ShadowPanel } from './shadowPanel'
import './shadows.css'
import { ShadowStage } from './shadowStage'

/** Milliseconds of every picture for making the next tower. */
const WORK = 3

/**
 * Build one thing with two shadows, one from each sun. With one star he sees the shadows all the time, and every piece he
 * puts down brings the sunsets closer. With more stars, clouds hide the suns until he taps Shine, and he can do that a few times.
 */
export function shadowScreen(stop: Stop, rules: ShadowRules, stars: number): Screen {
  const towers = rules.levels[stars - 1]
  const isLive = stars === 1
  const stage = new ShadowStage()
  const panel = new ShadowPanel(stop, isLive ? undefined : shine)

  /** How many towers he has finished. */
  let done = Math.min(runAt(stop.id, stars), towers.length - 1)
  /** How many sunsets he has seen at each tower. Each brings more help there, also when he comes back to it later. */
  const sunsets = towers.map(() => 0)
  let round = deal(towers[done])
  let ahead = nextOne()
  let state: State = []
  /** Pieces he can still put down, or how often the suns can still shine. */
  let left = 0
  let mode: 'build' | 'look' | 'wait' = 'build'
  let misses = 0
  /** Lines he has heard since he came here. */
  const heard = new Set<Line>()
  begin()

  function nextOne(): DealAhead | undefined {
    return towers[done + 1] && new DealAhead(towers[done + 1])
  }

  function begin(): void {
    state = openingOf(round, sunsets[done])
    left = total()
    mode = 'build'
    stage.lay(round.board, state)
    stage.sky.isCloudy = !isLive
    panel.showWalls(done, towers.length)
    showSuns()
  }

  function total(): number {
    return isLive ? movesFor(round) : SHINES
  }

  /** The suns sink a bit each time, but he can always see them until the last one is used up. */
  function showSuns(): void {
    panel.showSuns(left, total())
    const high = left ? 0.72 + 0.28 * (left / total()) : 0
    stage.sky.suns.up.gold = high
    stage.sky.suns.up.red = left ? high : 1
    panel.canShine(mode === 'build' && state.some(Boolean))
  }

  // ---------- Moving pieces ----------

  /** The ship's own pieces stay where they are. */
  const isFixed = (piece: number): boolean => !!openingOf(round, sunsets[done])[piece]

  function tap(piece: number | undefined): void {
    if (piece === undefined || mode === 'wait') return
    if (isFixed(piece)) return cannot(piece)
    if (state[piece]) return change(piece)
    if (!stage.pieces.turn(piece)) return cannot(piece)
    play('snap')
  }

  function cannot(piece: number): void {
    stage.pieces.shake(piece)
    play('thunk')
  }

  /** Puts a piece down, moves it, or takes it off if there is no `put`. */
  function change(piece: number, put?: Put): void {
    state = moved(state, piece, put)
    stage.show(state)
    play(put ? 'thunk' : 'pop')
    if (mode === 'look') {
      // He has looked long enough, and builds on.
      mode = 'build'
      stage.sky.isCloudy = true
    }
    if (!isLive) return showSuns()
    if (put) left--
    showSuns()
    if (isWon(round.board, state)) return win()
    if (!left) return sunset()
    if (isTooBig(round.board, state)) tell(SHADOW_LINES.tooBig)
  }

  function drop(): void {
    const dropped = stage.drop()
    if (!dropped || mode === 'wait') return
    const { piece, put } = dropped
    const old = state[piece]
    if (put?.x === old?.x && put?.y === old?.y && put?.turn === old?.turn) return
    change(piece, put)
  }

  // ---------- The suns ----------

  /** The clouds open, and he sees both shadows. */
  function shine(): void {
    if (mode !== 'build' || !state.some(Boolean)) return
    mode = 'wait'
    left--
    stage.sky.isCloudy = false
    play('sparkle')
    quiet()
    panel.canShine(false)
    later(1100, () => {
      if (isWon(round.board, state)) return win()
      play('thunk')
      if (!left) return later(1500, sunset)
      mode = 'look'
      showSuns()
      misses++
      const line = whyNot()
      heard.add(line)
      say(line)
    })
  }

  /** With two stars, his second miss at a tower gets him a trick. */
  function whyNot(): Line {
    const long = stars === 2 && left === 1 ? SHADOW_LINES.tallest : SHADOW_LINES.look
    return heard.has(long) ? SHADOW_OOPS[misses % SHADOW_OOPS.length] : long
  }

  function win(): void {
    mode = 'wait'
    done++
    keepRun(stop.id, stars, done)
    panel.showWalls(done, towers.length)
    panel.canShine(false)
    quiet()
    const cheer = cheerFor(done)
    later(700, () => {
      play('fanfare')
      stage.cheer()
      if (done < towers.length) say(cheer)
    })
    if (done === towers.length) return later(2800, celebrate)
    later(900 + speakingTime(cheer.text), () => {
      round = ahead!.finish()
      ahead = nextOne()
      begin()
      quiet()
      const news = sunsets[done] ? SHADOW_LINES.helped : newsFor(done)
      if (news) tell(news)
    })
  }

  function celebrate(): void {
    panel.hideTools()
    givePrize(panel.ui, stop, rules, 'Both shadows fit again!', stars)
  }

  /** First one sun goes down, and then the other. The next day he goes on, with a piece in its place already. */
  function sunset(): void {
    mode = 'wait'
    showSuns()
    panel.canShine(false)
    quiet()
    later(1500, () => (stage.sky.suns.up.red = 0))
    later(1900, () => say(SHADOW_LINES.sunset))
    later(2600 + speakingTime(SHADOW_LINES.sunset.text), () => {
      sunsets[done]++
      if (!isLive) goBack()
      begin()
      play('tweet')
      if (isLive) say(SHADOW_LINES.morning)
      else say(sunsets[done] ? SHADOW_LINES.again : SHADOW_LINES.fresh)
    })
  }

  /** In a long run, he loses the last tower that he finished, and always gets a new one. */
  function goBack(): void {
    done = Math.max(0, done - 1)
    keepRun(stop.id, stars, done)
    round = deal(towers[done])
    ahead = nextOne()
  }

  // ---------- What to say ----------

  /** The long one only the first time ever, and then always a different short one. */
  function cheerFor(finished: number): Line {
    const isNew = !save.told.includes(SHADOW_LINES.next.id)
    if (isNew) remember(save.told, SHADOW_LINES.next.id)
    return isNew ? SHADOW_LINES.next : SHADOW_CHEERS[(finished + stars) % SHADOW_CHEERS.length]
  }

  /** What this tower has that the ones before it in this run did not. */
  function newsFor(index: number): Line | undefined {
    const isNew = (has: (tower: Tower) => unknown): boolean => !!has(towers[index]) && !towers.slice(0, index).some(has)
    if (isNew((tower) => tower.taken)) return SHADOW_LINES.taken
    if (isNew((tower) => tower.extra)) return SHADOW_LINES.extra
    if (isLive && isNew((tower) => tower.isTurned !== false)) return SHADOW_LINES.turning
    return undefined
  }

  function tell(line: Line): void {
    if (heard.has(line) || mode === 'wait') return
    heard.add(line)
    say(line)
  }

  later(500, () => {
    if (!isLive) return tell(stars === 2 && !done ? SHADOW_LINES.clouds : (newsFor(done) ?? SHADOW_LINES.clouds))
    const { puzzle: intro } = imaginedLines(stop)
    say(intro)
    // Only until he has won it once.
    if (save.earned.includes(rules.reward)) return
    later(speakingTime(intro.text), () => {
      if (done || state.some(Boolean)) return
      tell(SHADOW_LINES.steps)
      later(speakingTime(SHADOW_LINES.steps.text), () => done || tell(SHADOW_LINES.sinking))
    })
  })

  return {
    scene: stage.sky.suns.scene,
    camera: stage.camera,
    ui: panel.ui,
    tap: (ray) => tap(stage.pick(ray)),
    grab(ray) {
      const piece = mode === 'wait' ? undefined : stage.pick(ray)
      if (piece === undefined) return
      if (isFixed(piece)) return cannot(piece)
      play('tap')
      // The words could cover the walls. The ship goes on talking.
      quiet()
      stage.grab(piece, ray)
    },
    drag: (_dx, _dy, ray) => stage.drag(ray),
    drop,
    update(dt) {
      ahead?.work(WORK)
      stage.update(dt)
    },
    dispose: quiet,
  }
}

/** Some shadow is outside of a picture. */
function isTooBig(board: Board, state: State): boolean {
  const now = picturesOf(board.size, built(board, state))
  return now.gold.some((high, i) => high > board.gold[i]) || now.red.some((high, i) => high > board.red[i])
}
