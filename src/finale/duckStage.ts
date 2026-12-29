import { DirectionalLight, Group, HemisphereLight, MathUtils, PerspectiveCamera, Scene, Vector3 } from 'three'
import { calm, renderer } from '../core/engine'
import { once } from '../core/once'
import { WarpShip } from '../galaxy/warpShip'
import { reflections } from '../world/sky'
import { CloseHole } from './closeHole'
import { Duck } from './duck'
import { SWAY } from './duckCues'
import { PullPicture } from './pullPicture'

const { clamp, degToRad, lerp, radToDeg } = MathUtils

/** The way in: a bit above the glowing gas. */
const WAY_IN = new Vector3(0, Math.sin(0.25), Math.cos(0.25))
/** Where the duck falls, a bit to the side of that, so that we see it go. */
const DUCK_WAY = new Vector3(0.05, Math.sin(0.25) - 0.018, Math.cos(0.25)).normalize()
const DUCK_SIZE = 0.3
/** Where its camera is, from the middle of the duck. */
const LENS = new Vector3(0, 1.22, 0.445)
const INTO_LENS = new Vector3(0, 1.22, 0.55)
const HOLE = new Vector3()
/** How far ahead of us the duck is while it gets pulled. */
const BESIDE_US = -4

/** The black hole, the ship, and the ducks. It puts them where a part of the story wants them. */
export class DuckStage {
  readonly scene = new Scene()
  readonly camera = new PerspectiveCamera(50, 1, 0.01, 100)
  readonly hole = new CloseHole(-9)
  readonly ship = new WarpShip()
  /** The one that we see fall, the one that carries the camera, and the one that gets pulled long. */
  readonly duck = new Duck()
  readonly film = new Group()
  readonly noodle = new Duck()
  readonly pulls = new PullPicture()
  private readonly spot = new Vector3()

  constructor() {
    this.scene.environment = once('reflect-space', () => reflections(renderer, 'space'))
    this.scene.environmentIntensity = 0.5
    this.ship.group.rotation.y = 0.45
    this.ship.group.scale.setScalar(0.17)
    // We look over its bill, from where its camera is.
    const bill = new Duck(false).group
    bill.position.set(0, -1.24, -0.36)
    this.film.add(bill)
    this.film.scale.setScalar(0.5)
    this.pulls.group.position.z = BESIDE_US
    // These all move with the camera.
    this.camera.add(...this.lights(), this.ship.group, this.film, this.noodle.group, this.pulls.group)
    this.scene.add(this.camera, this.hole.mesh, this.duck.group, new HemisphereLight('#b8c4ff', '#ff9a50', 0.7))
  }

  private lights(): (DirectionalLight | DirectionalLight['target'])[] {
    const key = new DirectionalLight('#fff0d8', 2.6)
    key.position.set(-3, 5, 6)
    const gas = new DirectionalLight('#ff8a3c', 1.8)
    gas.position.set(3, -3, -3)
    return [key, key.target, gas, gas.target]
  }

  /** Puts the camera at this distance. It looks at the hole, or higher by some degrees. */
  look(r: number, fov: number, higher = 0): void {
    this.camera.position.copy(WAY_IN).multiplyScalar(r)
    this.camera.lookAt(HOLE)
    this.camera.rotateX(degToRad(higher))
    // A tall screen shows more above and below, so that enough fits across.
    const tall = clamp(1 / this.camera.aspect, 1, 1.6)
    this.camera.fov = 2 * radToDeg(Math.atan(Math.tan(degToRad(fov / 2)) * tall))
    this.camera.updateProjectionMatrix()
  }

  /** `turn` goes from the hole to the lens, and `into` from where we are into the lens. */
  lookIntoLens(turn: number, into: number): void {
    const { group } = this.duck
    this.camera.lookAt(group.localToWorld(this.spot.copy(LENS)).multiplyScalar(turn))
    this.camera.position.lerp(group.localToWorld(this.spot.copy(INTO_LENS)), into)
  }

  /** `away` is 1 at the start, when the ship is still farther ahead. */
  placeShip(away = 0): void {
    const wide = Math.min(1, this.camera.aspect)
    this.ship.group.position.set(-0.62 * wide * (1 - away * 0.4), -0.34 - (1 - wide) * 0.25, -2 - away * 1.5)
  }

  /** `light` is how much of its light still reaches us. At `out` 0 it is still in the ship. */
  placeDuck(r: number, light: number, out = 1): void {
    const { group } = this.duck
    group.position.copy(DUCK_WAY).multiplyScalar(r)
    group.lookAt(this.camera.position)
    if (out < 1) group.position.lerp(this.ship.group.getWorldPosition(this.spot), 1 - out)
    group.scale.setScalar(DUCK_SIZE * lerp(0.1, 1, out))
    this.duck.light(light)
  }

  /** The bill of the duck that carries the camera, at the bottom of the picture. */
  placeFilm(t: number): void {
    const rock = calm.matches ? 0 : Math.sin(t * 1.3)
    this.film.rotation.set(degToRad(this.camera.fov / 2 - 50 + rock), Math.PI, rock * 0.05, 'YXZ')
  }

  /** `long` is how far it is pulled. It fills the picture, and at `gone` 1 it has slid out at the bottom. */
  placeNoodle(long: number, gone: number, t: number): void {
    const small = 1 / (1 + long * 0.34)
    const { group } = this.noodle
    this.noodle.stretch(long, t * 2.6)
    group.scale.setScalar(0.92 * small)
    group.position.set(0, 1.15 * (1 - small) - 5 * gone, BESIDE_US)
    group.rotation.y = -0.5 + Math.sin(t * SWAY) * 0.25
  }

  /** Call this when everything is in its place. */
  update(dt: number, warp: number): void {
    this.ship.update(dt, warp)
    this.camera.updateMatrixWorld()
    this.hole.update(dt, this.camera)
  }
}
