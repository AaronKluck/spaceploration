import { imaginedLines } from '../content/galaxyLines'
import { LIGHTHOUSE_CHEERS, LIGHTHOUSE_LINES, LIGHTHOUSE_OOPS } from '../content/lighthouseLines'
import type { LighthouseRules, Stop } from '../content/stops'
import { later, type Screen } from '../core/engine'
import { play } from '../core/sound'
import '../galaxy/galaxy.css'
import { quiet, say, speakingTime, type Line } from '../narration/narrator'
import './lighthouse.css'
import { after, isCaught, isLit, isWon, moved, startOf, stepsFrom, type Deck, type State, type Step } from './lighthouseBoard'
import { deal, DealAhead } from './lighthouseDeal'
import { LighthousePanel } from './lighthousePanel'
import { LighthouseStage } from './lighthouseStage'
import { wayFrom } from './lighthouseThinking'
import { givePrize } from './prize'
import { keepRun, runAt } from './puzzleStars'

const TRIES = 3
/** Milliseconds of every picture for making the next deck. */
const WORK = 3

/**
 * What the game shows him. With one star he sees where the beam goes next, and a cross wherever it would get him. With two
 * he only sees where it goes next, and with three he works that out himself. Every loss adds one more, but only for that
 * deck, also when he comes back to it later.
 */
const HELP = { next: 1, crosses: 2, good: 3 }

