import { Group, MathUtils, Scene, Vector3 } from 'three'
import { play, rumble } from '../core/sound'
import { Debris, Flame, Puffs } from '../world/effects'
import { parachute } from '../world/props'
import { CloseSun } from './closeSun'
import { PAD_HEIGHT } from './launchSite'
import { QuietPad } from './quietPad'
import { openSail, openWings, type PlacedPart, type RocketModel } from './rocketModel'
import { isGentle, type Design, type OutcomeKind } from './rules'

const BOOM_COLORS = ['#ff5a0a', '#ff8a1a', '#ffc21f', '#ffe9a8', '#ff6a12', '#75707c']
const BOOSTERS_DROP_AT = 2.4
const FIRST_STAGE_DROPS_AT = 3.6
const STAGE_GAP = 1.2
/** How long each climb lasts. An ion engine that starts too low gives up soon after its boosters drop. */
const FLIGHT_ENDS_AT: Partial<Record<OutcomeKind, number>> = { ok: 6.6, short: 5.4, ionStuck: 5.4, sailStuck: 5.4, fusionStuck: 5.4, tooWeak: 3.4, spaceOnly: 3.4 }
/** High enough for a black sky. Ion engines only start here. */
const SPACE_HEIGHT = 60
/** Long enough to watch the glow and hear about it. */
const ION_SECONDS = 6
/** An ion engine in the dark stops after this long. */
const DIM_SECONDS = 3.2
const HOT_SECONDS = 3.8
const WINGS_OPEN_IN = 1.6
/** How long one ion engine glows before the next one takes over. */
const NEXT_ION_IN = 3

/** Plays one launch, from the engines lighting to however it ends. */
export class Launch {
  /** It went wrong, and it is time to say why. */
  failed = false
  /** The show is over: put the rocket back on the pad. */
  over = false
  /** It made it to space. */
  away = false
  /** An ion engine is running, up in space. */
  ionInSpace = false
  /** Sunlight pushes an open sail, up in space. */
  sailInSpace = false
  /** It is a fusion engine, and it is running up in space. */
  fusionInSpace = false
  shake = 0
  /** How much farther back than usual the camera should stay. */
  farther = 4

  private time = 0
  private overAt = 0
  private lean = 0
  private speed = 0
  private smokeClock = 0
  private nextStageAt = FIRST_STAGE_DROPS_AT
  private flightEndsAt: number
  private wingsOpen = 0
  private boostersOn: boolean
  /** Coming down gently on a parachute. */
  private gliding = false
  private flames: Flame[] = []
  private cabin: Group | null = null
  private quietPad: QuietPad | null = null
  private sun: CloseSun | null = null
  private readonly drift = new Vector3()
  private readonly debris = new Debris(7, PAD_HEIGHT)

  constructor(
    private readonly scene: Scene,
    private readonly rocket: Group,
    private readonly model: RocketModel,
    private readonly design: Design,
    private readonly outcome: OutcomeKind,
    private readonly puffs: Puffs,
  ) {
    this.boostersOn = design.left || design.right
    this.flightEndsAt = FLIGHT_ENDS_AT[outcome] ?? Infinity
    if (this.neverLifted && !this.boostersOn) this.stayOnPad()
    if (outcome === 'noEngine') this.fizzle('thunk')
    else if (outcome === 'noFuel' || outcome === 'noOxygen') this.fizzle('puff')
    else this.lightEngines()
  }

  update(dt: number): void {
    this.time += dt
    this.shake = Math.max(0, this.shake - dt * 1.4)
    if (this.failed) this.settle(dt)
    else this.burn(dt)
    this.debris.update(dt)
  }

  /** How tall the part that is still flying is. */
  get height(): number {
    return this.model.height - this.bottom
  }

  private get bottom(): number {
    return this.lowest?.y ?? 0
  }

  private get lowest(): PlacedPart | undefined {
    return this.model.parts.find((p) => p.slot.at === 'stack' && this.attached(p))
  }

