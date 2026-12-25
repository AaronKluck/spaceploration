import { Group, MathUtils, Mesh, PerspectiveCamera, Raycaster, Scene, Vector3 } from 'three'
import type { PlaceId } from '../content/places'
import { light } from '../world/paint'
import { planet } from '../world/planets'
import { sceneIn } from '../world/sky'

const SIZE = 2.2
/** Far enough to bring things near a pole to the middle, without flipping over it. */
const STEEPEST = 1.4
const DRIFT = 0.06

/** A world he can turn with his finger, with buttons and marks stuck to its surface. */
export class Globe {
  readonly scene: Scene
  readonly camera = new PerspectiveCamera(34, 1, 0.1, 200)
  /** While he is looking for something, the globe only moves when he moves it. */
  still = false
  /** Makes room for the card beside the globe. */
  aside = false

  private readonly ball: Mesh
  private readonly turning = new Group()
  private readonly pins: { node: HTMLElement; at: Vector3 }[] = []
  private yaw: number
  private pitch = 0.1
  private yawSpeed = 0
  private aim: { yaw: number; pitch: number } | null = null
  private room = 0

  constructor(id: PlaceId, face: number) {
    this.scene = sceneIn('space', 90).scene
    light(this.scene, 6)
    this.ball = planet(id).ball
    this.turning.add(this.ball)
    this.turning.scale.setScalar(SIZE)
    this.scene.add(this.turning)
    this.yaw = MathUtils.degToRad(-90 - face)
  }

  /** The direction from the world's center to the spot in the middle of the picture. */
  get middle(): Vector3 {
    return this.ball.worldToLocal(this.camera.position.clone()).normalize()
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

  drag(dx: number, dy: number): void {
    this.aim = null
    this.yaw += dx * 0.006
    this.pitch = MathUtils.clamp(this.pitch + dy * 0.006, -STEEPEST, STEEPEST)
    // A flick keeps it spinning, but not while he is aiming.
    this.yawSpeed = this.still ? 0 : dx * 0.25
  }

  /** Brings a spot to the middle, the short way round. */
  turnTo(at: Vector3): void {
    const turn = Math.atan2(at.z, at.x) - Math.PI / 2
    const near = this.yaw + MathUtils.euclideanModulo(turn - this.yaw + Math.PI, Math.PI * 2) - Math.PI
    const pitch = Math.asin(at.y / at.length())
    this.aim = { yaw: near, pitch: MathUtils.clamp(pitch, -STEEPEST, STEEPEST) }
  }

  /** Brings the spot he tapped to the middle. */
  turnToTap(ray: Raycaster): void {
    const [hit] = ray.intersectObject(this.ball, false)
    if (hit) this.turnTo(this.ball.worldToLocal(hit.point.clone()))
  }

  /** Spins like a top, for a silly ending. */
  whirl(): void {
    this.aim = null
    this.yawSpeed = 16
  }

  update(dt: number): void {
    this.turn(dt)
    this.placeCamera(dt)
    this.scene.updateMatrixWorld()
    this.camera.updateMatrixWorld()
    for (const { node, at } of this.pins) this.placePin(node, at)
  }

  private turn(dt: number): void {
    if (this.aim) {
      this.yaw = MathUtils.damp(this.yaw, this.aim.yaw, 4, dt)
      this.pitch = MathUtils.damp(this.pitch, this.aim.pitch, 4, dt)
    } else {
      this.yawSpeed = MathUtils.damp(this.yawSpeed, this.still || this.aside ? 0 : DRIFT, this.still ? 4 : 2.5, dt)
      this.yaw += this.yawSpeed * dt
    }
    this.turning.rotation.set(this.pitch, this.yaw, 0)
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
