import { CatmullRomCurve3, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial, SphereGeometry, TorusGeometry, TubeGeometry, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../core/once'
import { paint, solid } from '../world/paint'
import { clock, NOISE } from '../world/shading'
import { GOLD } from './postParts'

/** The sail has this many panels, with a rib between every two. */
const PANELS = 12
const PANEL = (Math.PI * 2) / PANELS
/** Pieces across a panel, and from the hole in the middle to the edge. */
const [ACROSS, OUT] = [10, 22]
const [HOLE, EDGE, TOP] = [0.9, 10.2, 12.6]
const POINTS = Array.from({ length: PANELS }, (_, i) => i)

/**
 * A golden film, as thin as a soap bubble, that the light of the star at `sun` blows into. `sun` is a place in the scene.
 * The ropes go down to a floor that reaches as far as `floor`. Without `inFront`, there are none in front, where he looks in.
 */
export function sail(sun: Vector3, floor: number, inFront: boolean): Group {
  const film = new Mesh(once('sail-film', filmShape), filmPaint(sun))
  const frame = solid(once('sail-frame', frameShape), paint(GOLD, 'metal'))
  const lamps = new Mesh(once('sail-lamps', lampShape), once('sail-lamp-paint', () => new MeshBasicMaterial({ color: '#7dffe8', toneMapped: false })))
  const ropes = new Mesh(ropeShape(floor, inFront), paint(GOLD, 'metal'))
  // Its shadow would make the whole post dark.
  frame.castShadow = false
  return new Group().add(film, frame, lamps, ropes)
}

/** A place on the sail. `turn` counts panels, with a rib at every whole one, and `out` goes from 0 at the hole to 1 at the edge. */
function onSail(turn: number, out: number): Vector3 {
  const belly = Math.sin(Math.PI * (turn - Math.floor(turn)))
  // The edge curves in between the ribs, and the light pushes every panel out.
  const far = HOLE + (EDGE - HOLE) * out * (1 - 0.13 * belly * out ** 3)
  const high = TOP - 4.3 * out ** 2.1 + 0.75 * belly * Math.sin(Math.PI * Math.min(1, out * 0.9)) ** 0.8
  // Half a panel aside, so that no rope hangs in the middle of his view.
  const angle = (turn + 0.5) * PANEL
  return new Vector3(Math.sin(angle) * far, high, Math.cos(angle) * far)
}

/** A flat sheet, bent into the sail. Its `uv` are the `turn` and `out` of every point. */
function filmShape(): BufferGeometry {
  const sheet = new PlaneGeometry(1, 1, PANELS * ACROSS, OUT)
  const { position, uv } = sheet.attributes
  for (let i = 0; i < uv.count; i++) {
    uv.setX(i, uv.getX(i) * PANELS)
    position.setXYZ(i, ...onSail(uv.getX(i), uv.getY(i)).toArray())
  }
  sheet.computeVertexNormals()
  return sheet
}

/** The ribs, a cable along the edge, and a ring around the hole. */
function frameShape(): BufferGeometry {
  const tube = (points: Vector3[], pieces: number, wide: number, isLoop = false) => new TubeGeometry(new CatmullRomCurve3(points, isLoop), pieces, wide, 6, isLoop)
  const ribs = POINTS.map((i) => tube(Array.from({ length: 9 }, (_, j) => onSail(i, j / 8)), 24, 0.05))
  const edge = tube(Array.from({ length: PANELS * 8 }, (_, i) => onSail(i / 8, 1)), PANELS * 16, 0.045, true)
  const ring = new TorusGeometry(HOLE, 0.12, 10, 48).rotateX(Math.PI / 2).translate(0, TOP, 0)
  return mergeGeometries([...ribs, edge, ring])
}

const lampShape = (): BufferGeometry => mergeGeometries(POINTS.map((i) => new SphereGeometry(0.15, 12, 8).translate(...onSail(i, 1).toArray())))

function ropeShape(floor: number, inFront: boolean): BufferGeometry {
  const ropes = POINTS.map((i) => onSail(i, 1)).filter(({ z }) => inFront || z < -1)
  return mergeGeometries(ropes.map((tip) => rope(new Vector3(tip.x, 0, tip.z).setLength(floor), tip)))
}

function rope(from: Vector3, to: Vector3): BufferGeometry {
  const way = to.clone().sub(from)
  return new CylinderGeometry(0.022, 0.022, way.length(), 5).rotateX(Math.PI / 2).lookAt(way).translate(...from.addScaledVector(way, 0.5).toArray())
}

/** Bright gold where the star shines on it, and glowing amber where the light comes through. */
const filmPaint = (sun: Vector3): ShaderMaterial =>
  new ShaderMaterial({
    side: DoubleSide,
    transparent: true,
    uniforms: { clock, sun: { value: sun } },
    vertexShader: `varying vec2 vUv; varying vec3 vAt, vOut, vEye, vSun; uniform vec3 sun;
      void main() {
        vUv = uv; vAt = position;
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        vOut = normalMatrix * normal; vEye = -p.xyz; vSun = (viewMatrix * vec4(sun, 1.0)).xyz - p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `uniform float clock; varying vec2 vUv; varying vec3 vAt, vOut, vEye, vSun;
      ${NOISE}
      // A thin line every whole step, that never gets thinner than a pixel, but paler.
      float seam(float x, float wide) { float px = fwidth(x); float w = max(wide, px); return (1.0 - smoothstep(w * 0.5, w * 0.5 + px, abs(fract(x + 0.5) - 0.5))) * wide / w; }
      void main() {
        float side = abs(fract(vUv.x) - 0.5) * 2.0;
        // Folds run along the ribs, where the film is pulled tight, and slowly shiver.
        float folds = noise(vec3(vUv.x * 26.0, vUv.y * 2.2, clock * 0.25)) - 0.5;
        float bumps = noise(vAt * 0.9 + clock * 0.12) - 0.5;
        vec3 eye = normalize(vEye), sunward = normalize(vSun);
        vec3 out1 = normalize(normalize(vOut) + vec3(folds, bumps, folds) * (0.18 + 0.3 * side * side));
        if (dot(out1, eye) < 0.0) out1 = -out1;
        float facing = dot(out1, eye), lit = dot(out1, sunward);
        vec3 gold = mix(vec3(0.36, 0.1, 0.01), vec3(0.98, 0.46, 0.06), smoothstep(-0.2, 0.9, lit));
        vec3 amber = mix(vec3(0.2, 0.03, 0.02), vec3(0.85, 0.22, 0.03), smoothstep(0.0, 0.9, -lit));
        vec3 color = mix(amber, gold, smoothstep(-0.15, 0.15, lit));
        float shine = pow(max(dot(out1, normalize(eye + sunward)), 0.0), 60.0);
        // The colors of a soap bubble, most of all where he looks along the film.
        vec3 bubble = 0.5 + 0.5 * cos(6.283 * (vec3(0.0, 0.33, 0.67) + facing * 1.3 + bumps * 0.7 + vUv.y * 0.5));
        color = mix(color, bubble * vec3(1.0, 0.75, 0.95), 0.1 + 0.32 * pow(1.0 - facing, 2.0));
        float seams = max(seam(vUv.y * 7.0, 0.03), seam(vUv.x * 4.0, 0.02) * step(0.2, vUv.y));
        color = mix(color, color * 1.5 + vec3(0.1, 0.05, 0.01), seams * 0.6);
        color *= 0.82 + 0.18 * (1.0 - side * side * side);
        color += vec3(1.0, 0.86, 0.55) * shine * 0.55;
        gl_FragColor = vec4(color, 0.9 + 0.1 * max(seams, shine));
        #include <colorspace_fragment>
      }`,
  })