  /** Where the camera should look. */
  focus(out: Vector3): Vector3 {
    const middle = this.bottom + Math.max(2.6, this.height) / 2
    if (this.cabin) return out.set(this.cabin.position.x * 0.8, Math.max(2, this.cabin.position.y), 0)
    return out.set(this.rocket.position.x * 0.8, this.rocket.position.y + middle, 0)
  }

  clear(): void {
    this.power(0)
    this.debris.clear()
    this.cabin?.removeFromParent()
    this.quietPad?.group.removeFromParent()
    this.sun?.clear()
  }

  private burn(dt: number): void {
    this.power(1)
    switch (this.outcome) {
      case 'hotSeat':
        this.shake = 0.25
        if (this.time > 1) this.explode()
        break
      case 'tooHeavy':
        this.strain(dt)
        break
      case 'tooWeak':
      case 'spaceOnly':
        if (this.quietPad) this.whisper(this.quietPad, dt)
        else this.climb(dt)
        break
      case 'lopsided':
        this.lean = (this.design.left ? 1 : -1) * Math.min(Math.PI * 2 + 2.75, 0.55 * this.time ** 1.9)
        this.tumble(dt)
        break
      case 'wobbly':
        this.lean =
          this.time < 2.2 ? Math.sin(this.time * 5) * 0.14 * this.time ** 1.5 : MathUtils.damp(this.lean, 2.75, 2.6, dt)
        this.tumble(dt)
        break
      default:
        this.climb(dt)
    }
  }

  private fizzle(sound: 'thunk' | 'puff'): void {
    play(sound)
    if (sound === 'puff') this.puffs.burst(new Vector3(0, PAD_HEIGHT + 0.2, 0.4), 14, 1.6, 0.6, ['#c3c8d6', '#ffffff'])
    this.fail(2.4)
  }

  private strain(dt: number): void {
    this.shake = 0.3
    this.smoke(dt, 1)
    if (this.time > 2.6) this.fail(2.4)
  }

  private stayOnPad(): void {
    this.farther = 0
    this.quietPad = new QuietPad(this.model.height)
    this.scene.add(this.quietPad.group)
  }

  private whisper(pad: QuietPad, dt: number): void {
    pad.update(dt)
    if (pad.birdLanded) this.fail(5)
  }

  /** Steers off course until it hits the ground. */
  private tumble(dt: number): void {
    const { position } = this.rocket
    this.speed = Math.min(8, 3.6 * this.time)
    this.rocket.rotation.z = -this.lean
    position.x += Math.sin(this.lean) * this.speed * dt
    position.y = Math.max(PAD_HEIGHT, position.y + Math.cos(this.lean) * this.speed * dt)
    this.smoke(dt, 0.6)
    const nose = position.y + Math.cos(this.lean) * this.model.height
    if (this.time > 1.5 && Math.min(nose, position.y) < PAD_HEIGHT + 0.4) this.explode()
  }

  private climb(dt: number): void {
    this.speed += 3.4 * dt
    this.rocket.position.y += this.speed * dt
    this.smoke(dt, this.rocket.position.y < 12 ? 1 : 0.4)
    if (this.boostersOn && this.time > BOOSTERS_DROP_AT) this.dropBoosters()
    if (this.time > this.nextStageAt) this.dropStage()
    if (this.outcome === 'tooHot') this.meetSun(dt)
    if (this.ionInSpace || this.sailInSpace || this.fusionInSpace || this.away || this.sun) this.cruise(dt)
    if (this.time < this.flightEndsAt || this.gentleComesNext) return
    if (this.outcome === 'ok') this.away = true
    else this.fallShort()
  }

  /** Nothing out in space shows how fast it goes, so it slows down to let the camera keep it in the middle. */
  private cruise(dt: number): void {
    this.speed = MathUtils.damp(this.speed, 4, 3, dt)
    this.wingsOpen = Math.min(1, this.wingsOpen + dt / WINGS_OPEN_IN)
    openWings(this.model.group, MathUtils.smoothstep(this.wingsOpen, 0, 1))
    if (this.sailInSpace) openSail(this.model.group, MathUtils.smoothstep(this.wingsOpen, 0, 1))
  }

