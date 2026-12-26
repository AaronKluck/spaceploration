import { Group, MathUtils, Mesh, PerspectiveCamera, Raycaster, Scene, Vector3 } from 'three'
import type { PlaceId } from '../content/places'
import { light } from '../world/paint'
import { planet } from '../world/planets'
import { plutoMoonAt } from '../world/pluto/moons'
import { sceneIn } from '../world/sky'
import type { Veil } from '../world/veil'
import { latLon } from '../world/worlds'
import { Turn } from './turn'

const SIZE = 2.2
/** How long radar takes to look all the way across. */
const RADAR_SECONDS = 1.4

/** The moons of Pluto, far behind it. A tall screen has room for them above and below. */
function moonsBehind(): Group[] {
  const isWide = innerWidth > innerHeight
  const at = (x: number, y: number) => (isWide ? new Vector3(x, y, -12) : new Vector3(y * 0.62, x * 0.72, -12))
  return [
    plutoMoonAt('charon', at(8.6, 3.1), 1.15),
    plutoMoonAt('styx', at(6.9, 5), 0.2),
    plutoMoonAt('nix', at(-8.8, -3.4), 0.34),
    plutoMoonAt('kerberos', at(-6.8, 4.2), 0.2),
    plutoMoonAt('hydra', at(9.6, -3), 0.34),
  ]
}

/** A world he can turn with his finger, with buttons and marks stuck to its surface. */
export class Globe {
  readonly scene: Scene
  readonly camera = new PerspectiveCamera(34, 1, 0.1, 200)
  /** While he is looking for something, the globe only moves when he moves it. */
  still = false
  /** Makes room for the card beside the globe. */
  aside = false
  /** Looks through clouds that hide the ground. */
  radar = false

  private readonly ball: Mesh
  private readonly veil?: Veil
  private cleared = 0
  private readonly turning = new Group()
  private readonly pins: { node: HTMLElement; at: Vector3 }[] = []
  private readonly turn: Turn
  private room = 0

  constructor(id: PlaceId, face: number) {
    this.scene = sceneIn('space', 90).scene
    light(this.scene, 6)
    const { ball, veil } = planet(id)
    this.ball = ball
    this.veil = veil
    this.turning.add(this.ball)
    this.turning.scale.setScalar(SIZE)
    this.scene.add(this.turning)
    if (id === 'pluto') this.scene.add(...moonsBehind())
    this.turn = new Turn(latLon(0, face))
  }

  /** The direction from the world's center to the spot in the middle of the picture. */
  get middle(): Vector3 {
    return this.turn.middle
  }

  get hasClouds(): boolean {
    return !!this.veil
  }

  /** Clouds are in the way right now. */
  get isHidden(): boolean {
    return this.hasClouds && !this.radar
  }

  /** How big the globe looks, in pixels from its middle to its edge. */
  get pixels(): number {
    const away = Math.sqrt(this.camera.position.lengthSq() - SIZE ** 2)
    return (SIZE / away / Math.tan(MathUtils.degToRad(this.camera.fov / 2))) * (innerHeight / 2)
  }

  /** Sticks a button or mark to the surface. */
  pin(node: HTMLElement, at: Vector3): void {
    this.pins.push({ node, at: at.clone().multiplyScalar(1.06) })
  }

  unpin(node: HTMLElement): void {
    node.remove()
    this.pins.splice(this.pins.findIndex((p) => p.node === node), 1)
  }

  hold(down: boolean): void {
    this.turn.held = down
  }

  drag(dx: number, dy: number): void {
    // A flick keeps it spinning, but not while he is aiming.
    this.turn.drag(dx, dy, !this.still)
  }

  turnTo(at: Vector3): void {
    this.turn.toward(at)
  }

  /** Brings the spot he tapped to the middle. */
  turnToTap(ray: Raycaster): void {
    const [hit] = ray.intersectObject(this.ball, false)
    if (hit) this.turnTo(this.ball.worldToLocal(hit.point.clone()))
  }

  whirl(): void {
    this.turn.whirl()
  }

  update(dt: number): void {
    this.turn.update(dt, !this.still && !this.aside)
    this.turning.quaternion.copy(this.turn.now)
    this.scan(dt)
    this.placeCamera(dt)
    this.scene.updateMatrixWorld()
    this.camera.updateMatrixWorld()
    for (const { node, at } of this.pins) this.placePin(node, at)
  }

  private scan(dt: number): void {
    this.cleared = MathUtils.clamp(this.cleared + (this.radar ? dt : -dt) / RADAR_SECONDS, 0, 1)
    this.veil?.clear(this.cleared)
  }

  private placeCamera(dt: number): void {
    const { camera } = this
    const wide = camera.aspect > 1
    camera.position.set(0, 0, Math.max(9.6, 5.6 / (2 * Math.tan(MathUtils.degToRad(17)) * camera.aspect)))
    camera.lookAt(0, 0, 0)
    this.room = MathUtils.damp(this.room, this.aside ? 1 : 0, 5, dt)
    const [x, y] = wide ? [innerWidth * 0.12, 0] : [0, innerHeight * 0.17]
    camera.setViewOffset(innerWidth, innerHeight, x * this.room, y * this.room, innerWidth, innerHeight)
  }

  private placePin(node: HTMLElement, at: Vector3): void {
    const p = this.turning.localToWorld(at.clone())
    const facing = p.clone().normalize().dot(this.camera.position.clone().sub(p).normalize())
    p.project(this.camera)
    node.classList.toggle('gone', facing < 0.12)
    node.style.transform = `translate(${((p.x + 1) / 2) * innerWidth}px, ${((1 - p.y) / 2) * innerHeight}px)`
  }
}
