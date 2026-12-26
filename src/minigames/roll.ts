import { Vector3 } from 'three'
import { ROLL_LINES } from '../content/lines'
import type { RollRules } from '../content/place'
import type { Sight } from '../content/places'
import { puzzleLines } from '../content/script'
import { later, type Screen } from '../core/engine'
import { play } from '../core/sound'
import { quiet, say, speakingTime, type Line } from '../narration/narrator'
import { save } from '../save/save'
import { light } from '../world/paint'
import { sceneIn } from '../world/sky'
import { givePrize } from './prize'
import { keepRun, runAt } from './puzzleStars'
import { isWon, startOf, turn, type End, type Kind, type State, type Way } from './rollBoard'
import { batteryFor, deal, tryDeal, type Deal } from './rollDeal'
import { RollPanel, roomForWheel } from './rollPanel'
import { RollStage } from './rollStage'
import { shortest } from './rollThinking'

/** After this many misses, the first turn glows, and one miss later every turn does. */
const FIRST_HINT = 2
/** Milliseconds of each frame for making the next wheel. The biggest wheels take many tries. */
const DEALING = 5

/** From nearly behind us, so that the blocks do not hide much in their shadows. */
const LAMP = new Vector3(-3, 5, 11)

/** Turn a wheel, so that everything in it tumbles to where it belongs, before the battery is empty. More `stars` are harder. */
export function rollScreen(place: Sight, rules: RollRules, stars: number): Screen {
  const wheels = rules.levels[stars - 1]
  const { scene, sky } = sceneIn('space', 90)
  // No stars down here.
  sky.mesh.removeFromParent()
  light(scene, 7, LAMP)
  const stage = new RollStage(scene, { stopped, still })
  const panel = new RollPanel(place, go, retry)

  /** How many wheels he has won. */
  let done = Math.min(runAt(place.id, stars), wheels.length - 1)
  let misses = 0
  let round = deal(wheels[done])
  let state: State = startOf(round.board)
  let battery = batteryFor(round, 0)
  /** The next wheel, made a little at a time while he looks at the diamonds he caught. */
  let coming: Deal | undefined
  let mode: 'ready' | 'tumbling' | 'won' | 'lost' = 'ready'
  /** Why he lost, if something went into the wrong hole. */
  let mishap: Line | undefined
  /** Lines he has heard since he came here. */
  const heard = new Set<Line>()
  stage.lay(round.board)
  begin()

  /** The same wheel, the way it started. */
  function begin(): void {
    state = startOf(round.board)
    battery = batteryFor(round, misses)
    mishap = undefined
    panel.showWheels(done, wheels.length)
    ready()
  }

  function ready(): void {
    mode = 'ready'
    panel.showBattery(battery, batteryFor(round, misses))
    panel.busy = false
    panel.hint(hint())
  }

  function hint(): Way | undefined {
    const isFirst = battery === batteryFor(round, misses)
    if (misses < FIRST_HINT || (misses === FIRST_HINT && !isFirst)) return undefined
    return shortest(round.board, state, battery)?.[0]
  }

  // ---------- A turn ----------

  function go(way: Way): void {
    if (mode !== 'ready') return
    mode = 'tumbling'
    quiet()
    battery--
    const { state: after, falls } = turn(round.board, state, way)
    state = after
    panel.busy = true
    panel.hint()
    panel.showBattery(battery, batteryFor(round, misses))
    play('crunch')
    stage.turn(way, after, falls)
  }

  function stopped(kind: Kind, end: End | undefined, steps: number): void {
    if (!end) return void (steps && play(kind === 'bubble' ? 'pop' : 'thunk'))
    if (end === 'home') return play('sparkle')
    if (end === 'closed') return play('thunk')
    play('puff')
    const { burned, popped, wrongBox, wrongChimney } = ROLL_LINES
    if (kind === 'bubble') mishap ??= end === 'burned' ? popped : wrongBox
    else mishap ??= end === 'burned' ? burned : wrongChimney
  }

  function still(): void {
    if (isWon(round.board, state)) return win()
    if (state.lost || !battery) return lose()
    ready()
  }

  function win(): void {
    mode = 'won'
    done++
    misses = 0
    keepRun(place.id, stars, done)
    panel.showWheels(done, wheels.length)
    stage.celebrate()
    play('fanfare')
    if (done === wheels.length) return later(1800, celebrate)
    const line = newsFor(done) ?? ROLL_LINES.next
    say(ROLL_LINES.next)
    later(2400, () => {
      round = coming ?? deal(wheels[done])
      coming = undefined
      stage.lay(round.board)
      begin()
      if (line !== ROLL_LINES.next) tell(line)
    })
  }

  function prepareNext(): void {
    const enough = performance.now() + DEALING
    while (!coming && performance.now() < enough) coming = tryDeal(wheels[done], Math.random)
  }

  function celebrate(): void {
    panel.hideTools()
    givePrize(panel.ui, place, rules, 'You caught them all!', stars)
  }

  function lose(): void {
    mode = 'lost'
    misses++
    play('whoops')
    say(mishap ?? ROLL_LINES.empty)
    later(1500, () => panel.offerRetry(again))
  }

  /** He sees that it went wrong. Early on that costs nothing, but after half the battery it counts as a miss, so that help still comes. */
  function retry(): void {
    if (mode !== 'ready') return
    if (battery > batteryFor(round, misses) / 2) return startOver()
    misses++
    again()
  }

  function startOver(): void {
    quiet()
    begin()
    stage.reset(state)
  }

  function again(): void {
    startOver()
    say(misses < FIRST_HINT ? ROLL_LINES.more : misses === FIRST_HINT ? ROLL_LINES.first : ROLL_LINES.all)
  }

  // ---------- What to say ----------

  /** The thing in this wheel that he has not seen in this run. */
  function newsFor(index: number): Line | undefined {
    const { diamonds, hot = 0, rocks = 0, plug, bubbles = 0 } = wheels[index]
    const before = wheels.slice(0, index)
    const isNew = (has: (wheel: (typeof wheels)[number]) => unknown) => !before.some(has)
    if (bubbles && isNew((w) => w.bubbles)) return ROLL_LINES.bubble
    if (plug && isNew((w) => w.plug)) return ROLL_LINES.plug
    if (rocks && isNew((w) => w.rocks)) return ROLL_LINES.rock
    if (hot && isNew((w) => w.hot)) return ROLL_LINES.hot
    if (diamonds > 1 && isNew((w) => w.diamonds > 1)) return ROLL_LINES.two
    return undefined
  }

  function tell(line: Line): void {
    if (heard.has(line) || mode !== 'ready') return
    heard.add(line)
    say(line)
  }

  /** The first time here, it explains the wheel, one thing at a time. */
  function introduce(): void {
    if (stars > 1) return tell(newsFor(done) ?? ROLL_LINES.next)
    const { intro } = puzzleLines(place)!
    say(intro)
    if (save.earned.includes(rules.reward)) return
    const { how, battery: few, peek } = ROLL_LINES
    let wait = speakingTime(intro.text)
    for (const line of [how, few, peek]) {
      later(wait, () => !done && !misses && tell(line))
      wait += speakingTime(line.text) + 1200
    }
  }
  later(500, introduce)

  return {
    scene,
    camera: stage.camera,
    ui: panel.ui,
    grab: (ray) => mode === 'ready' && stage.grab(ray),
    drag: (_dx, _dy, ray) => mode === 'ready' && stage.drag(ray),
    drop() {
      const way = stage.drop()
      if (way) go(way)
    },
    update(dt) {
      if (mode === 'won' && done < wheels.length) prepareNext()
      stage.frame(roomForWheel())
      stage.update(dt)
    },
    dispose: quiet,
  }
}
