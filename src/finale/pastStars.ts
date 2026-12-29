import { Group, MathUtils, type Object3D, type PerspectiveCamera, type Scene } from 'three'
import type { StopId } from '../content/stops'
import { stops } from '../content/stops'
import { calm } from '../core/engine'
import { quality } from '../core/quality'
import { distanceFor, namePin, Pins } from '../galaxy/pins'
import { star, thingModel, type Model } from '../galaxy/star'
import { ON_THE_PAGE } from '../galaxy/starsPage'
import { Streaks } from '../galaxy/warp'
import { WarpShip } from '../galaxy/warpShip'
import { light } from '../world/paint'
import { planet } from '../world/planets'
import { sceneIn, type Sky } from '../world/sky'
import { ON_THE_WAY, ONE_STAR } from './homeCues'

const { clamp, lerp, smoothstep } = MathUtils

/** How much bigger the stars are than on the page of stars. Not to scale, but the giant is the biggest. */
const BIGGER: Partial<Record<StopId, number>> = { betelgeuse: 2.5, trappist1: 2.4, alphaCentauri: 1.6 }
const BEHIND = -5

/** The warp ship flies past the stars where he has been, and then to our Sun and to Earth. */
export class PastStars {
  readonly scene: Scene
  readonly ship = new WarpShip()
  readonly pins = new Pins()
  private readonly sky: Sky
  private readonly streaks = new Streaks(quality.light ? 130 : 240)
  private readonly stars = ON_THE_WAY.map((id) => starsOf(id))
  private readonly sun = planet('sun', true).group
  private readonly earth = planet('earth', true)

  constructor(private readonly camera: PerspectiveCamera) {
    const { scene, sky } = sceneIn('space', 90)
    this.scene = scene
    this.sky = sky
    light(scene, 6)
    this.ship.group.scale.setScalar(0.62)
    scene.add(this.ship.group, this.streaks.mesh, this.sun, this.earth.group, ...this.stars)
    this.sun.visible = this.earth.group.visible = false
    this.stars.forEach((group, i) => {
      const { name } = stops[ON_THE_WAY[i]]
      this.pins.add(group, 1.15 * (BIGGER[ON_THE_WAY[i]] ?? 2) * 0.62, namePin(name, () => undefined, name))
    })
  }

  /** One star after another: it comes quickly, stays for a moment, and is gone. Returns how fast the ship is, from 0 to 1. */
  past(t: number, dt: number): number {
    const at = Math.min(ON_THE_WAY.length - 1, Math.floor(t / ONE_STAR))
    const s = (t / ONE_STAR - at) * 2 - 1
    this.stars.forEach((group, i) => {
      group.visible = i === at
      // The others wait far away, so that their names are gone, too.
      group.position.set(i === at ? this.beside() - this.outside(BEHIND) * (0.1 * s + 0.9 * s ** 5) : 999, this.above(), BEHIND)
      for (const one of group.children as Model[]) one.update?.(dt, 0)
      group.children[0].rotation.y += dt * 0.1
    })
    this.pins.update(this.camera)
    const speed = 0.12 + 0.88 * smoothstep(Math.abs(s), 0.25, 0.9)
    this.fly(dt, speed)
    return speed
  }

  /** Our Sun comes closer, and then Earth. */
  arrive(t: number, dt: number): number {
    for (const group of this.stars) group.visible = false
    this.pins.root.hidden = true
    this.sun.visible = this.earth.group.visible = true
    const isTall = this.camera.aspect < 1
    const near = 1 - (1 - clamp(t / 3.4, 0, 1)) ** 3
    // Earth is lit from the upper left, so the Sun is there in the end.
    this.sun.position.set(lerp(this.outside(-16), -this.outside(-16) * (isTall ? 0.42 : 0.55), near), lerp(1, isTall ? 5.4 : 3.1, near), -16)
    this.sun.scale.setScalar(lerp(0.1, 1.5, near))
    this.sun.children[0].rotation.y += dt * 0.05
    const close = 1 - (1 - clamp((t - 3.6) / 5, 0, 1)) ** 3
    this.earth.group.position.set(lerp(this.outside(-7) + 3, isTall ? 0.9 : 2.6, close), isTall ? 1.4 : 0.55, lerp(-14, -3.6, close))
    this.earth.group.scale.setScalar(1.55)
    this.earth.ball.rotation.y += dt * 0.12
    const speed = 1 - smoothstep(t, 0, 1.6)
    this.fly(dt, speed)
    return speed
  }

  private fly(dt: number, speed: number): void {
    const isTall = this.camera.aspect < 1
    this.camera.fov = 36
    this.camera.rotation.set(0, 0, 0)
    this.camera.position.set(0, 0, distanceFor(this.camera, 5.4, 5.6))
    this.camera.updateProjectionMatrix()
    this.camera.updateMatrixWorld()
    const lean = calm.matches ? 0 : 0.35 * speed
    this.ship.group.position.set((isTall ? -0.35 : -1.7) + lean, isTall ? -1.2 : -0.55, 0)
    this.ship.update(dt, 0.3 + 0.7 * speed)
    this.streaks.update(dt, calm.matches ? speed * 0.12 : speed)
    if (!calm.matches) this.sky.mesh.rotation.y += dt * 0.2 * speed
  }

  /** Where a star is in the middle of its time: not behind the ship, so that its name stays free. */
  private above(): number {
    return this.camera.aspect < 1 ? 2.1 : 0.95
  }

  private beside(): number {
    return this.camera.aspect < 1 ? 0 : 1.1
  }

  /** This far to the side, even something big is out of the picture. */
  private outside(z: number): number {
    return Math.tan(MathUtils.degToRad(18)) * (this.camera.position.z - z) * this.camera.aspect + 4.6
  }

  dispose(): void {
    this.streaks.mesh.dispose()
  }
}

function starsOf(id: StopId): Group {
  const group = new Group()
  if (id === 'crab') {
    const cloud = thingModel({ kind: 'star', colors: ['#7a1c10', '#e0632a', '#7fd8c0'], model: 'cloud' })
    cloud.scale.setScalar(1.75)
    const pulsar = thingModel({ kind: 'star', colors: ['#7fb8ff', '#cfe6ff', '#ffffff'], model: 'pulsar' })
    pulsar.scale.setScalar(0.2)
    return group.add(cloud, pulsar)
  }
  for (const { at, size, colors } of ON_THE_PAGE.find((entry) => entry.id === id)!.stars) {
    const one = star(colors)
    const big = BIGGER[id] ?? 2
    one.position.set(at[0] * big, at[1] * big, 0)
    one.scale.setScalar(size * big)
    group.add(one)
  }
  if (id === 'trappist1') group.add(...sevenPlanets())
  return group
}

/** Nobody has seen them, so they are only gray balls. */
const sevenPlanets = (): Object3D[] =>
  Array.from({ length: 7 }, (_, i) => {
    const one = thingModel({ kind: 'unseen' })
    const [far, turn] = [0.95 + i * 0.2, 2.6 - i * 0.95]
    one.position.set(Math.cos(turn) * far, Math.sin(turn) * far * 0.38, Math.sin(turn) * -far * 0.6)
    one.scale.setScalar(0.1 + (i % 3) * 0.015)
    return one
  })
