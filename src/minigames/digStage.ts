import { Color, Group, IcosahedronGeometry, MathUtils, Mesh, MeshPhysicalMaterial, Object3D, Plane, Scene, Vector3, type Raycaster } from 'three'
import type { Treasure, World } from '../content/place'
import { paint } from '../world/paint'
import { COLS, lights, ROWS, type Board, type Cell } from './digBoard'
import { crack, lightPanel, makeBlock, panelShape, peek } from './digBlocks'
import { LAVA_FRONT } from './digExtras'
import { TOP } from './digScenery'
import { creep } from './digSpecials'

/** Just in front of a block, and inside a hole. */
const ON_BLOCK = 0.6
const IN_HOLE = -0.3
/** Lights lie on the lava, and gems swim in it with their front out. */
const LIGHTS_ON_LAVA = LAVA_FRONT + 0.05
const GEMS_IN_LAVA = LAVA_FRONT - 0.05
/** The front of the blocks. */
const FRONT = new Plane(new Vector3(0, 0, 1), -0.47)
/** How quickly blocks move to a new place, in blocks per second. */
const FALL = 7
/** Where his lamp does not reach. */
const PITCH_DARK = '#0b0912'

/** Where a square is in the scene. */
export const placeOf = (c: Cell): Vector3 => new Vector3(c.col - (COLS - 1) / 2, TOP - 0.5 - c.row, 0)

/** Shows the board: blocks, lights and found treasure. It knows nothing about the rules. */
export class DigStage {
  private readonly all = new Group()
  private readonly blocks = new Map<Cell, Group>()
  private readonly inHoles = new Map<Cell, Group>()
  private readonly gemShape = new IcosahedronGeometry(0.36, 0)
  private readonly gemMaterial: MeshPhysicalMaterial
  private readonly panels = new Map<Cell, Mesh>()
  private readonly creeps = new Map<Cell, Mesh>()
  /** Closed blocks that show the treasure inside. */
  private readonly peeks = new Map<Cell, Mesh>()
  private clock = 0
  /** A block came or went since the last update. */
  private changed = true
  /** True while the shadows of the blocks are changing. */
  moving = true

  constructor(
    scene: Scene,
    private readonly world: World,
    private readonly treasure: Treasure,
    private board: Board,
  ) {
    this.gemMaterial = new MeshPhysicalMaterial({ color: treasure.color, emissive: treasure.glow, emissiveIntensity: 0.55, roughness: 0.1, clearcoat: 1, flatShading: true })
    scene.add(this.all)
    this.lay(board)
    this.rehearse()
  }

  /** Draws one treasure out of sight, so the game does not stutter when he finds the first one. */
  private rehearse(): void {
    const gem = new Mesh(this.gemShape, this.gemMaterial)
    gem.position.y = -50
    gem.frustumCulled = false
    gem.onAfterRender = () => gem.removeFromParent()
    this.all.add(gem)
  }

  /** Starts over with a new board. The blocks pop up out of nothing if `grow` is true. */
  lay(board: Board, grow = false): void {
    this.all.clear()
    this.blocks.clear()
    this.inHoles.clear()
    this.peeks.clear()
    this.panels.clear()
    this.creeps.clear()
    this.board = board
    for (const c of board.flat()) this.fill(c).userData.grown = grow ? 0 : 1
    this.refresh()
  }

  /** Shows what changed on the board: lights that count something else now, light and dark, and holes that get smaller. */
  refresh(): void {
    for (const [cell, panel] of this.panels) {
      panel.geometry = panelShape(lights(this.board, cell), this.treasure.clue)
      panel.visible = !cell.dim
    }
    for (const [cell, block] of this.blocks) this.shade(cell, block)
    for (const [cell, inside] of this.inHoles) this.showCreep(cell, inside)
  }

  private shade(cell: Cell, block: Group): void {
    const body = block.children[0] as Mesh
    body.userData.light ??= body.material
    body.material = cell.dim ? paint(PITCH_DARK, 'rock') : body.userData.light
  }

  private showCreep(cell: Cell, inside: Group): void {
    if (cell.kind !== 'ooze' || cell.treasure) return
    this.creeps.get(cell)?.removeFromParent()
    const ice = creep(cell.left, this.world.layers[cell.row])
    if (!ice) return
    this.creeps.set(cell, ice)
    inside.add(ice)
  }

  private fill(cell: Cell): Group {
    const block = makeBlock(cell, this.world.layers[cell.row])
    block.position.copy(placeOf(cell))
    if (cell.scanned) block.add(this.panel(cell, ON_BLOCK))
    this.blocks.set(cell, block)
    this.all.add(block)
    this.changed = true
    return block
  }

  /** Dirt fell back into a hole, or ice closed it. */
  refill(cell: Cell): void {
    this.inHoles.get(cell)?.removeFromParent()
    this.inHoles.delete(cell)
    this.fill(cell).userData.grown = 0
  }

