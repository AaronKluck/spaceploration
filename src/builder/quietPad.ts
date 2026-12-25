import { CanvasTexture, CircleGeometry, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import { once } from '../core/once'
import { play } from '../core/sound'
import { Bird } from './bird'
import { PAD_HEIGHT } from './launchSite'

const BIRD_COMES_AT = 1

/** Blue light on the pad under an ion engine. */
function blueLight(): Mesh {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const c = canvas.getContext('2d')!
  const fade = c.createRadialGradient(64, 64, 14, 64, 64, 64)
  fade.addColorStop(0, 'rgba(60, 150, 255, 0.95)')
  fade.addColorStop(0.45, 'rgba(20, 90, 255, 0.55)')
  fade.addColorStop(1, 'rgba(20, 90, 255, 0)')
  c.fillStyle = fade
  c.fillRect(0, 0, 128, 128)
  const material = new MeshBasicMaterial({ map: new CanvasTexture(canvas), transparent: true, depthWrite: false })
  return new Mesh(new CircleGeometry(1.35, 48).rotateX(-Math.PI / 2).translate(0, PAD_HEIGHT + 0.012, 0), material)
}

/** What happens when an ion engine tries to lift off: a blue glow, and nothing moves. Even a bird is not scared. */
export class QuietPad {
  readonly group = new Group()
  birdLanded = false

  private time = 0
  private readonly bird: Bird

  constructor(rocketHeight: number) {
    this.bird = new Bird(new Vector3(0, PAD_HEIGHT + rocketHeight, 0))
    this.group.add(once('blue-light', blueLight))
  }

  update(dt: number): void {
    this.time += dt
    if (this.time < BIRD_COMES_AT) return
    this.group.add(this.bird.group)
    this.bird.update(dt)
    if (this.bird.landed && !this.birdLanded) play('tweet')
    this.birdLanded = this.bird.landed
  }
}
