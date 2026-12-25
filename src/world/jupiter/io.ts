import type { Vector3 } from 'three'
import { craterAt, fbm, offset, scatterCraters, spot, within } from '../features'
import type { World } from '../worlds'

const PELE = spot(-19, 105, 5)
/** Red sulfur that fell in a ring around Pele. */
const RED_RING = { from: 2.6, to: 3.7 }
const LOKI = spot(13, 51, 9)
const PROMETHEUS = spot(-1.5, -153, 4)
/** Masubi, the longest lava flow: a wiggly line from its volcano, with two arms. */
const LAVA = spot(-47, -56, 17)
const LAVA_FLOWS = [
  { bend: 3.4, slant: 0.1, from: -15, to: 15, wide: 1.7 },
  { bend: 2.2, slant: 0.75, from: -2, to: 12, wide: 1.1 },
  { bend: 2.6, slant: -0.6, from: 1, to: 13, wide: 1 },
]
const VOLCANO_DOTS = scatterCraters(95, 1.1, 3.4, 6.6).filter((c) =>
  [PELE, LOKI, PROMETHEUS, LAVA].every((s) => within(c.at, s) > 1.2 && c.at.angleTo(s.at) > 0.32),
)

function onLava(d: Vector3): boolean {
  if (within(d, LAVA) > 1.2) return false
  const [x, y] = offset(d, LAVA)
  return LAVA_FLOWS.some(({ bend, slant, from, to, wide }) => x > from && x < to && Math.abs(y - slant * x - Math.sin(x * 0.42) * bend) < wide)
}

export const io: World = {
  tilt: 0,
  surface(d) {
    const wobble = fbm(d, 3, 3, 41.3)
    const pele = within(d, PELE)
    if (pele < 0.55) return { color: '#1c1210', height: -0.03 }
    if (pele < 1) return { color: '#6b3a22', height: 0.01 }
    const ring = pele + wobble * 1.4
    if (ring > RED_RING.from && ring < RED_RING.to) return { color: '#d23a1c', height: 0 }
    const lake = within(d, LOKI)
    if (lake < 0.42 + wobble * 0.2) return { color: '#e9cf6a', height: 0.02 }
    if (lake < 0.85) return { color: lake > 0.76 ? '#ff7a1c' : '#241715', height: -0.03 }
    if (lake < 1) return { color: '#a8602c', height: 0 }
    const faithful = within(d, PROMETHEUS) + wobble * 0.3
    if (faithful < 0.45) return { color: '#2a1a14', height: -0.02 }
    if (faithful > 1.5 && faithful < 2.5) return { color: '#ffffff', height: 0 }
    if (onLava(d)) return { color: wobble > 0.12 ? '#ff6a1a' : '#2b1814', height: 0.01 }
    const dot = craterAt(d, VOLCANO_DOTS)
    if (dot < 0.6) return { color: '#2f1d16', height: -0.02 }
    if (dot < 1) return { color: '#b8692e', height: 0.004 }
    // Rusty at both ends, yellow in the middle, with patches of white frost.
    if (Math.abs(d.y) + wobble * 0.35 > 0.86) return { color: '#a5653a', height: 0.01 }
    return { color: wobble > 0.17 ? '#f7efc4' : wobble > 0 ? '#f2d657' : wobble > -0.17 ? '#e6bd3d' : '#cf9a35', height: 0.005 }
  },
}
