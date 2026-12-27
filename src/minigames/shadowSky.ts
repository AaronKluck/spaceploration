import { MathUtils, Vector3, type PerspectiveCamera } from 'three'
import { TwoSuns, type SunPlan } from '../galaxy/twoSuns'
import { farBy } from './shadowCamera'
import { sunCloud } from './shadowModels'

/** Behind everything else, and how far down a sun is gone. */
const [FAR, DOWN] = [112, 24]
/** How much of the sky's colors he sees at once. */
const ZOOM = 5
/** Where a sun is on a wide and on a tall screen, from -1 to 1, and its radius as a part of the shorter side. */
const SUNS = {
  gold: { wide: [-0.84, 0.66], tall: [-0.68, 0.66], size: 0.3, cover: 0.27 },
  red: { wide: [0.78, 0.7], tall: [0.76, 0.66], size: 0.17, cover: 0.17 },
}
const NAMES = ['gold', 'red'] as const

/** The two suns on both sides of the walls, so that he sees which one shines on which, and the clouds that hide them. */
export class ShadowSky {
  private readonly plan: { gold: SunPlan; red: SunPlan; down: number } = { gold: { at: [0, 0, -FAR], size: 1, light: [-7, 5, 7] }, red: { at: [0, 0, -FAR], size: 1, light: [7, 5, 7] }, down: DOWN }
  readonly suns = new TwoSuns(this.plan)
  private readonly clouds = { gold: sunCloud(), red: sunCloud() }
  isCloudy = false
  /** From 0, clear, to 1. */
  private cloudy = 0
  private readonly spot = new Vector3()

  constructor() {
    this.suns.scene.add(this.clouds.gold, this.clouds.red)
  }

  get isNight(): boolean {
    return this.suns.night > 0.75
  }

  /** Whether there are any shadows. */
  get isLit(): boolean {
    return this.cloudy < 0.5 && !this.isNight
  }

  /** How strong the shadows are, from 0 to 1. */
  get shine(): number {
    return (1 - this.cloudy) * (1 - this.suns.night)
  }

  place(camera: PerspectiveCamera, isTall: boolean): void {
    const by = farBy(camera)
    this.suns.seenFrom(camera.position, FAR * by * 1.15, ZOOM)
    this.plan.down = DOWN * by
    const unit = FAR * by * Math.tan((camera.fov * Math.PI) / 360) * Math.min(1, camera.aspect)
    for (const name of NAMES) {
      const { wide, tall, size, cover } = SUNS[name]
      const [x, y] = isTall ? tall : wide
      this.plan[name].at = this.spot.set(x, y, 0.5).unproject(camera).sub(camera.position).setLength(FAR * by).add(camera.position).toArray()
      this.suns[name].scale.setScalar(unit * size)
      this.clouds[name].scale.set(unit * cover * 6, unit * cover * 3.6, 1)
    }
  }

  update(dt: number, camera: PerspectiveCamera): void {
    this.suns.update(dt)
    this.cloudy = MathUtils.damp(this.cloudy, this.isCloudy ? 1 : 0, 4, dt)
    for (const name of NAMES) {
      this.suns.lights[name].intensity *= 1 - this.cloudy * 0.6
      const { position } = this.clouds[name]
      // A little closer to us than its sun. It drifts off to the side.
      position.copy(this.suns[name].position).sub(camera.position).multiplyScalar(0.9).add(camera.position)
      position.x += (name === 'gold' ? -1 : 1) * (1 - this.cloudy) * 14
      this.clouds[name].visible = this.cloudy > 0.02
    }
  }
}
