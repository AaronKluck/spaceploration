import { Color, InstancedMesh, Matrix4, PlaneGeometry, Quaternion, Vector3 } from 'three'
import { many, showMany, turned, type Bend } from './foldBend'
import { tileMaterial } from './foldModels'
import { cellsOf, flips, isCovered, isLow, type Cell } from './foldRules'

const [ACROSS, UPWARD] = [new Vector3(1, 0, 0), new Vector3(0, 1, 0)]
const FULL_SIZE = new Vector3(1, 1, 1)
const COLOR = { still: new Color('#5a49c9'), lifted: new Color('#a58cff'), covered: new Color('#3f8fd0') }
const MOST = 36

/** The squares of the sheet. The part that flips is pale, and what it would cover is blue. */
export class FoldTiles {
  readonly mesh = many(new InstancedMesh(new PlaneGeometry(0.95, 0.95), tileMaterial(), MOST))

  constructor() {
    this.mesh.renderOrder = 1
  }

  draw(bend: Bend): void {
    const cells = cellsOf(bend.sheet)
    cells.forEach((cell, i) => {
      this.mesh.setMatrixAt(i, new Matrix4().compose(turned(bend, cell), turnOf(bend, cell), FULL_SIZE))
      this.mesh.setColorAt(i, colorOf(bend, cell))
    })
    showMany(this.mesh, cells.length)
  }
}

function turnOf({ sheet, crease, angle }: Bend, cell: Cell): Quaternion {
  const turn = new Quaternion()
  if (!crease || !flips(sheet, crease, cell)) return turn
  return turn.setFromAxisAngle(crease.along === 'col' ? UPWARD : ACROSS, isLow(sheet, crease) ? angle : -angle)
}

function colorOf({ sheet, crease }: Bend, cell: Cell): Color {
  if (!crease) return COLOR.still
  if (flips(sheet, crease, cell)) return COLOR.lifted
  return isCovered(sheet, crease, cell) ? COLOR.covered : COLOR.still
}