/** Cross the deck to the green door. The beam turns one notch with every step. More `stars` are harder. */
export function lighthouseScreen(stop: Stop, rules: LighthouseRules, stars: number): Screen {
  const decks = rules.levels[stars - 1]
  const stage = new LighthouseStage()
  const panel = new LighthousePanel(stop, { wait: () => tap(state.at), retry })

  let done = Math.min(runAt(stop.id, stars), decks.length - 1)
  /** How often he lost each deck. */
  const losses = decks.map(() => 0)
  let tries = TRIES
  let deck = deal(decks[done])
  let ahead = nextOne()
  let state: State = startOf(deck)
  let mode: 'ready' | 'busy' = 'ready'
  /** Tapped while he was still in the air. */
  let next: number | undefined
  let hasMoved = false
  const heard = new Set<Line>()
  const help = (): number => 3 - stars + losses[done]
  stage.lay(deck)
  begin()

  function nextOne(): DealAhead | undefined {
    return decks[done + 1] && new DealAhead(decks[done + 1])
  }

  function begin(): void {
    state = startOf(deck)
    next = undefined
    hasMoved = false
    stage.reset()
    panel.showDecks(done, decks.length)
    ready()
  }

  function newDeck(made: Deck): void {
    deck = made
    tries = TRIES
    stage.lay(deck)
    begin()
    explain()
  }

  /** What is new on this deck. */
  function explain(): void {
    if (deck.carts.length) tell(LIGHTHOUSE_LINES.push)
    else if (deck.beams === 2) tell(LIGHTHOUSE_LINES.two)
  }

  function ready(): void {
    mode = 'ready'
    panel.showTries(tries, TRIES)
    panel.canRetry(hasMoved)
    const good = help() >= HELP.good ? wayFrom(deck, state)?.[0] : undefined
    const marks = stepsFrom(deck, state).map((step) => ({ step, isTrap: help() >= HELP.crosses && isCaught(deck, state, step), isGood: step.way === good?.way }))
    const here = marks.find(({ step }) => step.way === 'wait')
    stage.mark(marks.filter((one) => one !== here), help() >= HELP.next)
    panel.canWait(true, !!here?.isTrap, !!here?.isGood)
    if (good) tell(LIGHTHOUSE_LINES.hint)
    else if (marks.some((one) => one.isTrap)) tell(heard.has(LIGHTHOUSE_LINES.cross) ? LIGHTHOUSE_LINES.wait : LIGHTHOUSE_LINES.cross)
    const tapped = next
    next = undefined
    if (tapped !== undefined) tap(tapped)
  }

  // ---------- Moving ----------

  function tap(spot: number | undefined): void {
    if (spot === undefined) return
    if (mode !== 'ready') return void (next = spot)
    const step = stepsFrom(deck, state).find((one) => one.to === spot)
    if (!step) return play('beep')
    quiet()
    take(step, () => ready(), lose)
  }

  /** First he moves, and then the beam. */
  function take(step: Step, safe: () => void, caught: () => void): void {
    mode = 'busy'
    hasMoved = true
    panel.canWait(false, false, false)
    const isBad = isCaught(deck, state, step)
    const there = moved(state, step)
    // He can walk right into the light, or the light comes to him.
    const isIn = isLit(deck, there, there.at)
    state = after(state, step)
    stage.hop(step, there, () => {
      if (isWon(deck, there) && !isBad) return won()
      if (isIn) return caught()
      stage.turnBeam()
      later(470, isBad ? caught : safe)
    })
  }

  // ---------- Winning and losing ----------

  function won(): void {
    done++
    keepRun(stop.id, stars, done)
    panel.showDecks(done, decks.length)
    panel.canRetry(false)
    stage.dance()
    play('fanfare')
    if (done === decks.length) {
      return later(2200, () => {
        panel.hideTools()
        givePrize(panel.ui, stop, rules, 'Across the deck again!', stars)
      })
    }
    const cheer = LIGHTHOUSE_CHEERS[(done + stars) % LIGHTHOUSE_CHEERS.length]
    later(300, () => shipSays(cheer))
    later(Math.max(2400, speakingTime(cheer.text)), () => {
      const made = ahead!.finish()
      ahead = nextOne()
      quiet()
      newDeck(made)
    })
  }

  function lose(): void {
    useTry()
    const line = tries ? oopsFor(isReminded() ? LIGHTHOUSE_LINES.wait : LIGHTHOUSE_LINES.caught) : LIGHTHOUSE_LINES.watch
    stage.blowAway(() => later(tries ? 500 : speakingTime(line.text) * 0.6, () => (tries ? begin() : showWay())))
    later(350, () => shipSays(line))
  }

  /** With two stars, his second miss reminds him that he can wait. */
  const isReminded = (): boolean => stars === 2 && tries === 1 && !heard.has(LIGHTHOUSE_LINES.wait)

  function useTry(): void {
    tries--
    panel.showTries(tries, TRIES)
    panel.canRetry(false)
  }

  /** A way that works, and then a new deck. In a long run he also goes back one. */
  function showWay(): void {
    ahead = new DealAhead(decks[oneBack()], deck)
    begin()
    mode = 'busy'
    stage.mark([], true)
    panel.canRetry(false)
    panel.canWait(false, false, false)
    const walk = ([step, ...rest]: Step[]): void => {
      if (!step) {
        stage.dance()
        return later(2000, afterLoss)
      }
      const there = moved(state, step)
      state = after(state, step)
      stage.hop(step, there, () => {
        if (!rest.length) return walk(rest)
        stage.turnBeam()
        later(560, () => walk(rest))
      })
    }
    later(600, () => walk(wayFrom(deck, state)!))
  }

  const oneBack = (): number => (stars > 1 ? Math.max(0, done - 1) : done)

  function afterLoss(): void {
    losses[done]++
    done = oneBack()
    if (stars > 1) keepRun(stop.id, stars, done)
    const made = ahead!.finish()
    ahead = nextOne()
    newDeck(made)
  }

  /** Starting over costs a try, or he could just try everything. */
  function retry(): void {
    if (mode !== 'ready' || !hasMoved) return
    mode = 'busy'
    useTry()
    quiet()
    shipSays(tries ? LIGHTHOUSE_LINES.again : LIGHTHOUSE_LINES.watch)
    later(900, () => (tries ? begin() : showWay()))
  }

  // ---------- What to say ----------

  function oopsFor(long: Line): Line {
    if (heard.has(long)) return LIGHTHOUSE_OOPS[(tries + done) % LIGHTHOUSE_OOPS.length]
    heard.add(long)
    return long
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
    if (stars > 1) return explain()
    const { puzzle: intro } = imaginedLines(stop)
    tell(intro)
    later(speakingTime(intro.text), () => hasMoved || tell(LIGHTHOUSE_LINES.steps))
  })

  return {
    scene: stage.scene,
    camera: stage.view.camera,
    ui: panel.ui,
    tap: (ray) => tap(stage.pick(ray, stepsFrom(deck, state).map(({ to }) => to))),
    update(dt) {
      ahead?.work(WORK)
      stage.update(dt)
    },
    dispose: quiet,
  }
}
