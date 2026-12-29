import { BoxGeometry, Color, CylinderGeometry, DodecahedronGeometry, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, OctahedronGeometry, PlaneGeometry, RingGeometry, ShaderMaterial, SphereGeometry, TorusGeometry, type BufferGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../core/once'
import { clock, NOISE } from '../world/shading'
import type { Piece } from './furnaceBoard'

/** Each kind has its own color, shape and size, so that nobody has to read. The heavier, the bigger. */
const SHAPES: { color: string; metal?: number; make: () => BufferGeometry[] }[] = [
  { color: '#ffffff', make: () => [new SphereGeometry(0.25, 24, 16)] },
  { color: '#35d06c', make: () => [[-1, -1, 1], [1, 1, 1], [-1, 1, -1], [1, -1, -1]].map(([x, y, z]) => new SphereGeometry(0.2, 18, 12).translate(x * 0.125, y * 0.125, z * 0.125)) },
  { color: '#3a3a48', make: () => [new DodecahedronGeometry(0.38)] },
  { color: '#2f8dff', make: () => [new TorusGeometry(0.27, 0.165, 18, 40)] },
  { color: '#c06bff', make: () => [new OctahedronGeometry(0.47).scale(0.86, 1.06, 0.86), new OctahedronGeometry(0.27).translate(0.27, -0.2, 0.12), new OctahedronGeometry(0.24).translate(-0.27, -0.16, 0.14)] },
  { color: '#a3a8b4', metal: 0.75, make: () => [new RoundedBoxGeometry(0.7, 0.7, 0.7, 3, 0.09), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => new CylinderGeometry(0.065, 0.065, 0.09, 10).rotateX(Math.PI / 2).translate(x * 0.2, y * 0.2, 0.36))] },
]

const shapeOf = (piece: Piece): BufferGeometry => once(`furnace-shape-${piece}`, () => mergeGeometries(SHAPES[piece - 1].make().map((shape) => (shape.index ? shape.toNonIndexed() : shape))))

export function pieceModel(piece: Piece): Mesh {
  const { color, metal = 0.05 } = SHAPES[piece - 1]
  const material = once(`furnace-paint-${piece}`, () => new MeshPhysicalMaterial({ color, metalness: metal, roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.2, emissive: new Color(color), emissiveIntensity: metal > 0.5 ? 0.04 : piece === 3 ? 0.5 : 0.16, flatShading: piece === 3 || piece === 5 }))
  const mesh = new Mesh(shapeOf(piece), material)
  mesh.rotation.set(0.35, -0.4, 0)
  return mesh
}

export const colorOf = (piece: Piece): string => SHAPES[piece - 1].color

const flat = (color: string, opacity = 1): MeshBasicMaterial => new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, depthTest: false, toneMapped: false })

/** Where a piece would land: white, or green if it gets squeezed there. Yellow is a hint. */
export function ringMark(color: 'white' | 'green' | 'yellow'): Mesh {
  const paint = { white: '#ffffff', green: '#4dff8f', yellow: '#ffd21f' }[color]
  const mesh = new Mesh(once(`furnace-ring-${color}`, () => (color === 'yellow' ? new RingGeometry(0.62, 0.74, 44) : new RingGeometry(0.47, color === 'green' ? 0.6 : 0.53, 40))), once(`furnace-mark-${color}`, () => flat(paint)))
  mesh.renderOrder = 7
  return mesh
}

export function crossMark(): Mesh {
  const bars = () => mergeGeometries([Math.PI / 4, -Math.PI / 4].map((turn) => new BoxGeometry(0.9, 0.2, 0.02).rotateZ(turn)))
  const mesh = new Mesh(once('furnace-cross', bars), once('furnace-mark-red', () => flat('#ff2a1f')))
  mesh.renderOrder = 8
  return mesh
}

/** What two pieces would turn into, small and pale, above the place where that would happen. */
export function ghostOf(piece: Piece): Group {
  const material = once(`furnace-ghost-${piece}`, () => {
    const pale = (pieceModel(piece).material as MeshPhysicalMaterial).clone()
    Object.assign(pale, { transparent: true, opacity: 0.88, depthTest: false })
    return pale
  })
  const mesh = new Mesh(shapeOf(piece), material)
  mesh.rotation.set(0.35, -0.4, 0)
  mesh.renderOrder = 9
  return new Group().add(mesh)
}

