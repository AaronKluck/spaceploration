import { Group, IcosahedronGeometry, MathUtils, Mesh, MeshPhysicalMaterial, Object3D, Scene, Vector3, type Material, type Raycaster } from 'three'
import type { Treasure, World } from '../content/place'
import { COLS, lights, type Board, type Cell } from './digBoard'
import { crack, lightPanel, makeBlock } from './digBlocks'
import { TOP } from './digScenery'

/** Just in front of a block, and inside a hole. */
const ON_BLOCK = 0.6
const IN_HOLE = -0.3

/** Where a square is in the scene. */
export const placeOf = (c: Cell): Vector3 => new Vector3(c.col - (COLS - 1) / 2, TOP - 0.5 - c.row, 0)

/** Shows the board: blocks, lights and found treasure. It knows nothing about the rules. */
export class DigStage {
  private readonly all = new Group()
  private readonly blocks = new Map<Cell, Group>()
  private readonly inHoles = new Map<Cell, Group>()
  private readonly gemShape = new IcosahedronGeometry(0.36, 0)
  private readonly gemMaterial: MeshPhysicalMaterial
  private clock = 0

  constructor(
    scene: Scene,
    private readonly world: World,
    private readonly treasure: Treasure,
    private board: Board,
  ) {
    this.gemMaterial = new MeshPhysicalMaterial({ color: treasure.color, emissive: treasure.glow, emissiveIntensity: 0.55, roughness: 0.1, clearcoat: 1, flatShading: true })
    scene.add(this.all)
    this.lay(board)
  }

  /** Starts over with a new board. */
  lay(board: Board): void {
    this.all.clear()
    this.blocks.clear()
    this.inHoles.clear()
    this.board = board
    board.flat().forEach((c) => this.fill(c))
  }

  private fill(cell: Cell): Group {
    const block = makeBlock(cell, this.world.layers[cell.row])
    block.position.copy(placeOf(cell))
    if (cell.scanned) block.add(this.panel(cell, ON_BLOCK))
    this.blocks.set(cell, block)
    this.all.add(block)
    return block
  }

  /** Dirt fell back into a hole. */
  refill(cell: Cell): void {
    this.inHoles.get(cell)?.removeFromParent()
    this.inHoles.delete(cell)
    this.fill(cell).userData.grown = 0
  }

  /** Takes a block away, and shows what is in the hole. Returns what the block was made of. */
  clear(cell: Cell): Material {
    const material = this.rockOf(cell)
    this.blocks.get(cell)!.removeFromParent()
    this.blocks.delete(cell)
    const inside = new Group().add(cell.treasure ? new Mesh(this.gemShape, this.gemMaterial) : this.panel(cell, IN_HOLE))
    inside.position.copy(placeOf(cell))
    inside.userData.age = 0
    this.inHoles.set(cell, inside)
    this.all.add(inside)
    return material
  }

  private panel(cell: Cell, z: number): Mesh {
    const panel = lightPanel(lights(this.board, cell), this.treasure.clue)
    panel.position.z = z
    return panel
  }

  rockOf(cell: Cell): Material {
    return (this.blocks.get(cell)!.children[0] as Mesh).material as Material
  }

  crack(cell: Cell): void {
    this.blocks.get(cell)?.add(crack())
    this.wiggle([cell], 0.25)
  }

  wiggle(cells: Cell[], strength: number): void {
    for (const c of cells) {
      const block = this.blocks.get(c)
      if (block) block.userData.wiggle = strength
    }
  }

  /** The square a tap landed on, if any. */
  tapped(ray: Raycaster): Cell | undefined {
    let node: Object3D | null = ray.intersectObjects([...this.blocks.values()], true)[0]?.object ?? null
    while (node && !node.userData.cell) node = node.parent
    return node?.userData.cell as Cell | undefined
  }

  /** `pulse` says how fast a block should throb. 0 is not at all. */
  update(dt: number, pulse: (c: Cell) => number): void {
    this.clock += dt
    for (const [cell, block] of this.blocks) this.moveBlock(block, pulse(cell), dt)
    for (const [cell, inside] of this.inHoles) if (cell.treasure) this.spinGem(inside, dt)
  }

  private moveBlock(block: Group, pulse: number, dt: number): void {
    const { wiggle = 0, grown = 1 } = block.userData as { wiggle?: number; grown?: number }
    block.rotation.z = Math.sin(wiggle * 50) * wiggle * 0.25
    block.userData.wiggle = Math.max(0, wiggle - dt)
    block.userData.grown = Math.min(1, grown + dt * 4)
    block.scale.setScalar(block.userData.grown * (1 + Math.sin(this.clock * pulse) * 0.07))
  }

  private spinGem(gem: Group, dt: number): void {
    gem.userData.age += dt
    gem.rotation.y += dt * 1.5
    gem.scale.setScalar(MathUtils.smoothstep(gem.userData.age, 0, 0.3) * (1 + Math.sin(gem.userData.age * 3) * 0.05))
  }
}
