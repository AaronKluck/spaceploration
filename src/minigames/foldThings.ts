import { Group, MathUtils, type Object3D } from 'three'
import { FLOAT, turned, type Bend } from './foldBend'
import { holeModel, starModel } from './foldModels'
import { sameCell, type Cell, type Sheet } from './foldRules'

/** The stars and the black holes on the sheet. */
export class FoldThings {
  readonly group = new Group()
  private stars: { cell: Cell; body: Object3D; size: number }[] = []
  private holes: { cell: Cell; body: Object3D }[] = []
  private swallowed: Cell[] = []

  /** Stars that came together are bigger. */
  lay({ stars, holes }: Sheet): void {
    this.swallowed = []
    this.stars = stars.map((cell) => ({ cell, body: starModel(cell.color), size: 1 + 0.32 * Math.log2(cell.count) }))
    this.holes = holes.map((cell) => ({ cell, body: holeModel() }))
    for (const { body, size } of this.stars) body.scale.setScalar(size)
    this.group.clear()
    for (const { body } of [...this.stars, ...this.holes]) this.group.add(body)
  }

  /** Stars in these squares spin away into the dark. */
  swallow(cells: Cell[]): void {
    this.swallowed = cells
  }

  draw(bend: Bend, clock: number, dt: number): void {
    for (const { cell, body } of this.holes) {
      body.position.copy(turned(bend, cell, FLOAT - 0.08))
      body.children[1].rotation.z -= dt * 2.4
    }
    for (const { cell, body, size } of this.stars) {
      body.position.copy(turned(bend, cell, FLOAT))
      if (this.swallowed.some((s) => sameCell(s, cell))) spinAway(body, dt)
      else twinkle(body, size, clock + cell.col, dt)
    }
  }
}

function spinAway(body: Object3D, dt: number): void {
  body.rotation.z += dt * 14
  body.scale.setScalar(Math.max(0.001, body.scale.x - dt * 1.8))
}

function twinkle(body: Object3D, size: number, clock: number, dt: number): void {
  body.rotation.y = Math.sin(clock * 1.6) * 0.35
  body.scale.setScalar(MathUtils.damp(body.scale.x, size * (1 + 0.05 * Math.sin(clock * 3)), 10, dt))
}
