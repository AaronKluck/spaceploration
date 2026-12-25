import { Fog, MathUtils, Vector3 } from 'three'
import { ROVER_LINES } from '../content/lines'
import type { Place, RoverRules } from '../content/place'
import { puzzleLines } from '../content/script'
import { later, type Screen } from '../core/engine'
import { play, rumble } from '../core/sound'
import { isShowing, quiet, say, speakingTime, type Line } from '../narration/narrator'
import { save } from '../save/save'
import { light } from '../world/paint'
import { explorer } from '../world/props'
import { sceneIn } from '../world/sky'
import { givePrize } from './prize'
import { RoverActor } from './roverActor'
import { RoverCamera } from './roverCamera'
import { ALL_ICE, deal, easier, TRIPS } from './roverDeal'
import { RoverPanel } from './roverPanel'
import { RoverPlan } from './roverPlan'
import { drive, type Drive, type Move, type Pose } from './roverRules'
import { DROP, RoverStage, surroundings } from './roverStage'
import { hint, solve } from './roverThinking'

/** After this many misses on a map, he gets more help. */
const ROOMIER = 2
const TRAIL = 2
const GHOST = 3
const GLOW = 4

/** What is new on each map. The welcome takes care of the first one. */
const NEWS: Record<number, Line> = { 1: ROVER_LINES.sand, 2: ROVER_LINES.hills }
/** Said as soon as each kind of help shows up. */
const HELP: Record<number, Line> = { [TRAIL]: ROVER_LINES.trail, [GHOST]: ROVER_LINES.ghost, [GLOW]: ROVER_LINES.glow }

/** Plan the rover's whole way on the map, press Go, and watch what happens. */
export function roverScreen(place: Place, rules: RoverRules): Screen {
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

  let number = 0
  let trip = deal(number)
  let misses = 0
  /** Ice from the maps he already finished. That is his to keep. */
  let kept = 0
  let plan = new RoverPlan()
  let state: 'planning' | 'driving' | 'won' = 'planning'
  let sentOne = false
  let clock = 0

  const stage = new RoverStage(scene, world, rules.treasure)
  const rover = new RoverActor(scene, world.layers[0])
  const panel = new RoverPanel(place, rules.treasure.color, { add, take, toEnd, go: send })
  begin()

  /** Shows the map that is up next. */
  function begin(): void {
    plan = new RoverPlan()
    stage.lay(trip)
    startPlanning()
    buddy.position.set(-trip.size / 2 + 0.6, -DROP, -trip.size / 2 - 0.7)
    refresh()
  }

  function refresh(): void {
    panel.showFound(kept, ALL_ICE)
    panel.showBattery(trip.battery, trip.battery)
    panel.showPlan(plan, trip.slots, misses >= GLOW ? glow() : undefined)
    rover.showGhost(misses >= GHOST ? planEnd() : undefined)
  }

  /** The button to press next. If a move has to go first, that one turns red instead. */
  function glow(): Move | 'go' | undefined {
    const next = hint(trip, plan.moves)
    if (next !== 'go' && 'remove' in next) {
      plan.bad = next.remove
      return undefined
    }
    // The hint is for the end of the plan, so that is where the next move has to go.
    plan.toEnd()
    return next === 'go' ? next : next.add
  }

  /** Where the rover gets to before anything goes wrong. */
  function planEnd(): Pose | undefined {
    return drive(trip, plan.moves).steps.filter((s) => !s.mishap).at(-1)?.to
  }

  // ---------- Making the plan ----------

  function add(move: Move): void {
    if (state !== 'planning') return
    if (plan.moves.length >= trip.slots) return refuse(ROVER_LINES.full)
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

  function toEnd(): void {
    if (state !== 'planning') return
    plan.toEnd()
    refresh()
  }

  function refuse(line: Line): void {
    play('thunk')
    if (!isShowing(line)) say(line)
  }

  // ---------- Driving ----------

  function send(): void {
    if (state !== 'planning') return
    if (!plan.moves.length) return refuse(ROVER_LINES.none)
    state = 'driving'
    sentOne = true
    plan.toEnd()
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
    let found = kept
    rover.drive(result, {
      start(i, step) {
        panel.showStep(i, step.mishap ? 'bad' : 'on')
        panel.showBattery(step.battery, trip.battery)
      },
      done(step) {
        stage.addTrack(trip, step)
        if (step.ice !== undefined) pickUp(step.ice, ++found)
      },
      oops: () => say(tell(result)),
      end: () => (result.ending === 'won' ? win() : miss(result)),
    })
  }

  function pickUp(ice: number, found: number): void {
    rover.glitter(stage.placeOfIce(ice), rules.treasure.color)
    stage.takeIce(ice)
    panel.showFound(found, ALL_ICE)
    play('sparkle')
  }

  function tell({ ending, steps }: Drive): Line {
    if (ending !== 'empty') return ROVER_LINES[ending as Exclude<typeof ending, 'won'>]
    const climbed = steps.some(({ to }) => trip.ground[to.row][to.col] === 'hill')
    return climbed ? ROVER_LINES.tired : ROVER_LINES.empty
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

  /** Says what the new kind of help is, unless he already sent another plan. */
  function offerHelp(number: number): void {
    const line = HELP[number]
    if (line && state === 'planning') say(line)
  }

  function win(): void {
    kept += trip.ice.length
    number++
    if (number === TRIPS) return finish()
    misses = 0
    trip = deal(number)
    begin()
    aim()
    say(NEWS[number])
  }

  function finish(): void {
    state = 'won'
    panel.hideTools()
    givePrize(panel.ui, place, rules, `You got all the ${rules.treasure.name}!`)
  }

  /** The welcome. The first time, it also explains what to do. */
  function introduce(): void {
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
