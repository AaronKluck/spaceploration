import { Group, IcosahedronGeometry, Mesh, type BufferGeometry, type Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../../core/once'
import { grainByPlace, paint, solid } from '../paint'
import { planet } from '../planets'
import { roughen } from '../terrain'

export type SmallMoon = 'styx' | 'nix' | 'kerberos' | 'hydra'

/** How long, tall and deep each one is. None of the small moons is round: https://science.nasa.gov/photojournal/family-portrait-of-plutos-moons/ */
const SHAPES: Record<SmallMoon, { lumps: [x: number, size: [number, number, number]][]; color: string }> = {
  styx: { lumps: [[0, [1.25, 0.72, 0.68]]], color: '#b9b6b8' },
  nix: { lumps: [[0, [1.2, 0.88, 0.82]]], color: '#d9d2cb' },
  // It seems to be two lumps stuck together: https://science.nasa.gov/dwarf-planets/pluto/moons/kerberos/
  kerberos: { lumps: [[-0.36, [0.82, 0.8, 0.76]], [0.55, [0.55, 0.52, 0.52]]], color: '#a7a9b4' },
  hydra: { lumps: [[-0.12, [1.05, 0.92, 0.8]], [0.5, [0.6, 0.7, 0.62]]], color: '#e6edf4' },
}

const shapeOf = (id: SmallMoon): BufferGeometry =>
  once(`moon-${id}`, () =>
    mergeGeometries(SHAPES[id].lumps.map(([x, size], i) => grainByPlace(roughen(new IcosahedronGeometry(1, 9), 0.17, 1.5, i * 3 + id.length), 1.4).scale(...size).translate(x, 0, 0))),
  )

/** One of the four small moons, about 1 from its middle to its edge. */
export function smallMoon(id: SmallMoon): Mesh {
  const mesh = solid(shapeOf(id), paint(SHAPES[id].color, 'rock'))
  // Nix has a red spot: https://science.nasa.gov/photojournal/capturing-nix-and-hydra/
  if (id === 'nix') mesh.add(solid(once('nix-spot', () => roughen(new IcosahedronGeometry(1, 7), 0.12, 2).scale(0.46, 0.4, 0.16)).clone().translate(0.2, 0.1, 0.76), paint('#a8705a', 'rock')))
  return mesh
}

/** Any of Pluto's moons, of radius 1. */
export function plutoMoon(id: SmallMoon | 'charon', isFar = false): Group {
  return new Group().add(id === 'charon' ? planet('charon', isFar).group : smallMoon(id))
}

export function plutoMoonAt(id: SmallMoon | 'charon', at: Vector3, size: number, isFar = false): Group {
  const moon = plutoMoon(id, isFar)
  moon.position.copy(at)
  moon.scale.setScalar(size)
  return moon
}
