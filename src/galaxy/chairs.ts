import { CylinderGeometry, Group, LatheGeometry, SphereGeometry, TorusGeometry } from 'three'
import { once } from '../core/once'
import { drum, paint, solid } from '../world/paint'
import { DARK, flat, GOLD, line, PINK, TEAL } from './postParts'

/** Nobody knows who sat here: one for two heads, one like a bowl, and a bench with a row of dents. */
export function chairs(): Group[] {
  const put = (chair: Group, x: number, z: number, turn: number): Group => {
    chair.position.set(x, 0, z)
    chair.rotation.y = turn
    return chair
  }
  const small = bowl()
  small.scale.setScalar(0.78)
  return [put(twoHeads(), -2.05, 0.25, -0.5), put(small, -1.1, 1.05, 0), put(bench(), 1.9, 0.95, 0.45)]
}

function twoHeads(): Group {
  const chair = new Group()
  for (const a of [0, 2.1, 4.2]) {
    const leg = solid(once('chair-leg', () => new CylinderGeometry(0.035, 0.06, 0.95, 8)), paint(GOLD, 'metal'))
    leg.position.set(Math.sin(a) * 0.24, 0.47, Math.cos(a) * 0.24)
    leg.rotation.set(-Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18)
    chair.add(leg)
  }
  const seat = solid(once('chair-seat', () => drum(0.36, 0.92, 1.05, 0.05, 28)), paint(TEAL))
  const back = solid(once('chair-back', () => new CylinderGeometry(0.05, 0.07, 0.95, 10)), paint(DARK, 'metal'))
  back.position.set(0, 1.45, 0.3)
  const rests = [-0.27, 0.27].map((x) => {
    const rest = solid(once('chair-rest', () => new SphereGeometry(0.2, 20, 14).scale(1, 1, 0.45)), paint(PINK))
    rest.position.set(x, 2, 0.32)
    return rest
  })
  const bar = solid(once('chair-bar', () => new CylinderGeometry(0.035, 0.035, 0.55, 8).rotateZ(Math.PI / 2)), paint(DARK, 'metal'))
  bar.position.set(0, 1.9, 0.3)
  return chair.add(seat, back, bar, ...rests)
}

function bowl(): Group {
  const shell = solid(once('chair-bowl', () => new LatheGeometry(line([0, 0], [0.28, 0], [0.2, 0.12], [0.42, 0.2], [0.66, 0.45], [0.72, 0.72], [0.66, 0.73], [0.56, 0.48], [0.3, 0.32], [0, 0.29]), 40)), paint(PINK))
  const rim = flat(solid(once('chair-rim', () => new TorusGeometry(0.69, 0.045, 8, 40)), paint(GOLD, 'metal')))
  rim.position.y = 0.73
  return new Group().add(shell, rim)
}

function bench(): Group {
  const seat = solid(once('chair-bench', () => drum(0.3, 0.3, 0.5, 0.06, 24).scale(3.1, 1, 1)), paint(TEAL))
  const dents = [-2, -1, 0, 1, 2].map((n) => {
    const dent = solid(once('chair-dent', () => new SphereGeometry(0.13, 16, 10).scale(1, 0.4, 1)), paint(DARK))
    dent.position.set(n * 0.32, 0.5, 0)
    return dent
  })
  const feet = [-0.6, 0.6].map((x) => {
    const foot = solid(once('chair-foot', () => drum(0.12, 0, 0.32, 0.03, 16)), paint(GOLD, 'metal'))
    foot.position.x = x
    return foot
  })
  return new Group().add(seat, ...dents, ...feet)
}
