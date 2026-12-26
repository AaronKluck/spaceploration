import { Color, DynamicDrawUsage, InstancedMesh, Vector3 } from 'three'
import { flips, type Cell, type Crease, type Sheet } from './foldRules'

/** Things float this far in front of the sheet. */
export const FLOAT = 0.22

/** The sheet as he sees it right now: which line he chose, and how far the smaller part has turned around it. */
export interface Bend {
  sheet: Sheet
  crease?: Crease
  /** From 0, flat, to pi, all the way over. */
  angle: number
}

/** The middle of a square, in the board's own space. */
export const placeOf = (cell: Cell, front = 0): Vector3 => new Vector3(cell.col + 0.5, -cell.row - 0.5, front)

/** Where a square is while its part of the sheet turns. */
export function turned({ sheet, crease, angle }: Bend, cell: Cell, front = 0): Vector3 {
  const at = placeOf(cell, front)
  if (!crease || !angle || !flips(sheet, crease, cell)) return at
  const [axis, line] = crease.along === 'col' ? (['x', crease.at] as const) : (['y', -crease.at] as const)
  const far = at[axis] - line
  at[axis] = line + far * Math.cos(angle)
  at.z += Math.abs(far) * Math.sin(angle)
  return at
}

/** Many copies of one shape, each with its own place and color, drawn at once. */
export function many(mesh: InstancedMesh): InstancedMesh {
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  mesh.setColorAt(0, new Color())
  mesh.frustumCulled = false
  mesh.count = 0
  return mesh
}

/** Call this after moving the copies. Only the first `count` show. */
export function showMany(mesh: InstancedMesh, count: number): void {
  mesh.count = count
  mesh.instanceMatrix.needsUpdate = true
  mesh.instanceColor!.needsUpdate = true
}
