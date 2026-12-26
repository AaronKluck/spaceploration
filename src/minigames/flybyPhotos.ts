import { Group, MathUtils, type Object3D } from 'three'
import { once } from '../core/once'
import { portraits } from '../travel/closeUps'
import { planet } from '../world/planets'
import { plutoMoon } from '../world/pluto/moons'
import { HEART } from '../world/pluto/pluto'
import { MOONS, type MoonName, type Wish } from './flybyBoard'

/** What a picture can show: everything he may want, and the back of Pluto. */
export type Subject = Wish | 'back'

export const NAMES: Record<Wish, string> = { charon: 'Charon', styx: 'Styx', nix: 'Nix', kerberos: 'Kerberos', hydra: 'Hydra', heart: 'Heart' }

/** Pluto, with this longitude toward us. */
function plutoFrom(lon: number): Object3D {
  const { group, ball } = planet('pluto')
  ball.rotation.y = MathUtils.degToRad(-90 - lon)
  return group
}

/** Turned a little, so that its shape and its spots show. */
function turned(moon: MoonName): Object3D {
  const body = plutoMoon(moon)
  body.rotation.set(moon === 'charon' ? 0.5 : 0.25, moon === 'charon' ? 0 : 0.35, 0.2)
  return new Group().add(body)
}

/** A picture of each. Call it while the screen is dark, like `closeUps`. */
export const flybyPhotos = (): Map<string, string> =>
  once('flyby-photos', () =>
    portraits([
      ...MOONS.map((moon) => ({ id: moon, model: () => turned(moon), back: moon === 'charon' ? 5.6 : 6.4 })),
      { id: 'heart', model: () => plutoFrom(HEART.lon) },
      { id: 'back', model: () => plutoFrom(HEART.lon + 180) },
    ]),
  )
