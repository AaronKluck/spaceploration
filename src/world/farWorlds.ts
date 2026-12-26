import { Color, Group, Mesh, MeshPhysicalMaterial, SphereGeometry } from 'three'
import { edit, NOISE } from './shading'

/** Simple models of worlds he cannot visit yet, for small pictures. Bigger ones need more detail. */
export type FarWorldId = 'uranus' | 'neptune' | 'pluto'

interface FarWorld {
  tilt: number
  /** Shader code that turns `d`, the direction each dot faces, into the color `c`. */
  look: string
}

const glsl = (color: string): string => `vec3(${new Color(color).toArray().map((n) => n.toFixed(4)).join(', ')})`

const FAR_WORLDS: Record<FarWorldId, FarWorld> = {
  // It is tipped over on its side, and its clouds are almost all one color.
  uranus: {
    tilt: 1.7,
    look: `c = mix(${glsl('#8fd0d8')}, ${glsl('#d3f1f0')}, smoothstep(0.1, 1.0, d.y));`,
  },
  // Only a bit bluer than Uranus. The famous deep blue pictures had their colors turned up:
  // https://www.ox.ac.uk/news/2024-01-05-new-images-reveal-what-neptune-and-uranus-really-look
  neptune: {
    tilt: -0.49,
    look: `
      c = mix(${glsl('#78b4dc')}, ${glsl('#b4dcee')}, noise(vec3(d.y * 7.0, 2.0, 4.0)));
      c = mix(c, ${glsl('#4c86b8')}, 0.7 * (1.0 - smoothstep(0.6, 1.0, length((d.xy - vec2(-0.25, -0.3)) / vec2(0.3, 0.15)))));`,
  },
  // The bright heart is a huge field of ice, and its left half is the brightest: https://science.nasa.gov/dwarf-planets/pluto/facts/
  pluto: {
    tilt: 0,
    look: `
      float rough = fbm(d * 6.0) - 0.5;
      c = mix(${glsl('#a5835f')}, ${glsl('#dcc6a5')}, smoothstep(-0.25, 0.45, d.y + rough));
      c = mix(c, ${glsl('#4b2e20')}, (1.0 - smoothstep(0.1, 0.3, abs(d.y + 0.2 + rough * 0.4))) * smoothstep(0.1, -0.35, d.x));
      vec2 h = (d.xy - vec2(0.16, -0.06) + (vec2(fbm(d * 9.0), fbm(d * 9.0 + 7.0)) - 0.5) * 0.3) / 0.42;
      float heart = pow(dot(h, h) - 1.0, 3.0) - h.x * h.x * h.y * h.y * h.y;
      if (d.z > 0.0) c = mix(c, ${glsl('#fff4e2')}, (1.0 - smoothstep(-0.05, 0.08, heart)) * mix(0.95, 0.6, smoothstep(0.1, 0.35, d.x)));`,
  },
}

/** A world of radius 1. */
export function farWorld(id: FarWorldId): Group {
  const { tilt, look } = FAR_WORLDS[id]
  const skin = edit(new MeshPhysicalMaterial({ roughness: 0.95 }), `far-${id}`, {
    vertex: ['varying vec3 vBall;', 'vBall = normal;'],
    head: `varying vec3 vBall;\n${NOISE}`,
    color: `vec3 d = normalize(vBall), c;\n${look}\ndiffuseColor.rgb = c;`,
  })
  const group = new Group()
  group.add(new Mesh(new SphereGeometry(1, 64, 48), skin))
  group.rotation.z = tilt
  return group
}
