import { Fog, MathUtils, PerspectiveCamera, Vector3 } from 'three'
import { DIG_LINES } from '../content/lines'
import type { DigTwist } from '../content/place'
import { withGround, type PlaceId } from '../content/places'
import { groundLines } from '../content/script'
import { later, type Screen } from '../core/engine'
import { quality } from '../core/quality'
import { play } from '../core/sound'
import { isShowing, quiet, say, type Line } from '../narration/narrator'
import { remember, save } from '../save/save'
import { light } from '../world/paint'
import { explorer } from '../world/props'
import { sceneIn } from '../world/sky'
import { blast, buried, COLS, GAS_DRAIN, hit, lights, reachable, touching, whoosh, type Cell } from './digBoard'
import { deal } from './digDeal'
import { DigEffects } from './digEffects'
import { DigPanel } from './digPanel'
import { surroundings, TOP } from './digScenery'
import { DigStage, placeOf } from './digStage'

/** After this many tries, one treasure sparkles from the start. */
const HINT_AFTER = 2
/** Seconds from tapping a boom box to the bang, and from one bang to the next box. */
const FUSE = 0.9
const NEXT_FUSE = 0.3

interface Lesson {
  about: 'lights' | DigTwist
  line: Line
}
/** Tough rock is not here: he hears about it when he first hits it. */
const LESSONS: Lesson[] = [
  { about: 'lights', line: DIG_LINES.lights },
  { about: 'boom', line: DIG_LINES.boomBoxes },
  { about: 'gas', line: DIG_LINES.gas },
]

/** About how many milliseconds it takes to say something. */
const speakingTime = (text: string): number => 1500 + text.length * 75

