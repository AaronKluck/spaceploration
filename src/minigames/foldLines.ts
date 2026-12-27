import { Color, Group, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, Quaternion, SphereGeometry, Vector3 } from 'three'
import { many, showMany, type Bend } from './foldBend'
import { creasesOf, sameCrease, type Crease, type Sheet } from './foldRules'

const COLOR = { plain: new Color('#4fd3ea'), bright: new Color('#ffd23e') }
const FLAT = new Quaternion()
const MOST = 10
/** How far outside the sheet the knobs are. */
const OUT = 0.38

/** A line between every two rows of squares, each with a round knob that is easy to press. */
export class FoldLines {
  readonly group = new Group()
  /** The line to start with, for when he needs help. It pulses until he picks one. */
  hint?: Crease
  private readonly lines = many(new InstancedMesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }), MOST))
  private readonly knobs = many(new InstancedMesh(new SphereGeometry(0.17, 20, 14), new MeshBasicMaterial({ toneMapped: false }), MOST))

  constructor() {
    this.lines.renderOrder = 2
    this.group.add(this.lines, this.knobs)
  }

  draw({ sheet, crease }: Bend, clock: number): void {
    const pulse = Math.sin(clock * 6)
    const creases = creasesOf(sheet)
    creases.forEach((one, i) => {
      const isHint = !crease && !!this.hint && sameCrease(one, this.hint)
      const isBright = isHint || (!!crease && sameCrease(one, crease))
      const grow = isHint ? pulse : 0
      this.lines.setMatrixAt(i, lineAt(sheet, one, isBright ? 0.09 + grow * 0.05 : 0.03))
      this.knobs.setMatrixAt(i, knobAt(sheet, one, isBright ? 1.35 + grow * 0.35 : 1))
      for (const mesh of [this.lines, this.knobs]) mesh.setColorAt(i, isBright ? COLOR.bright : COLOR.plain)
    })
    for (const mesh of [this.lines, this.knobs]) showMany(mesh, creases.length)
  }
}

function lineAt({ left, right, top, bottom }: Sheet, { along, at }: Crease, thick: number): Matrix4 {
  const isCol = along === 'col'
  const middle = isCol ? new Vector3(at, -(top + bottom) / 2, 0.03) : new Vector3((left + right) / 2, -at, 0.03)
  return new Matrix4().compose(middle, FLAT, isCol ? new Vector3(thick, bottom - top, 1) : new Vector3(right - left, thick, 1))
}

function knobAt({ left, top }: Sheet, { along, at }: Crease, size: number): Matrix4 {
  const spot = along === 'col' ? new Vector3(at, OUT - top, 0.05) : new Vector3(left - OUT, -at, 0.05)
  return new Matrix4().compose(spot, FLAT, new Vector3(size, size, size))
}
