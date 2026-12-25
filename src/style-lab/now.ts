import { Color, Group, Scene } from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { launchSite, PAD_HEIGHT } from '../builder/launchSite'
import { rocketModel } from '../builder/rocketModel'
import { planet } from '../world/planets'
import { light, stars } from '../world/toy'
import type { WorldId } from '../world/worlds'

/** The game exactly as it looks today, to compare with. */
export function launchNow(scene: Scene): void {
  scene.background = new Color('#8fd3ff')
  light(scene, 9)
  const { group } = rocketModel({ stack: ['engine', 'fuel', 'oxygen', 'fuel', 'oxygen', 'cabin'], left: true, right: true, fins: true })
  group.position.y = PAD_HEIGHT
  scene.add(launchSite(), group)
}

export function spaceNow(scene: Scene): void {
  scene.background = new Color('#1b1147')
  light(scene, 14).castShadow = false
  scene.add(stars(200, 320).mesh)
}

export function planetNow(id: WorldId): Group {
  const { group, ball } = planet(id)
  group.userData.ball = ball
  return group
}

export const studio = (): Scene => new RoomEnvironment()