  private meetSun(dt: number): void {
    if (!this.sun && this.rocket.position.y > SPACE_HEIGHT) {
      this.sun = new CloseSun(this.scene, this.height, this.puffs)
      this.flightEndsAt = this.time + HOT_SECONDS
    }
    this.sun?.update(dt, new Vector3(0, this.bottom, 0).add(this.rocket.position))
  }

  // ---------- Engines ----------

  private lightEngines(): void {
    for (const f of this.flames) f.group.removeFromParent()
    this.flames = []
    if (this.lowest?.kind === 'engine') this.addFlame(0, this.bottom, 1)
    if (this.lowest?.kind === 'ionEngine' && !this.boostersOn) this.lightIon()
    if (this.lowest?.kind === 'lightSail' && this.rocket.position.y > SPACE_HEIGHT) this.setSail()
    if (this.lowest?.kind === 'fusionEngine' && !this.boostersOn) this.lightFusion()
    if (this.boostersOn && this.design.left) this.addFlame(-0.63, 0, 0.55)
    if (this.boostersOn && this.design.right) this.addFlame(0.63, 0, 0.55)
  }

  private lightIon(): void {
    this.addFlame(0, this.bottom, 1, 'ion')
    play('hum')
    this.ionInSpace = this.rocket.position.y > SPACE_HEIGHT
    if (!this.ionInSpace) return
    this.farther = this.design.wings ? 3 : 1
    this.nextStageAt = this.time + NEXT_ION_IN
    this.flightEndsAt = this.time + (this.asleep ? DIM_SECONDS : ION_SECONDS)
  }

  private setSail(): void {
    play('hum')
    this.sailInSpace = true
    this.wingsOpen = 0
    this.farther = 6
    this.nextStageAt = this.time + NEXT_ION_IN
    this.flightEndsAt = this.time + ION_SECONDS
  }

  private lightFusion(): void {
    this.addFlame(0, this.bottom, 1, 'fusion')
    play('hum')
    this.fusionInSpace = this.rocket.position.y > SPACE_HEIGHT
    if (!this.fusionInSpace) return
    this.farther = 3
    this.nextStageAt = this.time + NEXT_ION_IN
    this.flightEndsAt = this.time + ION_SECONDS
  }

  private addFlame(x: number, y: number, size: number, kind: Flame['kind'] = 'fire'): void {
    const flame = new Flame(size, kind)
    flame.group.position.set(x, y + 0.06, 0)
    this.model.group.add(flame.group)
    this.flames.push(flame)
  }

  private power(level: number): void {
    for (const f of this.flames) f.power(level * this.electricity)
    rumble(this.onFire ? level * 0.6 : 0)
  }

  /** The ion engine does not get enough electricity. */
  get asleep(): boolean {
    return this.outcome === 'tooDim' || this.outcome === 'tooDark'
  }

  /** With too little of it, an ion engine blinks and fades away. */
  private get electricity(): number {
    if (!this.ionInSpace || !this.asleep) return 1
    const left = Math.max(0, (this.flightEndsAt - this.time) / DIM_SECONDS - 0.25)
    return left * (Math.sin(this.time * 17) > -0.3 ? 1 : 0.2)
  }

  private get onFire(): boolean {
    return this.flames.some((f) => f.kind === 'fire')
  }

  private smoke(dt: number, amount: number): void {
    if (!this.onFire) return
    this.smokeClock += dt * amount
    if (this.smokeClock < 0.035) return
    this.smokeClock = 0
    const low = this.rocket.position.y < 1.5
    const at = new Vector3(0, -0.7, 0).applyQuaternion(this.rocket.quaternion).add(this.rocket.position)
    if (low) at.y = PAD_HEIGHT
    const spread = low ? 3.4 : 0.5
    const velocity = new Vector3((Math.random() - 0.5) * spread, low ? 0.5 : -1, (Math.random() - 0.5) * spread)
    this.puffs.add(at, velocity, 0.5 + Math.random() * 0.5, low ? 1.5 : 1.8)
  }

