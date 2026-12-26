import { AdditiveBlending, BoxGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, type Object3D } from 'three'
import { meltRobot } from '../travel/meltProbe'
import { once } from '../core/once'
import { RADAR_WIDTH } from './digBoard'
import type { ToolKind } from './digToolRules'

export interface ToolModel {
  shape: Object3D
  /** How far it keeps going below the last row, to get out of sight. */
  tall: number
}

const BEAM = '#5cf2ff'
/** How far the radar's light reaches up, behind its bright edge. */
const TRAIL = 1.3

/** A bright line that slides down in front of the blocks, with a fading light behind it. */
function radarBeam(): ToolModel {
  const glow = { color: BEAM, transparent: true, depthWrite: false, toneMapped: false, blending: AdditiveBlending, side: DoubleSide }
  const line = new Mesh(new BoxGeometry(RADAR_WIDTH, 0.07, 0.07), once('dig-beam', () => new MeshBasicMaterial({ ...glow, opacity: 0.95 })))
  const trail = new Mesh(trailShape(), once('dig-beam-trail', () => new MeshBasicMaterial({ ...glow, opacity: 0.45, vertexColors: true })))
  const shape = new Group().add(line, trail)
  shape.children.forEach((part) => part.translateZ(0.72))
  return { shape, tall: 0 }
}

/** Light at the bottom, and black at the top. Black adds nothing, so it fades out. */
function trailShape(): PlaneGeometry {
  const plane = new PlaneGeometry(RADAR_WIDTH, TRAIL).translate(0, TRAIL / 2, 0)
  const at = plane.getAttribute('position')
  const colors = at.clone()
  for (let i = 0; i < at.count; i++) colors.setXYZ(i, ...(Array(3).fill(at.getY(i) > 0 ? 0 : 1) as [number, number, number]))
  return plane.setAttribute('color', colors) as PlaneGeometry
}

/** It melts through the ground, and keeps going until it is out of sight. */
function hotRobot(): ToolModel {
  const robot = meltRobot()
  robot.scale.setScalar(1.35)
  // Drawing its shadow would mean drawing all the shadows again in every frame.
  for (const part of robot.children) part.castShadow = false
  return { shape: robot, tall: 1.3 }
}

export const TOOL_MODELS: Record<ToolKind, () => ToolModel> = { radar: radarBeam, robot: hotRobot }
