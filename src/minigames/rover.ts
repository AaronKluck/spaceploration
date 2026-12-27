import { Fog, MathUtils, Vector3 } from 'three'
import { ROVER_LINES } from '../content/lines'
import type { Place, RoverMap, RoverRules } from '../content/place'
import { puzzleLines } from '../content/script'
import { later, type Screen } from '../core/engine'
import { play, rumble } from '../core/sound'
import { isSaying, quiet, say, speakingTime, type Line } from '../narration/narrator'
import { save } from '../save/save'
import { light } from '../world/paint'
import { explorer } from '../world/props'
import { sceneIn } from '../world/sky'
import { givePrize } from './prize'
import { keepRun, runAt } from './puzzleStars'
import { RoverActor } from './roverActor'
import { RoverCamera } from './roverCamera'
import { Dealer, easier, iceIn } from './roverDeal'
import { needsHill } from './roverLessons'
import { RoverPanel } from './roverPanel'
import { RoverPlan } from './roverPlan'
import { drive, isHigh, same, type Drive, type Move, type Step } from './roverRules'
import { DROP, RoverStage, surroundings } from './roverStage'
import { hint, solve } from './roverThinking'

/** After this many misses on a map, he gets more help. */
const ROOMIER = 2
const TRAIL = 2
const GLOW = 4
/** How many misses until he sees where his plan ends, for each number of stars: a blue rover, and an arrow on it that shows which way it faces. On the start, the real rover hides the blue one, so there it always has the arrow. */
const GHOST = [0, 0, 3]
const ARROW = [0, 3, Infinity]
/** How many milliseconds of every frame go into making the next maps, while he plans. */
const AHEAD = 3

/** What is new on each map, if anything is. */
const NEWS: Partial<Record<RoverMap, Line>> = ROVER_LINES
/** Said after this many misses, as soon as each kind of help shows up. */
const helpFor = (stars: number): Record<number, Line> => ({
  [ARROW[stars - 1]]: ROVER_LINES.arrow,
  [GHOST[stars - 1]]: ROVER_LINES.ghost,
  [TRAIL]: ROVER_LINES.trail,
  [GLOW]: ROVER_LINES.glow,
})

