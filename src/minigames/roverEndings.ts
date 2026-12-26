import { MathUtils, Vector3 } from 'three'
import { play } from '../core/sound'
import type { RoverBody } from './roverBody'
import { same, type Drive, type Step } from './roverRules'
import { DROP, placeOf } from './roverStage'

const STARS = ['#ffd23e', '#fff3b0', '#ff9a3e']
const SMOKE = ['#5a5560', '#8a8590']
const SAND = '#ffdf9e'

/** One moment of an ending. */
export interface Moment {
  body: RoverBody
  /** The last step of the drive. */
  step: Step
  /** Seconds since the ending began. */
  age: number
  dt: number
  /** True only once, when the ending is this old. */
  now(at: number): boolean
}

interface Ending {
  /** How long it takes. */
  seconds: number
  show(moment: Moment): void
}

/** How a drive can end. All of them are quick, and most are silly. */
export const ENDINGS: Record<Drive['ending'], Ending> = {
  crash: { seconds: 2, show: crash },
  stuck: { seconds: 2.3, show: sink },
  fell: { seconds: 2.3, show: fall },
  steep: { seconds: 2, show: slideBack },
  empty: { seconds: 1.9, show: fallAsleep },
  early: { seconds: 1.6, show: lookAround },
  won: { seconds: 1.7, show: celebrate },
}

/** Bonk! It bounces back and sees stars. */
function crash({ body, step, age, now }: Moment): void {
  const hit = 0.22
  const since = age - hit
  body.stand(step.from)
  const back = MathUtils.clamp(since / 0.35, 0, 1)
  body.look.position.copy(body.ahead(0.3 * (since < 0 ? age / hit : 1 - back)))
  if (since < 0) return
  if (now(hit)) bonk(body)
  body.look.position.y += Math.sin(back * Math.PI) * 0.35
  seeStars(body, since, Math.max(0, 1 - since / 1.6))
}

function bonk(body: RoverBody): void {
  play('thunk')
  play('boing')
  body.puffs.burst(body.above(0.4, 0.5), 14, 2.6, 0.22, STARS, 0.9)
  body.kickUpDust(body.above(0.4, 0.2), 8, 1.5, 0.4)
}

/** It wobbles, and stars go around its head. */
function seeStars(body: RoverBody, since: number, dizzy: number): void {
  body.look.rotation.z = Math.sin(since * 13) * 0.16 * dizzy
  body.head.rotation.z = Math.sin(since * 11 + 1) * 0.5 * dizzy
  if (Math.random() > 0.25 * dizzy) return
  const around = new Vector3(Math.cos(since * 8) * 0.35, 1, Math.sin(since * 8) * 0.35)
  body.puffs.add(around.add(body.look.position), new Vector3(), 0.16, 0.5, STARS[0])
}

/** The wheels spin and sand flies, but it only sinks deeper. */
function sink({ body, step, age, dt, now }: Moment): void {
  const inside = MathUtils.smoothstep(age, 0, 0.6)
  const sunk = MathUtils.smoothstep(age, 0.45, 1.9)
  body.stand(step.from)
  body.look.position.lerp(placeOf(body.trip, step.to), inside)
  body.look.position.y -= sunk * 0.42
  body.look.rotation.x = -sunk * 0.22
  body.look.rotation.z = Math.sin(age * 24) * 0.05 * (1 - sunk) * inside
  body.head.rotation.y = Math.sin(age * 5) * 0.6 * inside
  body.spin(age < 0.6 ? 11 : 32, dt)
  if (now(0.55)) play('puff')
  if (now(1.2)) play('whoops')
  if (age > 0.5 && age < 1.8 && Math.random() < dt * 40) throwSand(body, placeOf(body.trip, step.to).y)
}

function throwSand(body: RoverBody, ground: number): void {
  const back = body.ahead(-0.3).setY(ground + 0.1)
  const away = back.clone().sub(body.look.position).multiplyScalar(4).setY(2 + Math.random() * 1.5)
  body.puffs.add(back, away, 0.3, 0.8, SAND)
}

/** Over the edge, onto its back, with the wheels still turning. */
function fall({ body, step, age, dt, now }: Moment): void {
  const [edge, landed] = [0.4, 0.95]
  const t = MathUtils.clamp((age - edge) / (landed - edge), 0, 1)
  body.stand(step.from)
  body.look.position.copy(body.ahead(Math.min(1, age / edge) * 0.55 + t * 0.6))
  body.look.position.y += (0.62 - DROP - body.look.position.y) * t * t + Math.sin(t * Math.PI) * 0.3
  body.look.rotation.x = t * Math.PI
  body.look.rotation.z = Math.sin(Math.max(0, age - landed) * 9) * 0.12 * Math.max(0, 1 + landed - age)
  body.spin(Math.min(14, Math.max(0, 14 * (2.2 - age))), dt)
  if (now(edge)) play('boing')
  if (!now(landed)) return
  play('thunk')
  body.kickUpDust(body.look.position.clone().setY(0.1 - DROP), 16, 2, 0.6)
}

/** It tries to climb the wall twice, slides back down, and shakes its head. */
function slideBack({ body, step, age, dt, now }: Moment): void {
  const push = age < 1.2 ? Math.abs(Math.sin((age / 0.6) * Math.PI)) : 0
  body.stand(step.from)
  body.look.position.copy(body.above(push * 0.2, push * 0.12))
  body.look.rotation.x = -push * 0.45
  body.head.rotation.y = age > 1.2 ? Math.sin((age - 1.2) * 16) * 0.5 : 0
  body.spin(push * 32, dt)
  if (now(0.3)) play('puff')
  if (now(1.1)) play('whoops')
  if (age < 1.1 && Math.random() < dt * 24) body.kickUpDust(body.above(-0.3, 0.1), 1, 1.4, 0.3)
}

/** It tries once more, and then the lights go out. */
function fallAsleep({ body, step, age, dt, now }: Moment): void {
  const push = same(step.from, step.to) ? 0 : Math.sin(Math.min(1, age / 0.7) * Math.PI) * 0.22
  body.stand(step.from)
  body.look.position.copy(body.ahead(push))
  body.look.position.y += push * 0.3
  body.look.rotation.x = -push * 0.8
  body.spin(push * 30, dt)
  body.sag(MathUtils.smoothstep(age, 0.4, 1.1))
  if (!now(0.5)) return
  play('whoops')
  body.puffs.burst(body.above(0, 0.7), 12, 1, 0.4, SMOKE, 1.2)
}

/** The plan is over, but there is ice left. */
function lookAround({ body, step, age, now }: Moment): void {
  if (now(0)) play('pop')
  body.stand(step.to)
  body.head.rotation.y = Math.sin(age * 5) * 0.9
}

/** It jumps for joy and spins around. */
function celebrate({ body, step, age, dt }: Moment): void {
  const t = Math.min(1, age / 1.2)
  body.stand(step.to)
  body.look.position.y += Math.abs(Math.sin(t * Math.PI * 3)) * 0.4 * (1 - t * 0.5)
  body.look.rotation.y += MathUtils.smoothstep(t, 0, 1) * Math.PI * 2
  body.spin(16 * (1 - t), dt)
}
