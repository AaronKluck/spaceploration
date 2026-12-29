import { Group, MathUtils, Mesh, MeshBasicMaterial, PerspectiveCamera, TorusGeometry, Vector3, type Object3D, type Raycaster } from 'three'
import type { PaintedPlanet, Stop, Thing } from '../content/stops'
import { el } from '../core/dom'
import { calm } from '../core/engine'
import { Puffs } from '../world/effects'
import { light } from '../world/paint'
import { sceneIn } from '../world/sky'
import { paintedPlanet, type Painted } from './paintedPlanets'
import { crabSky } from './crabSky'
import { distanceFor, Pins, type Pin } from './pins'
import { thingModel, type Model } from './star'
import { WarpShip } from './warpShip'
import { Zap } from './zap'

/** How much of a circle around a star we see: 1 is from above, and 0 is from the side. */
const TIPPED = 0.42
/** How long painted planets feel it. */
const FLARE_SECONDS = 5
const FLARE = ['#fff3c4', '#ffc24a', '#ff6a2a']
/** Painted planets are bigger, so that he can see what is on them. */
const PAINTED_SIZE = 1.6

interface Shown {
  thing: Thing
  /** Holds the real model, and the painted one once he has imagined it. */
  holder: Group
  real: Model
  painted?: Painted
  pin: Pin
  angle: number
}

/** The stars and planets at a stop: the way people know them, or the way the warp ship paints them. */
export class StarSystem {
  readonly scene = sceneIn('space', 90).scene
  readonly camera = new PerspectiveCamera(36, 1, 0.1, 200)
  readonly pins = new Pins()
  readonly ship = new WarpShip()
  /** A photo covers the left side, so what he looks at moves over, to between the photo and the card. */
  hasPhoto = false
  private readonly shown: Shown[]
  private readonly orbits: { ring: Object3D; star: Group }[]
  private readonly puffs = new Puffs(110)
  private readonly zap = new Zap()
  private isPainted = false
  /** Seconds until the flare is over. */
  private flare = 0
  private at?: Shown
  private zapper?: Shown
  private readonly target = new Vector3()
  private distance = 0

  constructor(
    private readonly stop: Stop,
    look: (thing: Thing) => void,
  ) {
    if (stop.sky) this.scene.clear().add(crabSky(90))
    light(this.scene, 8)
    this.shown = stop.things.map((thing, i) => {
      const real = thingModel(thing.look)
      const holder = new Group().add(real)
      holder.userData.thing = thing
      holder.scale.setScalar(thing.size)
      const spot = el('button', { class: 'spot', label: thing.name, onclick: () => look(thing) }, el('span', { class: 'plus' }))
      return { thing, holder, real, pin: this.pins.add(holder, thing.size, spot), angle: 0.6 + i * 1.9 }
    })
    this.orbits = this.shown.flatMap(({ thing: { around } }) => (around ? [{ ring: orbitRing(around.far), star: this.find(around.id).holder }] : []))
    this.ship.group.visible = false
    this.scene.add(...this.shown.map(({ holder }) => holder), ...this.orbits.map(({ ring }) => ring), this.puffs.mesh, this.zap.mesh, this.ship.group)
  }

  /** Flips between what is real and what the ship painted. The stars stay the way they are. */
  paint(isPainted: boolean): void {
    this.isPainted = isPainted
    this.ship.group.visible = isPainted
    for (const one of this.shown) {
      const planet = this.paintedAs(one.thing)
      one.pin.button.hidden = isPainted && !planet
      if (!planet) continue
      if (isPainted && !one.painted) one.holder.add((one.painted = paintedPlanet(planet.look)).group)
      one.real.visible = !isPainted
      if (one.painted) one.painted.group.visible = isPainted
      one.pin.size = one.thing.size * (isPainted ? PAINTED_SIZE : 1)
      one.holder.scale.setScalar(one.pin.size)
      one.holder.rotation.y = 0
    }
  }

  /** Marks the spots: which ones he has finished, and which one is open. */
  mark(isFound: (thing: Thing) => boolean, open?: Thing): void {
    this.at = this.shown.find(({ thing }) => thing === open)
    for (const { thing, pin } of this.shown) {
      pin.button.classList.toggle('found', isFound(thing))
      pin.button.classList.toggle('open', thing === open)
    }
  }

  thingAt(ray: Raycaster): Thing | undefined {
    const hits = ray.intersectObjects(this.shown.filter(({ pin }) => !pin.button.hidden).map(({ holder }) => holder), true)
    let node: Object3D | null = hits.find(({ object }) => object.visible && object.parent?.visible)?.object ?? null
    while (node && !node.userData.thing) node = node.parent
    return node?.userData.thing
  }

  /** Hot gas shoots off to one side, and everything is over in seconds, as with the real ones. */
  flareUp({ id, size }: Thing, side = new Vector3(-0.75, 0.65, 0.5)): void {
    this.flare = FLARE_SECONDS
    const way = new Vector3()
    for (let i = 0; i < 100; i++) {
      way.copy(side).normalize().add(new Vector3().randomDirection().multiplyScalar(0.55)).normalize()
      const from = this.find(id).holder.position.clone().addScaledVector(way, size * 0.95)
      this.puffs.add(from, way.multiplyScalar(0.3 + Math.random() * 1.1), size * (0.25 + Math.random() * 0.5), 0.8 + Math.random() * 1.8, FLARE[i % FLARE.length])
    }
  }

  /** The star of this planet shoots a flare right at it. */
  flareAt({ id, around }: Thing): void {
    if (!around) return
    const star = this.find(around.id)
    this.flareUp(star.thing, this.find(id).holder.position.clone().sub(star.holder.position))
  }

