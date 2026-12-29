import { DirectionalLight, Group, HemisphereLight, MathUtils, Vector3, type Object3D } from 'three'
import { later } from '../core/engine'
import { play } from '../core/sound'
import { light } from '../world/paint'
import { sceneIn } from '../world/sky'
import { GiantStar } from './giantStar'
import { FIRST, NEXT } from './planetPaths'
import { Twistle } from './twistle'
import { watchPost } from './watchPost'
import type { World } from './world'

/** Where the star is, and how big. It fills most of the sky. On a tall screen it is farther away, or he would never see its edge. */
const STAR = { wide: { at: new Vector3(-7, 9.5, -62), size: 21 }, tall: { at: new Vector3(0, 9, -62), size: 9.5 } }
/** It moves back while he looks at the paths of the planets, so that Jupiter's fits. On a tall tablet the card is beside it. */
const BACK = { wide: { at: new Vector3(-10, 9, -62), size: 12.5 }, tall: { at: new Vector3(0, 10, -62), size: 7.6 }, tablet: { at: new Vector3(-7.2, 9, -62), size: 5.4 } }
const RED = '#ff5a24'
/** What the later-machine shows, in milliseconds after the ship starts talking. */
const SHOW = { fall: 3400, boom: 5000, back: 7700, over: 8700 }
/** Where the twistles swim, and how big they are. */
const HERD: [x: number, y: number, z: number, size: number][] = [[2.05, 2.15, -0.7, 0.72], [-3.3, 2.7, -5, 0.95], [4.7, 1.5, -6, 0.95]]

/** Inside the watching post beside Betelgeuse. The ids of the things are the ones in src/content/betelgeuse.ts. */
export const postWorld = (): World => new PostWorld()

class PostWorld implements World {
  readonly scene = sceneIn('space', 95).scene
  readonly things: World['things']
  private readonly star = new GiantStar()
  private readonly post = watchPost(this.star.group.position)
  private readonly herd = HERD.map(([x, y, z, size], i) => {
    const one = new Twistle(i * 2.3)
    one.group.position.set(x, y, z)
    one.group.scale.setScalar(size)
    return one
  })
  private readonly glow = new DirectionalLight(RED, 3.4)

  constructor() {
    const { scene, post, herd } = this
    const lamp = light(scene, 8, new Vector3(-4, 8, 9))
    lamp.color.set('#ffe2d0')
    lamp.intensity = 2.7
    this.glow.position.set(-2, 4, -10)
    scene.add(this.glow, new HemisphereLight('#c9a8ff', '#ff5a2a', 0.9), this.star.group, post.group, ...herd.map(({ group }) => group))
    this.things = { rings: { at: anchor(scene, -2.15, 3.35, -2), size: 0.1 }, later: { at: anchor(post.machine.group, 0, 1.7, 0), size: 1.05 }, twistle: { at: anchor(herd[0].group, 0, 0, 0), size: 0.5 } }
  }

  poke(id: string): void {
    if (id === 'rings') this.drawPaths()
    if (id === 'later') this.showLater()
    if (id === 'twistle') this.swim()
  }

  private drawPaths(): void {
    this.star.drawPaths()
    for (let i = 0; i < 5; i++) later((FIRST + i * NEXT) * 1000, () => play('ping'))
  }

  private showLater(): void {
    this.post.machine.busy = 1
    play('hum')
    later(SHOW.fall, () => this.star.fallIn())
    later(SHOW.boom, () => this.explode())
    later(SHOW.back, () => {
      play('whoops')
      this.star.undo()
    })
    later(SHOW.over, () => this.comeBack())
  }

  private explode(): void {
    play('boom')
    this.star.explode()
    this.glow.color.set('#9fd0ff')
  }

  private comeBack(): void {
    play('sparkle')
    this.star.comeBack()
    this.glow.color.set(RED)
    this.post.machine.busy = 0
  }

  private swim(): void {
    play('chimes')
    for (const one of this.herd) one.joy = 1
    later(6500, () => this.herd.forEach((one) => (one.joy = 0)))
  }

  update(dt: number): void {
    this.placeStar()
    for (const one of [this.star, this.post.machine, ...this.herd]) one.update(dt)
  }

  private placeStar(): void {
    const { group, wide } = this.star
    const shape = innerWidth < innerHeight ? 'tall' : 'wide'
    const back = BACK[shape === 'tall' && innerWidth > 760 ? 'tablet' : shape]
    group.position.lerpVectors(STAR[shape].at, back.at, wide)
    group.scale.setScalar(MathUtils.lerp(STAR[shape].size, back.size, wide))
  }
}

function anchor(on: Object3D, x: number, y: number, z: number): Object3D {
  const at = new Group()
  at.position.set(x, y, z)
  on.add(at)
  return at
}