/** Plan the rover's whole way on the map, press Go, and watch what happens. More `stars` are harder. */
export function roverScreen(place: Place, rules: RoverRules, stars: number): Screen {
  const maps = rules.levels[stars - 1]
  const help = helpFor(stars)
  const allIce = maps.reduce((sum, map) => sum + iceIn(map), 0)
  const { id, world } = place
  const { scene } = sceneIn(world.sky, 400)
  const view = new RoverCamera()
  const sun = light(scene, 6, new Vector3(-6, 10, 5))
  sun.shadow.autoUpdate = false
  if (world.haze) scene.fog = new Fog(world.haze, 40, 220)
  scene.add(surroundings(id, world))
  const buddy = explorer(world.explorer)
  buddy.scale.setScalar(1.3)
  scene.add(buddy)

  /** How many maps he has finished. In a long run, he goes on where he left it. */
  let number = runAt(id, stars)
  const dealer = new Dealer(maps.slice(number))
  let trip = dealer.next()
  let misses = 0
  /** Ice from the maps he already finished. That is his to keep. */
  let kept = 0
  let plan = new RoverPlan()
  let state: 'planning' | 'driving' | 'won' = 'planning'
  let sentOne = false
  const told = new Set<Line>()
  let clock = 0

  const stage = new RoverStage(scene, world, rules.treasure)
  const rover = new RoverActor(scene, world.layers[0], stars > 1)
  const panel = new RoverPanel(place, rules.treasure.color, { add, take, go: send })
  begin()

  /** Shows the map that is up next. */
  function begin(): void {
    plan = new RoverPlan()
    stage.lay(trip)
    startPlanning()
    // He stands behind the low side, where we can see him.
    const side = trip.ledge?.[0][0] ? 1 : -1
    buddy.position.set(side * (trip.size / 2 - 0.6), -DROP, -trip.size / 2 - 0.7)
    refresh()
  }

  function refresh(): void {
    showProgress(0)
    panel.showBattery(trip.battery, trip.battery)
    showEnd()
    panel.showPlan(plan, trip.slots, misses >= GLOW ? glow() : undefined)
  }

  /** `found` is the ice he has on this map. A long run has too much ice to show it all, so there it is one mark for each map. */
  function showProgress(found: number): void {
    if (stars === 1) panel.showFound(kept + found, allIce)
    else panel.showMaps(number, maps.length, found / trip.ice.length)
  }

  /** The button to press next. If a move has to go first, that one turns red instead. */
  function glow(): Move | 'go' | undefined {
    const next = hint(trip, plan.moves)
    if (next !== 'go' && 'remove' in next) {
      plan.bad = next.remove
      return undefined
    }
    return next === 'go' ? next : next.add
  }

  /** Shows how far the rover gets. If a move goes wrong, the move and the ghost turn red. */
  function showEnd(): void {
    if (misses < GHOST[stars - 1] || !plan.moves.length) return rover.showGhost()
    const { steps } = drive(trip, plan.moves)
    const { from, to, mishap } = steps.at(-1)!
    const end = mishap ? from : to
    plan.bad = mishap && steps.length - 1
    rover.showGhost(end, !!mishap, misses >= ARROW[stars - 1] || same(end, trip.start))
  }

  // ---------- Making the plan ----------

  function add(move: Move): void {
    if (state !== 'planning') return
    if (plan.moves.length >= trip.slots) return refuse(needsHill(trip) ? ROVER_LINES.long : ROVER_LINES.full)
    play('snap')
    plan.add(move)
    refresh()
  }

  function take(index: number): void {
    if (state !== 'planning') return
    play('pop')
    plan.take(index)
    refresh()
  }

  function refuse(line: Line): void {
    play('thunk')
    if (!isSaying(line)) say(line)
  }

  // ---------- Driving ----------

  function send(): void {
    if (state !== 'planning') return
    if (!plan.moves.length) return refuse(ROVER_LINES.none)
    state = 'driving'
    sentOne = true
    plan.bad = undefined
    quiet()
    stage.clearTracks()
    rover.showGhost()
    panel.showPlan(plan, trip.slots)
    panel.lock(true)
    for (const wait of [0, 260, 520]) later(wait, beep)
    later(850, start)
  }

  /** The plan flies to the rover by radio. */
  function beep(): void {
    play('beep')
    rover.listen()
  }

  function start(): void {
    const result = drive(trip, plan.moves)
    let found = 0
    let bars = trip.battery
    rover.drive(result, {
      start(i, step) {
        panel.showStep(i, step.mishap ? 'bad' : 'on')
        // Going to a sunny spot uses a bar too, before it fills up the battery.
        bars = step.filled ? bars - 1 : step.battery
        panel.showBattery(bars, trip.battery)
      },
      done(step) {
        if (step.filled) fillUp()
        bars = step.battery
        stage.addTrack(trip, step)
        if (step.ice !== undefined) pickUp(step.ice, ++found)
      },
      oops: () => say(tell(result)),
      end: () => (result.ending === 'won' ? win() : miss(result)),
    })
  }

  function fillUp(): void {
    rover.soakUpSun()
    panel.showBattery(trip.battery, trip.battery)
    play('go')
  }

  function pickUp(ice: number, found: number): void {
    rover.glitter(stage.placeOfIce(ice), rules.treasure.color)
    stage.takeIce(ice)
    showProgress(found)
    play('sparkle')
  }

  function tell({ ending, steps }: Drive): Line {
    if (ending === 'early' && isTooLow(steps)) return ROVER_LINES.above
    if (ending !== 'empty') return ROVER_LINES[ending as Exclude<typeof ending, 'won'>]
    if (trip.ground.flat().includes('sun')) return ROVER_LINES.dark
    const climbed = steps.some(({ to }) => trip.ground[to.row][to.col] === 'hill')
    return climbed ? ROVER_LINES.tired : ROVER_LINES.empty
  }

  /** The rover is down below, and there is still ice up on the ledge. */
  function isTooLow(steps: Step[]): boolean {
    const left = trip.ice.filter((_, i) => !steps.some((s) => s.ice === i))
    return !isHigh(trip, steps.at(-1)!.to) && left.some((ice) => isHigh(trip, ice))
  }

  /** The rover is back at the start. His plan is still there, so he can fix it. */
  function miss(result: Drive): void {
    misses++
    if (misses <= ROOMIER) trip = easier(trip)
    if (result.ending !== 'early') plan.bad = result.steps.length - 1
    stage.returnIce()
    if (misses >= TRAIL) stage.showTrail(trip, drive(trip, solve(trip)!).steps)
    startPlanning()
    refresh()
    later(speakingTime(tell(result).text) - 1000, () => offerHelp(misses))
  }

  function startPlanning(): void {
    state = 'planning'
    rover.reset(trip)
    panel.lock(false)
  }

  /** Says what the new kind of help is, unless he already sent another plan. In a long run, once is enough. */
  function offerHelp(number: number): void {
    const line = help[number]
    if (!line || state !== 'planning' || (stars > 1 && told.has(line))) return
    told.add(line)
    say(line)
  }

  function win(): void {
    kept += trip.ice.length
    number++
    if (number === maps.length) return finish()
    keepRun(id, stars, number)
    misses = 0
    trip = dealer.next()
    begin()
    aim()
    sayNews()
  }

  const sayNews = (): void => say(NEWS[maps[number]] ?? ROVER_LINES.next)

  function finish(): void {
    state = 'won'
    panel.hideTools()
    givePrize(panel.ui, place, rules, `You got all the ${rules.treasure.name}!`, stars)
  }

  /** The welcome. The first time, it also explains what to do. */
  function introduce(): void {
    if (stars > 1) return sayNews()
    say(puzzleLines(place)!.intro)
    if (save.earned.includes(rules.reward)) return
    let wait = speakingTime(rules.intro)
    for (const line of [ROVER_LINES.why, ROVER_LINES.how]) {
      later(wait, () => !sentOne && say(line))
      wait += speakingTime(line.text)
    }
  }
  later(700, introduce)

  /** Fits the map between the buttons and the speech bubble. */
  function aim(): void {
    view.aim(panel.room.getBoundingClientRect(), trip.size)
  }

  return {
    scene,
    camera: view.camera,
    ui: panel.ui,
    resize: aim,
    update(dt) {
      clock += dt
      if (state === 'planning') dealer.workAhead(AHEAD)
      stage.update(dt)
      rover.update(dt)
      view.lookOver(rover.overFront)
      const cheer = state === 'won' ? Math.abs(Math.sin(clock * 5)) * 0.5 : 0
      buddy.position.y = MathUtils.damp(buddy.position.y, cheer - DROP, 18, dt)
      if (stage.moving || rover.moving || cheer) sun.shadow.needsUpdate = true
    },
    dispose() {
      rumble(0)
      quiet()
    },
  }
}