  /** This planet zaps its star. */
  zapFrom({ id }: Thing): void {
    this.zapper = this.find(id)
    this.zap.start()
  }

  update(dt: number): void {
    const isTall = this.camera.aspect < 1
    this.placeThings(dt, isTall)
    this.flare = Math.max(0, this.flare - dt)
    for (const { real } of this.shown) if (real.visible) real.update?.(dt, Math.min(1, this.flare))
    if (this.isPainted) for (const { painted } of this.shown) painted?.update(dt, Math.min(1, this.flare))
    if (this.zapper) this.zap.update(dt, ...this.gapOf(this.zapper))
    this.puffs.update(dt)
    this.moveCamera(dt, isTall)
    this.ship.update(dt, 0)
    this.camera.updateMatrixWorld()
    this.pins.update(this.camera)
  }

  private find(id: string): Shown {
    return this.shown.find(({ thing }) => thing.id === id)!
  }

  private paintedAs({ id }: Thing): PaintedPlanet | undefined {
    return this.stop.imagined.planets.find((planet) => planet.id === id)
  }

  private placeThings(dt: number, isTall: boolean): void {
    for (const one of this.shown) {
      const [x, y] = isTall ? one.thing.at.tall : one.thing.at.wide
      if (one.thing.around) this.goAround(one, one.thing.around, dt)
      else one.holder.position.set(x, y, 0)
      // Painted planets turn by themselves.
      if (!this.isPainted || !one.painted) one.holder.rotation.y += dt * 0.12
    }
    for (const { ring, star } of this.orbits) ring.position.copy(star.position)
  }

  private goAround(one: Shown, { id, far, seconds }: NonNullable<Thing['around']>, dt: number): void {
    // It waits while he looks at it. A painted one comes to the right of its star first, and a bit behind it, so that he sees its day and its night.
    if (one !== this.at) one.angle += calm.matches ? 0 : (dt / seconds) * Math.PI * 2
    else if (this.isPainted) one.angle = MathUtils.damp(one.angle, Math.PI * 2 * Math.round(one.angle / Math.PI / 2) - this.besideStar(one, id, far), 3, dt)
    const [x, z] = [Math.cos(one.angle), Math.sin(one.angle)]
    one.holder.position.set(x * far, -z * far * TIPPED, z * far * 0.9).add(this.find(id).holder.position)
    if (this.isPainted) one.holder.rotation.y = Math.atan2(z * 0.9, -x)
  }

  /** The angle at which its day side turns toward us as much as it can, without the star in front of it. */
  private besideStar({ pin }: Shown, star: string, far: number): number {
    return Math.acos(Math.min(1, (this.find(star).thing.size + pin.size + 0.15) / far))
  }

  /** From the ground of a planet to the edge of its star. */
  private gapOf({ thing, holder, pin }: Shown): [Vector3, Vector3] {
    const star = this.find(thing.around!.id)
    const way = star.holder.position.clone().sub(holder.position).normalize()
    return [holder.position.clone().addScaledVector(way, pin.size * 0.95), star.holder.position.clone().addScaledVector(way, -star.pin.size * 0.95)]
  }

  private moveCamera(dt: number, isTall: boolean): void {
    const { camera, at, target } = this
    const all = isTall ? distanceFor(camera, 5.6, 13.2) : distanceFor(camera, ...(this.stop.room ?? [14.6, innerHeight < 480 ? 8.6 : 8.2]))
    const close = at && distanceFor(camera, at.pin.size * 5, at.pin.size * 5)
    const goal = close ? MathUtils.clamp(close, this.isPainted ? 2.5 : 5, all) : all
    const tall = 2 * Math.tan(MathUtils.degToRad(camera.fov / 2)) * goal
    const wide = tall * camera.aspect
    const want = at ? at.holder.position.clone() : new Vector3()
    // The card is on the right, or at the bottom of a tall screen.
    if (at) want.add(isTall ? new Vector3(0, -tall * 0.22, 0) : new Vector3(wide * (this.hasPhoto ? -0.04 : 0.17), 0, 0))
    const k = this.distance && !calm.matches ? 1 - Math.exp(-3 * dt) : 1
    this.distance = this.distance ? MathUtils.lerp(this.distance, goal, k) : goal
    target.lerp(want, k)
    camera.position.set(target.x, target.y, target.z + this.distance)
    this.moveShip(want.add(new Vector3(0, 0, goal / 2)), this.shipSpot(wide, tall, isTall), Math.min(tall, wide), k)
  }

  /** `middle` is halfway to us, so the ship is half as big there, and never inside a star. */
  private moveShip(middle: Vector3, [x, y]: [number, number], room: number, k: number): void {
    const { position, scale } = this.ship.group
    position.lerp(middle.add(new Vector3(x / 2, y / 2, 0)), k)
    scale.setScalar(MathUtils.lerp(scale.x, room * 0.025, k))
  }

  /** Where the ship floats, from the middle of the screen: out of the way of everything he can tap. */
  private shipSpot(wide: number, tall: number, isTall: boolean): [number, number] {
    if (!this.at) return this.stop.imagined.ship[isTall ? 'tall' : 'wide']
    return isTall ? [-wide * 0.3, tall * 0.08] : [-wide * 0.36, -tall * 0.34]
  }
}

function orbitRing(far: number): Object3D {
  const ring = new Mesh(new TorusGeometry(far, 0.012, 6, 96), new MeshBasicMaterial({ color: '#8f86c9', transparent: true, opacity: 0.7 }))
  ring.rotation.x = -Math.atan2(0.9, TIPPED)
  ring.scale.y = Math.hypot(0.9, TIPPED)
  return new Group().add(ring)
}
