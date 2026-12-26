import { MathUtils, Vector3 } from 'three'
import { fbm, latLon, scatterCraters, spot, toLat, within, type Spot } from '../features'
import type { Surface, World } from '../worlds'

/** Seas of liquid methane near the north pole. Each is a few round parts with ragged shores: middle, and size in degrees. */
const SEAS: Spot[] = [
  // Kraken Mare, the biggest one.
  spot(68, 50, 8.5), spot(60, 47, 5.5), spot(74, 34, 5.5), spot(57, 56, 3.4),
  // Ligeia Mare and Punga Mare.
  spot(79, 112, 5.6), spot(76, 125, 3.6), spot(85, 21, 3.4),
]
/** Ontario Lacus, shaped a bit like a footprint, and almost alone in the south. */
const SOUTH_LAKE: Spot[] = [spot(-73.5, 179, 3), spot(-70, 176, 2.3)]
const LITTLE_LAKES = scatterCraters(900, 0.5, 1.4, 4.4).filter(({ at }) => at.y > 0.94 && SEAS.every((s) => within(at, s) > 1.25))
const SMALL_SOUTH_LAKES = scatterCraters(700, 0.4, 0.7, 8.8).filter(({ at }) => at.y < -0.93).slice(0, 5)
/** Rivers run into the seas: from here, to there. */
const RIVERS = [river(66, 116, 77, 116), river(50, 66, 58, 54), river(52, 30, 63, 42), river(71, 92, 78, 106)]

const XANADU = spot(-10, -100, 21)
/** Fields of long, dark dunes. */
const DUNES = [spot(-5, 165, 23), spot(-6, 105, 21), spot(8, 0, 21), spot(-8, 40, 16)]
/** Titan's biggest crater. */
const MENRVA = spot(20, -87, 8)
/** A mountain with a deep hole next to it. It could be a volcano for ice. */
const DOOM = spot(-14.6, -40.4, 5.5)
const PIT = spot(-15, -33.5, 3.2)
const FLOWS = [spot(-9, -43, 5), spot(-19, -46, 5.4), spot(-12, -48.5, 4.4)]

interface River {
  from: Vector3
  along: Vector3
  across: Vector3
  long: number
}

function river(lat: number, lon: number, endLat: number, endLon: number): River {
  const [from, to] = [latLon(lat, lon), latLon(endLat, endLon)]
  const across = new Vector3().crossVectors(from, to).normalize()
  return { from, across, along: new Vector3().crossVectors(across, from), long: from.angleTo(to) }
}

const inRiver = (d: Vector3): boolean =>
  RIVERS.some(({ from, along, across, long }) => {
    const t = Math.atan2(d.dot(along), d.dot(from)) / long
    if (t < 0 || t > 1.05) return false
    const off = MathUtils.radToDeg(Math.asin(d.dot(across)))
    const main = Math.abs(off + Math.sin(t * 11) * 0.8) < 0.3 + t * 0.35
    // Smaller arms run into it from both sides.
    const arm = [0.25, 0.45, 0.65].some((at, i) => {
      const back = (at - t) * MathUtils.radToDeg(long)
      const side = i % 2 ? 1 : -1
      return back > 0 && back < 3.4 && Math.abs(off - side * back * 1.05) < 0.28
    })
    return main || arm
  })

const wet = (d: Vector3, lakes: Spot[], ragged: number): boolean => lakes.some((s) => within(d, s) + ragged < 1)

function dunes(d: Vector3, wobble: number): Surface | undefined {
  const field = DUNES.find((s) => within(d, s) + wobble * 1.1 < 1)
  if (!field) return undefined
  // Long lines that run from west to east, and bend a little.
  const line = Math.sin((toLat(d) + fbm(d, 2.4, 2, 5.5) * 9) * 3.1)
  return line > 0.1 ? { color: '#2f1c10', height: 0.022 } : { color: '#8a5a2c', height: 0 }
}

export const titan: World = {
  tilt: 0,
  veiled: true,
  surface(d) {
    const wobble = fbm(d, 4, 3, 21.7)
    const shore = fbm(d, 13, 3, 6.1)
    if (wet(d, SEAS, shore * 1.5) || wet(d, SOUTH_LAKE, shore * 0.8) || wet(d, LITTLE_LAKES, shore) || wet(d, SMALL_SOUTH_LAKES, shore)) return { color: '#0b1c33', height: -0.03 }
    if (inRiver(d)) return { color: '#14263c', height: -0.02 }
    const bowl = within(d, MENRVA) + wobble * 0.1
    if (bowl < 0.3) return { color: '#e6bd80', height: 0.02 }
    if (bowl < 0.76) return { color: '#6d4420', height: -0.03 }
    if (bowl < 1.05) return { color: '#ffe0a8', height: 0.05 }
    const peak = within(d, DOOM)
    if (peak < 1) return { color: peak < 0.25 ? '#6d4420' : '#ffe6b8', height: 0.14 * (1 - peak) + 0.02 }
    if (within(d, PIT) < 1) return { color: '#24140a', height: -0.05 }
    if (FLOWS.some((s) => within(d, s) + wobble * 1.2 < 1)) return { color: '#eec48a', height: 0.012 }
    const dune = dunes(d, wobble)
    if (dune) return dune
    if (within(d, XANADU) + wobble * 0.9 < 1) return { color: shore > 0.06 ? '#ffdc9e' : shore < -0.1 ? '#bb8648' : '#ecbd78', height: 0.03 + shore * 0.05 }
    // Around the lakes the ground is a bit greener, from the radar's colors.
    if (Math.abs(d.y) + wobble * 0.3 + shore * 0.12 > 0.86) return { color: shore > 0.02 ? '#c99c54' : '#a07c40', height: 0.01 + wobble * 0.03 }
    return { color: wobble > 0.12 ? '#dba65c' : wobble < -0.12 ? '#96652f' : '#bd8541', height: 0.01 }
  },
}
