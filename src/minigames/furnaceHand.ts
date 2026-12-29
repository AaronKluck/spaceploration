import { CanvasTexture, Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, type Vector3 } from 'three'
import { once } from '../core/once'
import type { Piece } from './furnaceBoard'
import { ghostOf } from './furnaceModels'

/** Seconds: it comes, presses, drags, lets go, and is gone before it starts over. */
const [PRESS, DRAG, DROP, OVER] = [0.7, 1, 2.1, 2.9]

/** A hand that shows a move, again and again, until he does it himself. */
export class FurnaceHand {
  readonly group = new Group()
  private readonly hand = new Mesh(new PlaneGeometry(1.5, 1.5).translate(0.2, -0.62, 0), handPaint())
  private piece = new Group()
  private way?: [from: Vector3, to: Vector3]
  private time = 0

  constructor() {
    this.hand.renderOrder = 12
    this.group.add(this.hand, this.piece)
    this.group.visible = false
  }

  show(piece: Piece, from: Vector3, to: Vector3): void {
    this.way = [from, to]
    this.time = 0
    this.piece.removeFromParent()
    this.piece = ghostOf(piece)
    this.group.add(this.piece)
  }

  hide(): void {
    this.way = undefined
    this.group.visible = false
  }

  update(dt: number): void {
    if (!this.way) return
    this.group.visible = true
    this.time = (this.time + dt) % OVER
    const { time, hand, piece } = this
    this.group.position.lerpVectors(...this.way, MathUtils.smoothstep(time, DRAG, DROP)).setZ(1.9)
    hand.scale.setScalar(1.15 - 0.2 * MathUtils.smoothstep(time, PRESS * 0.6, PRESS) + 0.2 * MathUtils.smoothstep(time, DROP, DROP + 0.2))
    hand.material.opacity = MathUtils.smoothstep(time, 0, 0.3) * (1 - MathUtils.smoothstep(time, OVER - 0.4, OVER))
    piece.visible = time > PRESS && time < DROP + 0.25
  }
}

/** Its fingertip is a bit above and to the left of the middle. */
const handPaint = (): MeshBasicMaterial =>
  once('furnace-hand', () => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const c = canvas.getContext('2d')!
    c.scale(256 / 100, 256 / 100)
    const shape = new Path2D('M36 12c5 0 8 3 8 8v26c1-4 13-4 14 2 2-4 12-3 13 3 3-3 11-1 11 5v18c0 13-8 20-20 20h-8c-8 0-13-3-17-9L20 63c-3-5 3-11 8-7V20c0-5 3-8 8-8z')
    c.fillStyle = '#ffffff'
    c.strokeStyle = '#2b1d57'
    c.lineWidth = 5
    c.lineJoin = 'round'
    c.fill(shape)
    c.stroke(shape)
    return new MeshBasicMaterial({ map: new CanvasTexture(canvas), transparent: true, depthTest: false, depthWrite: false, toneMapped: false })
  })
