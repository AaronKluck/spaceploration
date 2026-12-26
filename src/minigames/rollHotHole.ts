import { Color, Group, MathUtils, Mesh, MeshPhysicalMaterial, Vector3 } from 'three'
import { COLORS } from '../world/paint'
import { coalModel, edgeModel, GLOW, holeModel, rockModel } from './rollModels'

/** Seconds until a rock sits tight in the hole, and until it has cooled down. */
const SINKING = 0.3
const COOLING = 1.8

const HOT = new Color(GLOW.hot)
const COLD = new Color(COLORS.steel).multiplyScalar(0.35)

/** A hole full of glowing coals. A rock that drops in is squeezed flat, glows, and cools down to a stone lid. */
export class HotHole extends Group {
  private readonly fire = coalModel()
  private readonly rim = edgeModel(GLOW.hot)
  private readonly lid = rockModel()
  private readonly iron = ownPaint(this.rim)
  private readonly stone = ownPaint(this.lid)
  /** Seconds since a rock dropped in, or nothing while it is open. */
  private closed: number | undefined
  private clock = 0

  constructor(at: Vector3) {
    super()
    this.position.copy(at)
    this.stone.emissive.copy(HOT)
    this.add(holeModel(), this.fire, this.rim, this.lid)
    this.open()
  }

  open(): void {
    this.closed = undefined
    this.fire.visible = true
    this.lid.visible = false
    this.glow(1)
  }

  close(): void {
    this.closed = 0
    this.fire.visible = false
    this.lid.visible = true
    this.update(0)
  }

  update(dt: number): void {
    this.clock += dt
    if (this.closed === undefined) return void this.scale.setScalar(1 + Math.sin(this.clock * 5 + this.position.x) * 0.04)
    this.closed += dt
    this.scale.setScalar(1)
    this.sink(MathUtils.smoothstep(this.closed, 0, SINKING))
    this.glow(1 - MathUtils.smoothstep(this.closed, SINKING, COOLING))
  }

  /** From a loose rock in the middle of the wheel (0) to a flat lid in the hole (1). */
  private sink(far: number): void {
    this.lid.position.z = MathUtils.lerp(-this.position.z, 0.02, far)
    const wide = MathUtils.lerp(1, 1.32, far)
    this.lid.scale.set(wide, wide, MathUtils.lerp(1, 0.45, far))
  }

  private glow(heat: number): void {
    this.iron.color.lerpColors(COLD, HOT, heat)
    this.iron.emissive.copy(HOT).multiplyScalar(heat)
    this.stone.emissiveIntensity = heat * 0.9
  }
}

/** Every hole cools down on its own, so it cannot share its paint. */
function ownPaint(mesh: Mesh): MeshPhysicalMaterial {
  const own = (mesh.material as MeshPhysicalMaterial).clone()
  mesh.material = own
  return own
}