  // ---------- Coming apart, on purpose or not ----------

  private attached(part: PlacedPart): boolean {
    return part.group.parent === this.model.group
  }

  /** The lowest splitter still on the rocket. */
  private get splitter(): PlacedPart | undefined {
    return this.model.parts.find((p) => p.kind === 'separator' && this.attached(p))
  }

  /** The rocket has an engine for space, but nothing carries it there. */
  private get neverLifted(): boolean {
    return this.outcome === 'tooWeak' || this.outcome === 'spaceOnly'
  }

  /** The next stage has an engine or a sail for space that will work, so it is worth waiting for space. */
  private get gentleComesNext(): boolean {
    const { splitter, model } = this
    if (!splitter || this.neverLifted) return false
    return isGentle(model.parts[model.parts.indexOf(splitter) + 1]?.kind)
  }

  private drop(part: PlacedPart, sideways: number): void {
    this.scene.attach(part.group)
    this.debris.add(part.group, new Vector3(sideways, this.speed * 0.75, -0.6), 1.6)
  }

  private dropBoosters(): void {
    this.boostersOn = false
    for (const p of this.model.parts) {
      if (p.slot.at === 'left') this.drop(p, -2.2)
      if (p.slot.at === 'right') this.drop(p, 2.2)
    }
    play('pop')
    this.lightEngines()
  }

  private dropStage(): void {
    const splitter = this.splitter
    if (!splitter || (this.gentleComesNext && this.rocket.position.y < SPACE_HEIGHT)) return
    this.nextStageAt += STAGE_GAP
    for (const p of this.model.parts) {
      const below = p.slot.at === 'fins' || (p.slot.at === 'stack' && p.y <= splitter.y)
      if (below && this.attached(p)) this.drop(p, 0.5)
    }
    play('pop')
    this.lightEngines()
  }

  private explode(): void {
    play('boom')
    this.shake = 1
    const middle = new Vector3(0, this.model.height / 2, 0).applyMatrix4(this.model.group.matrixWorld)
    this.puffs.burst(middle, 70, 7, 1.5, BOOM_COLORS, 1.5)
    for (const p of this.model.parts) {
      this.scene.attach(p.group)
      if (p.kind === 'cabin') this.rescue(p.group)
      else this.debris.add(p.group, new Vector3().randomDirection().multiplyScalar(5).add(new Vector3(0, 5, 1.5)), 7)
    }
    this.fail(4.2)
  }

  /** Nobody gets hurt: the cabin always pops a parachute. */
  private rescue(cabin: Group): void {
    this.cabin = new Group()
    this.cabin.position.copy(cabin.position)
    cabin.position.set(0, 0, 0)
    cabin.rotation.set(0, 0, 0)
    const canopy = parachute()
    canopy.position.y = 1.15
    this.cabin.add(cabin, canopy)
    this.scene.add(this.cabin)
    this.drift.set(0.4, 5, 0.6)
  }

  private fallShort(): void {
    this.gliding = true
    play('puff')
    const canopy = parachute()
    canopy.position.y = this.model.height - 0.05
    this.model.group.add(canopy)
    this.fail(4.2)
  }

  // ---------- Afterwards ----------

  private fail(showFor: number): void {
    this.power(0)
    this.failed = true
    this.overAt = this.time + showFor
  }

  private settle(dt: number): void {
    if (this.quietPad) {
      this.power(1)
      this.quietPad.update(dt)
    } else if (this.cabin) {
      this.drift.y = MathUtils.damp(this.drift.y, -1.5, 1.6, dt)
      this.cabin.position.addScaledVector(this.drift, dt)
      this.cabin.position.y = Math.max(PAD_HEIGHT, this.cabin.position.y)
    } else if (this.gliding) {
      this.speed = MathUtils.damp(this.speed, -3, 1.3, dt)
      this.rocket.position.y += this.speed * dt
      this.rocket.rotation.z = Math.sin(this.time * 1.6) * 0.12
    }
    if (this.time > this.overAt) this.over = true
  }
}