/** Work out where the treasure is from the lights, and dig it all up before the battery runs out. */
export function digScreen(id: PlaceId): Screen {
  const place = withGround(id)
  const { world, dig: rules } = place
  const { scene } = sceneIn(world.sky, 400)
  const camera = new PerspectiveCamera(36, 1, 0.1, 500)
  const sun = light(scene, 8, new Vector3(-5, 9, 10))
  sun.shadow.autoUpdate = false
  if (world.haze) scene.fog = new Fog(world.haze, 30, 200)
  scene.add(surroundings(id, world))
  const buddy = explorer(world.explorer)
  buddy.scale.setScalar(1.5)
  buddy.position.set(-COLS / 2 - 1.2, TOP, 0.6)
  buddy.rotation.y = 0.5
  scene.add(buddy)

  let misses = 0
  let round = deal(rules.twists)
  let battery = round.battery
  let state: 'digging' | 'won' | 'lost' = 'digging'
  let clock = 0
  let hintCell: Cell | undefined
  /** Boom boxes about to go off, and how many seconds they have left. */
  const fuses = new Map<Cell, number>()
  const told = new Set<Line>()
  /** The kinds of block he has already tapped. */
  const met = new Set<Cell['kind']>()

  const stage = new DigStage(scene, world, rules.treasure, round.board)
  const effects = new DigEffects(scene, buddy)
  const panel = new DigPanel(place)
  showCounts()

  function showCounts(): void {
    panel.showFound(round.treasures - buried(round.board).length, round.treasures)
    panel.showBattery(Math.max(0, battery), round.battery)
  }

  function dig(cell: Cell): void {
    if (state !== 'digging' || battery <= 0 || fuses.has(cell)) return
    if (!reachable(round.board, cell)) return refuse(cell)
    battery--
    met.add(cell.kind)
    if (cell.kind === 'boom') lightFuse(cell, FUSE)
    else if (!hit(cell)) crackRock(cell)
    else {
      play('crunch')
      breakBlock(cell)
      if (cell.kind === 'gas') blowDirtBack(cell)
    }
    showCounts()
  }

  /** Too deep to reach yet. This does not use any battery. */
  function refuse(cell: Cell): void {
    play('thunk')
    if (!isShowing(DIG_LINES.buried)) say(DIG_LINES.buried)
    stage.wiggle([cell], 0.35)
  }

  function crackRock(cell: Cell): void {
    play('thunk')
    stage.crack(cell)
    effects.throwRocks(placeOf(cell), stage.colorOf(cell), 4, 0.45)
    sayOnce(DIG_LINES.tough)
  }

  /** Takes an opened block away, with a sparkle if it hid treasure. */
  function breakBlock(cell: Cell, pieces = 7): void {
    effects.throwRocks(placeOf(cell), stage.clear(cell), pieces)
    effects.dust(placeOf(cell), pieces, world.layers[cell.row])
    if (cell === hintCell) hintCell = undefined
    if (!cell.treasure) return
    play('sparkle')
    effects.glitter(placeOf(cell), rules.treasure.color)
  }

  /** Breaking a gas block is funny, but it costs him. */
  function blowDirtBack(vent: Cell): void {
    battery -= GAS_DRAIN
    play('puff')
    play('boing')
    effects.jet(placeOf(vent))
    for (const cell of whoosh(round.board, vent)) stage.refill(cell)
    say(DIG_LINES.whoosh)
  }

  function lightFuse(cell: Cell, seconds: number): void {
    fuses.set(cell, seconds)
    play('beep')
  }

  function burnFuses(dt: number): void {
    for (const [cell, left] of fuses) {
      fuses.set(cell, left - dt)
      if (Math.floor(left / 0.3) !== Math.floor((left - dt) / 0.3)) play('beep')
      if (left <= dt) explode(cell)
    }
  }

  function explode(box: Cell): void {
    const { broken, boxes } = blast(round.board, box)
    fuses.delete(box)
    play('boom')
    sayOnce(DIG_LINES.kaboom)
    for (const cell of broken) breakBlock(cell, quality.light ? 2 : 4)
    for (const next of boxes) if (!fuses.has(next)) lightFuse(next, NEXT_FUSE)
    effects.bang(placeOf(box))
    showCounts()
  }

  /** The round ends when nothing is left to find, or to dig with. */
  function checkEnd(): void {
    if (state !== 'digging' || fuses.size) return
    if (!buried(round.board).length) win()
    else if (battery <= 0) lose()
  }

  function win(): void {
    state = 'won'
    later(1100, celebrate)
  }

  function celebrate(): void {
    const isNew = !save.earned.includes(rules.reward)
    remember(save.earned, rules.reward)
    play('fanfare')
    tellSteps(panel.showReward(isNew), 0)
  }

  function tellSteps(steps: HTMLElement[], i: number): void {
    if (i >= steps.length) return
    steps[i].classList.add('on')
    say(groundLines(place).digSteps[i])
    later(speakingTime(rules.steps[i]), () => tellSteps(steps, i + 1))
  }

  /** The drill gives up, and he gets to see where the treasure was. */
  function lose(): void {
    state = 'lost'
    misses++
    play('whoops')
    effects.fizzle()
    say(DIG_LINES.empty)
    for (const cell of buried(round.board)) stage.clear(cell)
    later(1200, () => panel.offerRetry(startOver))
  }

  /** A new board, with more battery than last time. */
  function startOver(): void {
    round = deal(rules.twists, misses)
    battery = round.battery
    state = 'digging'
    effects.fainted = false
    stage.lay(round.board)
    showCounts()
    quiet()
    if (misses < HINT_AFTER) return
    hintCell = buried(round.board)[0]
    say(DIG_LINES.hint)
  }

  function sayOnce(line: Line): void {
    if (!told.has(line)) say(line)
    told.add(line)
  }

  /** The welcome. The first time he digs here, it also explains the lights and the twists, one by one. */
  function introduce(): void {
    say(groundLines(place).dig)
    if (save.earned.includes(rules.reward)) return
    let wait = speakingTime(rules.intro)
    for (const { about, line } of LESSONS) {
      if (about !== 'lights' && !rules.twists?.includes(about)) continue
      later(wait, () => teach(about, line))
      wait += speakingTime(line.text)
    }
  }

  /** Explains one thing, unless he already found out by himself. */
  function teach(about: Lesson['about'], line: Line): void {
    if (state !== 'digging' || (about !== 'lights' && met.has(about))) return
    say(line)
    if (about === 'lights') showLights()
    else stage.wiggle(round.board.flat().filter((c) => c.kind === about), 0.8)
  }

  /** Shakes a block that has a light, then the blocks that touch it. */
  function showLights(): void {
    const example = round.board.flat().find((c) => c.scanned && !c.open && lights(round.board, c) === 1)
    if (!example) return
    stage.wiggle([example], 0.8)
    later(2000, () => stage.wiggle(touching(round.board, example), 0.8))
  }
  later(500, introduce)

  function puffGas(dt: number): void {
    for (const c of round.board.flat()) if (c.kind === 'gas' && !c.open && Math.random() < dt * 4) effects.wisp(placeOf(c))
  }

  return {
    scene,
    camera,
    ui: panel.ui,
    tap(ray) {
      const cell = stage.tapped(ray)
      if (cell) dig(cell)
    },
    update(dt) {
      clock += dt
      burnFuses(dt)
      checkEnd()
      puffGas(dt)
      stage.update(dt, (c) => (fuses.has(c) ? 30 : c === hintCell ? 7 : 0))
      if (hintCell && Math.random() < dt * 8) effects.twinkle(placeOf(hintCell), rules.treasure.color)
      effects.update(dt, state === 'won' ? Math.abs(Math.sin(clock * 5)) * 0.5 : 0)
      if (stage.moving || effects.moving) sun.shadow.needsUpdate = true
      const half = Math.tan(MathUtils.degToRad(camera.fov / 2))
      const distance = Math.max(8.2 / (2 * half), (COLS + 1.4) / (2 * half * camera.aspect))
      camera.position.set(effects.shake(), 0.5 + effects.shake(), distance)
      camera.lookAt(0, -0.15, 0)
    },
    dispose: quiet,
  }
}
