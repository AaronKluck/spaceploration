import { AdditiveBlending, CatmullRomCurve3, Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial, SphereGeometry, TubeGeometry, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../core/once'
import { clock, NOISE } from '../world/shading'
import { angleOf, RIM, spotAt } from './drumModels'

const CALM = new Color('#fff3c4')
const WRONG = new Color('#ff4b5c')

/** A flare that covers one beat, with a question mark on the rim: nobody can see how dark it gets there. */
export class DrumFlare {
  readonly group = new Group()
  private readonly mark: Mesh<BufferGeometry, MeshBasicMaterial>
  /** From 0 to 1, while the ship talks about it. */
  blink = 0

  constructor(readonly beat: number) {
    const fire = new Mesh(once('drum-flare', () => new PlaneGeometry(1.7, RIM - 0.75, 1, 1).translate(0, 1.05 + (RIM - 0.75) / 2, 0)), once('drum-flare-fire', flames))
    fire.rotation.z = -angleOf(beat)
    fire.position.z = 0.04
    fire.renderOrder = 1
    this.mark = new Mesh(once('drum-question', question), new MeshBasicMaterial({ color: CALM }))
    this.mark.position.copy(spotAt(angleOf(beat), RIM + 0.05, 0.1))
    this.group.add(fire, this.mark)
  }

  show(isWrong: boolean): void {
    this.mark.material.color.copy(isWrong ? WRONG : CALM)
  }

  update(): void {
    this.mark.scale.setScalar(1 + this.blink * 0.7)
  }
}

/** Tongues of light that run out from the star. */
const flames = (): ShaderMaterial =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { clock },
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float clock; varying vec2 at; ${NOISE}
      void main() {
        float side = abs(at.x - 0.5) * 2.0, wide = mix(0.34, 1.0, at.y);
        float lick = fbm(vec3(at.x * 5.0, at.y * 3.2 - clock * 1.1, clock * 0.25));
        float heat = smoothstep(wide, wide * 0.35, side + (lick - 0.5) * 0.7) * smoothstep(1.0, 0.55, at.y + (lick - 0.5) * 0.5);
        gl_FragColor = vec4(mix(vec3(1.0, 0.22, 0.03), vec3(1.0, 0.85, 0.45), heat * smoothstep(0.35, 0.7, lick)) * heat * 0.9, 1.0);
      }`,
  })

const question = (): BufferGeometry => {
  const hook = new CatmullRomCurve3([[-0.13, 0.12], [-0.08, 0.22], [0.04, 0.24], [0.13, 0.14], [0.08, 0.03], [0, -0.03], [0, -0.1]].map(([x, y]) => new Vector3(x, y, 0)))
  return mergeGeometries([new TubeGeometry(hook, 30, 0.042, 8), new SphereGeometry(0.042, 10, 8).translate(-0.13, 0.12, 0), new SphereGeometry(0.042, 10, 8).translate(0, -0.1, 0), new SphereGeometry(0.055, 12, 9).translate(0, -0.23, 0)])
}