  /** Takes a block away, and shows what is in the hole. Returns the color of the block. */
  clear(cell: Cell): Color {
    const color = this.colorOf(cell)
    const block = this.blocks.get(cell)!
    block.removeFromParent()
    this.blocks.delete(cell)
    this.peeks.delete(cell)
    const inside = new Group().add(cell.treasure ? new Mesh(this.gemShape, this.gemMaterial) : this.panel(cell, IN_HOLE))
    inside.position.copy(block.position)
    inside.userData.age = 0
    this.inHoles.set(cell, inside)
    this.all.add(inside)
    this.changed = true
    return color
  }

  /** True if its block is still there. */
  isClosed(cell: Cell): boolean {
    return this.blocks.has(cell)
  }

  private panel(cell: Cell, z: number): Mesh {
    const panel = lightPanel(lights(this.board, cell), this.treasure.clue)
    panel.position.z = z
    this.panels.set(cell, panel)
    return panel
  }

  colorOf(cell: Cell): Color {
    return ((this.blocks.get(cell)!.children[0] as Mesh).material as MeshPhysicalMaterial).color
  }

  crack(cell: Cell): void {
    this.blocks.get(cell)?.add(crack())
    this.wiggle([cell], 0.25)
  }

  /** Shows the treasure inside a block that is still closed. */
  glow(cell: Cell): void {
    const window = peek(this.treasure.clue)
    window.position.z = ON_BLOCK
    this.peeks.set(cell, window)
    this.blocks.get(cell)!.add(window)
  }

  /** The closed blocks that show their treasure. */
  get glowing(): Cell[] {
    return [...this.peeks.keys()]
  }

  wiggle(cells: Cell[], strength: number): void {
    for (const c of cells) {
      const block = this.blocks.get(c)
      if (block && !c.sunk) block.userData.wiggle = strength
    }
  }

  /** The square a tap landed on, if any. */
  tapped(ray: Raycaster): Cell | undefined {
    let node: Object3D | null = ray.intersectObjects([...this.blocks.values()], true)[0]?.object ?? null
    while (node && !node.userData.cell) node = node.parent
    return node?.userData.cell as Cell | undefined
  }

  /** The column a tap landed in, even if it is dug out there. */
  columnAt(ray: Raycaster): number | undefined {
    const at = ray.ray.intersectPlane(FRONT, new Vector3())
    if (!at || at.y > TOP || at.y < TOP - ROWS) return undefined
    const col = Math.round(at.x + (COLS - 1) / 2)
    return col >= 0 && col < COLS ? col : undefined
  }

  /** `pulse` says how fast a block should throb. 0 is not at all. */
  update(dt: number, pulse: (c: Cell) => number): void {
    this.clock += dt
    this.moving = this.changed
    this.changed = false
    for (const [cell, block] of this.blocks) if (this.moveBlock(cell, block, pulse(cell), dt)) this.moving = true
    for (const [cell, inside] of this.inHoles) {
      goHome(cell, inside, dt)
      if (cell.treasure) this.spinGem(inside, dt)
    }
    this.floatOnLava(dt)
    for (const window of this.peeks.values()) window.scale.setScalar(1 + Math.sin(this.clock * 5) * 0.08)
  }

  /** The lava covers the blocks, but lights and gems float up, so he can still see and count them. */
  private floatOnLava(dt: number): void {
    for (const [cell, panel] of this.panels) if (cell.sunk) floatTo(LIGHTS_ON_LAVA, panel, dt)
    for (const [cell, inside] of this.inHoles) if (cell.sunk && cell.treasure) floatTo(GEMS_IN_LAVA, inside, dt)
  }

  /** Returns true if the block is moving. */
  private moveBlock(cell: Cell, block: Group, pulse: number, dt: number): boolean {
    const isGoing = goHome(cell, block, dt)
    const { wiggle = 0, grown = 1 } = block.userData as { wiggle?: number; grown?: number }
    block.rotation.z = Math.sin(wiggle * 50) * wiggle * 0.25
    block.userData.wiggle = Math.max(0, wiggle - dt)
    block.userData.grown = Math.min(1, grown + dt * 4)
    block.scale.setScalar(block.userData.grown * (1 + Math.sin(this.clock * pulse) * 0.07))
    return isGoing || wiggle > 0 || grown < 1 || pulse > 0
  }

  private spinGem(gem: Group, dt: number): void {
    gem.userData.age += dt
    gem.rotation.y += dt * 1.5
    gem.scale.setScalar(MathUtils.smoothstep(gem.userData.age, 0, 0.3) * (1 + Math.sin(gem.userData.age * 3) * 0.05))
  }
}

const floatTo = (z: number, { position }: Object3D, dt: number): void => {
  position.z = MathUtils.damp(position.z, z, 3, dt)
}

/** Moves something to where its square is now. Whoever leaves on one side comes back on the other. Returns true while it moves. */
function goHome(cell: Cell, thing: Object3D, dt: number): boolean {
  const { x, y } = placeOf(cell)
  const at = thing.position
  if (Math.abs(x - at.x) > COLS / 2) at.x = x + Math.sign(x)
  if (at.x === x && at.y === y) return false
  at.x += MathUtils.clamp(x - at.x, -FALL * dt, FALL * dt)
  at.y += MathUtils.clamp(y - at.y, -FALL * dt, FALL * dt)
  return true
}