/** The most lanes a star can have. */
const MOST = 6

/** A star, cut open. It is the only thing behind the pieces, so it can be one flat picture. */
export function cutStar() {
  const uniforms = {
    time: clock,
    /** From 0, cold, to 1. */
    heat: { value: 1 },
    flash: { value: 0 },
    lanes: { value: 4 },
    turn: { value: 0 },
    /** How far out the lanes and the star go. */
    reach: { value: 3 },
    edge: { value: 4 },
    /** How bright every lane is. */
    lit: { value: Array<number>(MOST).fill(0) },
  }
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: 'varying vec2 vAt; uniform float edge; void main() { vAt = position.xy * edge * 1.4; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vAt; uniform float time, heat, flash, lanes, turn, reach, edge; uniform float lit[${MOST}];
      ${NOISE}
      void main() {
        float r = length(vAt);
        // A ball: what is near its edge turns away from us, so it is darker and squeezed together.
        vec2 q = vAt / edge;
        float deep = sqrt(max(0.0, 1.0 - dot(q, q)));
        float spin = time * 0.05;
        vec3 on = vec3(q.x * cos(spin) - deep * sin(spin), q.y, q.x * sin(spin) + deep * cos(spin));
        float boil = noise(on * 4.2 + time * 0.05) * 0.5 + noise(on * 10.0 - time * 0.09) * 0.32 + noise(on * 24.0) * 0.18;
        vec3 c = mix(vec3(0.66, 0.1, 0.03), vec3(0.97, 0.36, 0.08), smoothstep(0.3, 0.56, boil));
        c = mix(c, vec3(1.0, 0.7, 0.3), smoothstep(0.55, 0.78, boil) * 0.8);
        c *= mix(vec3(0.34, 0.16, 0.16), vec3(1.0), pow(deep, 0.7));
        // The hot middle shines through.
        c = mix(c, vec3(1.0, 0.84, 0.46), smoothstep(2.1, 0.3, r) * 0.75);
        c = mix(c, vec3(1.0, 0.97, 0.85), smoothstep(0.62, 0.3, r));
        // Lanes, from the hot middle to the edge.
        float step = 6.2831853 / lanes;
        float nearest = floor((turn - atan(vAt.y, vAt.x)) / step + 0.5);
        float a = turn - nearest * step;
        vec2 dir = vec2(cos(a), sin(a));
        float along = dot(vAt, dir), side = abs(dot(vAt, vec2(-dir.y, dir.x)));
        float in1 = length(vec2(max(0.0, max(1.2 - along, along - reach)), side));
        float lane = smoothstep(0.6, 0.55, in1), border = smoothstep(0.66, 0.6, in1) - lane;
        int i = int(mod(nearest + lanes * 2.0, lanes));
        float glow = 0.0;
        for (int k = 0; k < ${MOST}; k++) if (k == i) glow = lit[k];
        vec3 inside = mix(vec3(0.3, 0.05, 0.09), vec3(0.6, 0.2, 0.08), smoothstep(reach, 0.8, along));
        c = mix(c, mix(inside, vec3(1.0, 0.72, 0.3), glow * 0.5), lane * 0.86);
        c += vec3(1.0, 0.75, 0.35) * border * (0.25 + glow * 0.8);
        // Little hollows, one for every piece that fits.
        float slot = abs(fract(along - 1.2 + 0.5) - 0.5);
        c *= 1.0 - 0.28 * lane * smoothstep(0.42, 0.3, length(vec2(slot, side)));
        c = mix(c * vec3(0.34, 0.2, 0.26), c, 0.12 + 0.88 * heat);
        c += vec3(1.0, 0.8, 0.5) * flash * (0.4 + 0.6 * deep);
        float shine = exp(-max(0.0, r - edge) * 2.0) * 0.55 * (0.3 + 0.7 * heat + flash);
        float solid = smoothstep(0.03, -0.03, r - edge);
        gl_FragColor = vec4(mix(vec3(1.0, 0.3, 0.08), c, solid), max(solid, shine * smoothstep(edge * 1.35, edge, r)));
      }`,
  })
  const mesh = new Mesh(new PlaneGeometry(2, 2), material)
  mesh.renderOrder = -1
  return { mesh, uniforms }
}
