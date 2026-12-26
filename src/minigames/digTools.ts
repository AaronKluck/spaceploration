import type { Scene } from 'three'
import { el } from '../core/dom'
import { play } from '../core/sound'
import { ROWS, strip, type Board, type Cell } from './digBoard'
import { placeOf } from './digStage'
import { TOOL_MODELS, type ToolModel } from './digToolModels'
import { TOOLS, type ToolKind } from './digToolRules'

/** A tool on its way down. */
interface Job {
  kind: ToolKind
  cells: Cell[]
  model: ToolModel
  /** How many rows down it is. */
  depth: number
}

interface Actions {
  /** He pressed a button, and now he has to say where. */
  aim: () => void
  /** The tool reached a block. */
  reach: (kind: ToolKind, cell: Cell) => void
  done: (kind: ToolKind, cells: Cell[]) => void
}

/** The tool buttons, and the tool that is at work. */
export class DigTools {
  readonly ui: HTMLElement
  private readonly buttons = new Map<ToolKind, HTMLButtonElement>()
  private readonly ready = new Set<ToolKind>()
  /** He pressed its button, and the next tap says where to use it. */
  private picked: ToolKind | null = null
  private job: Job | null = null

  constructor(
    readonly kinds: ToolKind[],
    private readonly scene: Scene,
    private readonly actions: Actions,
  ) {
    for (const kind of kinds) this.buttons.set(kind, this.button(kind))
    this.ui = el('div', { class: 'dig-helpers' }, ...this.buttons.values())
    this.giveBack()
  }

  private button(kind: ToolKind): HTMLButtonElement {
    const { name, prize } = TOOLS[kind]
    return el('button', { class: 'dig-helper', label: name, 'data-reward': prize, onclick: () => this.press(kind) }, el('i'))
  }

  /** He gets every tool again when he starts over. */
  giveBack(): void {
    for (const kind of this.kinds) {
      this.ready.add(kind)
      this.nudge(kind, false)
    }
    this.pick(null)
  }

  has(kind: ToolKind): boolean {
    return this.ready.has(kind)
  }

  get aiming(): boolean {
    return this.picked !== null
  }

  get working(): boolean {
    return this.job !== null
  }

  /** Pressing it again puts the tool away. */
  private press(kind: ToolKind): void {
    if (this.working) return
    play('tap')
    this.nudge(kind, false)
    this.pick(this.picked === kind ? null : kind)
    if (this.aiming) this.actions.aim()
  }

  private pick(kind: ToolKind | null): void {
    this.picked = kind
    this.showButtons()
  }

  private showButtons(): void {
    for (const [kind, button] of this.buttons) {
      button.disabled = !this.ready.has(kind)
      button.setAttribute('aria-pressed', String(kind === this.picked))
    }
  }

  /** Makes a button bounce until he presses it. */
  nudge(kind: ToolKind, on = true): void {
    this.buttons.get(kind)?.classList.toggle('nudge', on)
  }

  /** Sends the picked tool down at this column. */
  use(board: Board, col: number): void {
    const kind = this.picked!
    const cells = strip(board, col, TOOLS[kind].width)
    this.job = { kind, cells, model: TOOL_MODELS[kind](), depth: 0 }
    this.moveModel(this.job)
    this.scene.add(this.job.model.shape)
    this.ready.delete(kind)
    this.nudge(kind, false)
    this.pick(null)
  }

  update(dt: number): void {
    if (!this.job) return
    const { kind, cells, depth } = this.job
    this.job.depth += dt * TOOLS[kind].speed
    for (const c of cells) if (c.row >= depth && c.row < this.job.depth) this.actions.reach(kind, c)
    this.moveModel(this.job)
    if (this.job.depth < ROWS + this.job.model.tall) return
    this.job.model.shape.removeFromParent()
    this.job = null
    this.actions.done(kind, cells)
  }

  /** The middle of its strip, with its bottom edge as deep as it got. */
  private moveModel({ cells, model, depth }: Job): void {
    const [first, last] = [cells[0], cells[cells.length - 1]].map(placeOf)
    model.shape.position.set((first.x + last.x) / 2, first.y + 0.5 - depth, 0)
  }
}
