import type { Goal, PartKind } from '../builder/rules'
import type { WorldId } from '../world/worlds'
import type { TruthLevel } from './truth'

/**
 * What every place must supply: how it looks, what is true about it, and what each minigame needs.
 * Minigames read this and never ask which planet they are on, so a new place works in all of them.
 */

export type PlaceId =
  | 'moon'
  | 'mars'
  | 'vesta'
  | 'ceres'
  | 'venus'
  | 'mercury'
  | 'jupiter'
  | 'europa'
  | 'io'
  | 'ganymede'
  | 'callisto'
  | 'saturn'
  | 'titan'
  | 'enceladus'
  | 'mimas'
  | 'iapetus'
  | 'hyperion'
  | 'uranus'
  | 'miranda'
  | 'ariel'
  | 'umbriel'
  | 'titania'
  | 'oberon'
  | 'neptune'
  | 'triton'
  | 'pluto'
  | 'ruins'

/**
 * In the solar system, everything is real. Guesses must sound like guesses ("there could be...").
 * The alien ruins are the one made-up place: see `madeUp` below.
 */
export interface Fact {
  id: string
  title: string
  lat: number
  lon: number
  /** For something in a planet's rings: how far from its middle, where 1 is on the surface. */
  out?: number
  level: TruthLevel
  text: string
  /** Where it comes from. Required unless it is made up. */
  source?: string
  /** Makes this fact part of the photo mission. Without one, it is a spot to tap. */
  clue?: Clue
  /** A real picture of it, which pops up with the card. The file is src/photos/<id of the fact>.webp, four wide and three high. */
  photo?: Photo
}

/** The part of a fact that goes on a card. Facts about stars are only this, because they have no globe. */
export type Told = Pick<Fact, 'id' | 'title' | 'level' | 'text' | 'source' | 'photo'> & {
  /** Pops up instead of a photo. */
  drawing?: Drawing
}

/** A moving drawing of how people found something out that no camera can show. It never calls itself a photo. */
export interface Drawing {
  /** The star gets dimmer when a planet goes past it, or it wobbles when a planet tugs on it. */
  shows: 'dims' | 'wobbles'
  /** The color of the star. */
  star: string
  /** What is not the way it really is, in a few simple words. */
  note: string
  /** Says what happens in it, for someone who cannot see it. */
  alt: string
}

/** Everything on it must be true: a picture made from radar or on a computer never calls itself a photo. */
export interface Photo {
  /** What it really is. `photos` are many joined into one, and `model` is a 3D view a computer made from real pictures. */
  real: 'photo' | 'photos' | 'radar' | 'radio' | 'heat' | 'model'
  /** Whatever else is not the way our eyes would see it, or what to look at, in a few simple words. */
  note?: string
  /** Says what is in it, for someone who cannot see it. */
  alt: string
  credit: string
  /** The official page it comes from. */
  page: string
  /** Where its terms are, if it is not from NASA. NASA's own are free to use with a credit: https://www.nasa.gov/nasa-brand-center/images-and-media/ */
  terms?: string
}

/** Something he must find on the globe by looking for it. It has to be easy to recognize there. */
export interface Clue {
  /** Says what to look for, never where to tap. */
  text: string
  /** A small line drawing of it, as an SVG path in a 100 by 100 box. */
  sketch: string
  /**
   * Pictures with their middle inside any of these areas count. `size` is in degrees, from middle to edge.
   * The frame shows about 21 degrees each way, so with less than 16, something small could be in the frame and not count.
   */
  where: { lat: number; lon: number; size: number }[]
}

/** What every place has: a globe, and true things to find on it. This is all there is to a planet with no ground. */
export interface Sight extends Goal {
  id: PlaceId
  name: string
  /** Everything he must earn before the map lets him go. */
  requires?: PartKind[]
  /** Nobody ever found this place, because we made it up. Only its facts may be made up, and a badge says so all the time. */
  madeUp?: boolean
  /** The map only shows it once his giant dish has heard it. */
  secret?: boolean
  /** Worth a visit, but not on the way to anywhere. The map never sends him here. */
  sideTrip?: boolean
  /** For a moon: its planet. He goes there first, and then hops over without building another rocket. */
  moonOf?: PlaceId
  /** One of the worlds in the asteroid belt. The map shows the belt as one thing, until he taps it. */
  inBelt?: boolean
  /** The longitude to show first. */
  face: number
  welcome: string
  facts: Fact[]
  /** How he earns the prize here. */
  puzzle?: Puzzle
  /** Something to dig for, just for fun, where the puzzle is something else. */
  dig?: SideDig
  /** A door here opens only with every piece of the star map. */
  hasDoor?: boolean
}

/** What every puzzle has: a prize at the end, and the story of how he gets it. */
export interface Prize {
  intro: string
  /** Kept once he wins, and the name of the picture beside the story. */
  reward: PartKind
  /** Leave it out on moons where the real prize is a piece of the star map. Then the story only tells what people could do there. */
  rewardName?: string
  /** How what he did becomes the reward. */
  steps: string[]
  source: string
  /**
   * What the puzzle is like for one star, two stars and three stars, each harder than the one before. One star already
   * earns the prize. Leave it out if there is only one way to play.
   */
  levels?: readonly unknown[]
}

/** What is in the ground. */
export interface Ground {
  treasure: Treasure
  /** What makes digging here special. Leave it out for a plain dig. */
  twists?: DigTwist[]
  /** The ground is mostly ice, so the ice-melting robot can melt its way down here. Never set it for rock. */
  icy?: boolean
  /** How hard it is. Without one, it depends on how far from Earth it is. */
  level?: DigLevel
}

/** How hard a dig is. On top of the best dig, every board gets a few spare bars of battery. */
export interface DigLevel {
  /** Boards to clear in one dig, one below the other. He gets each tool only once for all of them. */
  boards: number
  /** On every board. */
  treasures: number
  /** About this many blocks have lights. */
  scans: number
  /** At least this many treasures only show up by combining the lights of two or more blocks. */
  tricky: number
  spare: number
}

export interface DigRules extends Prize, Ground {
  kind: 'dig'
}

/** A dig without a prize, at a place that has another puzzle. */
export interface SideDig extends Ground, Pick<Prize, 'intro' | 'steps' | 'source'> {
  /** The ground, where the place itself has none. */
  world?: World
}

/** Bouncing sunlight to ice in a crater that is always dark. Only for worlds that really have such ice. */
export interface MirrorRules extends Prize {
  kind: 'mirrors'
  /** One crater after another, for every star. */
  levels: Crater[][]
}

/** What is on the floor of a dark crater. More pieces also mean more ice and more rocks. */
export interface Crater {
  /** Mirrors he can put down. He needs them all. */
  mirrors: number
  /** Mirrors that are frozen stuck, so he has to plan around them. */
  stuck?: number
  /** Half window, half mirror: they split the light into two beams, and each beam has its own ice. */
  halves?: number
  /** For beginners: sending the light to as much ice as he can with every next mirror always works. */
  gentle?: boolean
}

/** Fold a sheet of space until all the stars of one color meet, without letting a black hole touch one. */
export interface FoldRules extends Prize {
  kind: 'fold'
  /** One map after another, for every star. */
  levels: SpaceMap[][]
}

/** A sheet of space, `size` squares wide and tall. */
export interface SpaceMap {
  size: number
  /** He needs them all, and always both sideways and up or down. */
  folds: 2 | 3
  /** Stars that have to meet. */
  gold: number
  /** Stars that have to meet somewhere else, because they must never touch the gold ones. */
  blue?: number
  /** Black holes. They must never touch a star. */
  holes?: number
  /** For beginners: every safe fold that lines stars up, or brings them together, leads to a way that works. */
  gentle?: boolean
  /** Of the first folds that look best right now, at most this many can still end well. From 0 to 1. The lower, the more he has to plan. */
  tricky?: number
}

/** Throw a probe past the planet, so that its gravity bends the path. For big planets made of gas. */
export interface SlingshotRules extends Prize {
  kind: 'slingshot'
  /** What is new for every star. */
  levels: SlingTwist[]
  /** The moons that get in the way. */
  moons: WorldId[]
  /** The next world, seen far away through the last gate: its color, and the color of its ring. */
  onward: { ball: string; ring: string }
}

/**
 * - `bend`: one ring at a time.
 * - `stop`: two rings with one throw, so both his aim and his pull have to be right.
 * - `orbit`: the ring goes around the planet with a moon, so he has to aim at where it will be.
 */
export type SlingTwist = 'bend' | 'stop' | 'orbit'

/** What is new on a small map for the rover. The maps are made in src/minigames/roverDeal.ts. */
export type RoverMap = 'rocks' | 'sand' | 'hills' | SunMap | LedgeMap
type SunMap = 'sun' | 'sunLater' | 'twoSuns' | 'sunClimb' | 'sunHills'
type LedgeMap = 'ledge' | 'ledgeWay' | 'ledgeHills' | 'ledgeSun' | 'ledgeSuns' | 'ledgeTop' | 'ledgeAll'

/** Plan a rover's whole way on a small map, and then watch it drive. */
export interface RoverRules extends Prize {
  kind: 'rover'
  /** What the rover brings back. It lies on top of the ground. */
  treasure: Treasure
  /** One map after another, for every star. */
  levels: RoverMap[][]
}

/** Ride the wind in a balloon. Only the height is his to pick, and the lowest one is too hot to stay in for long. */
export interface BalloonRules extends Prize {
  kind: 'balloon'
  /** How many steps the wind blows in one stretch, at each height from the ground up. It never blows back. */
  winds: number[]
  /** The color of the air at each of those heights. */
  air: string[]
  /** One part of the ride after another, for every star. */
  levels: BalloonPart[][]
}

/** What is in the air in one part of a balloon ride. */
export interface BalloonPart {
  /** How many steps it is across. A short one is quicker, and a bit easier. Leave this out for a whole course, which is 12. */
  wide?: number
  /** The best way needs no more taps than this. Leave it out for a whole course. */
  picks?: number
  /** Air to catch in jars. */
  samples: number
  /** Dark clouds of acid, only up high. Leave them out where the clouds are not acid. */
  storms?: number
  /** Rising or sinking air, which carries him one height up or down for free. He needs it, because the gas alone is not enough. */
  drafts?: number
  /** A little robot to drop on a target. The wind blows it along while it falls. */
  robot?: boolean
  /** His ship waits at the end, at one of the heights. */
  ship?: boolean
  /** For beginners: going for the next air always works, unless a red cross is in the way. */
  gentle?: boolean
}

/** Breaking up ice in the rings of a planet, with chain reactions. Only for a planet with rings made of ice. */
export interface RingRules extends Prize {
  kind: 'rings'
  /** One board after another, for every star. */
  levels: IceBoard[][]
}

/** One board: chunks of ice in round lanes. A chunk that breaks throws pieces all four ways, and they break the next ones. */
export interface IceBoard {
  /** Snowballs to throw. He needs them all. */
  throws: number
  chunks: number
  /** How many of the chunks need two hits. */
  solid: number
  /** Little moons, which pieces of ice bounce off. */
  moons?: number
  /** After every snowball, the lanes go around a bit. The ones close to the planet go farther, as in real rings. */
  turning?: boolean
  /** For the first board of all: he has to start in the middle ring, and its pieces hit ice in the rings on both sides. */
  crossing?: boolean
  /** With several snowballs: the biggest crash is a good way to start. Without this, it never is, so he has to think about the next snowball too. */
  bigFirst?: boolean
}

/** Turn a wheel full of diamonds, so that everything in it tumbles. For worlds where it could rain diamonds. */
export interface RollRules extends Prize {
  kind: 'roll'
  /** One wheel after another, for every star. */
  levels: Wheel[][]
}

/** What is in a wheel. */
export interface Wheel {
  /** How many squares fit across. */
  size: number
  /** The fewest turns that win it. */
  turns: number
  walls: number
  diamonds: number
  /** Holes so hot that diamonds are gone in a puff. */
  hot?: number
  /** Loose rocks, which he cannot do without. */
  rocks?: number
  /** A rock has to close a hot hole. */
  plug?: boolean
  /** Stinky bubbles. They float up when everything else falls down, and have a hole of their own. */
  bubbles?: number
  /** For beginners: it is enough to follow the dots, which show where the next turn leads. */
  gentle?: boolean
}

/** Find a world that nobody can see, from the way it tugs on balls of ice. Neptune was really found like that. */
export interface TugRules extends Prize {
  kind: 'tug'
  /** One star map after another, for every star. */
  levels: StarMap[][]
}

/** What is on a star map. */
export interface StarMap {
  /** Balls of ice that the hidden world tugged out of their rings. */
  tugs: number
  /** Balls of ice that were tugged by a big planet he can see. They say nothing about the hidden one. Zero still shows the planet. */
  seen?: number
  /** Probes he can drop himself. They get tugged too, so he has to choose good spots. */
  probes?: number
  /** Balls of ice that were tugged last night. The hidden world moves one step every night, so `tugs` and `probes` only show where it is tonight. */
  before?: number
  /** How many nights from now he has to find it, because of clouds. One night if left out. */
  ahead?: number
  /** Looks through the telescope. Three if left out. Fewer stop him from trying every place where lines cross. */
  looks?: number
}

/** Plan every picture of one flight past a world and its moons, before the probe gets there. Only for Pluto so far. */
export interface FlybyRules extends Prize {
  kind: 'flyby'
  /** One flight after another, for every star. */
  levels: Flyby[][]
}

/** One flight past Pluto. */
export interface Flyby {
  /** How many places along the way there are to take a picture from. */
  stops: number
  /** How far the camera turns from one stop to the next, in degrees. */
  turn: number
  /** What he needs pictures of. The heart only counts when it faces the probe. */
  wishes: ('charon' | 'styx' | 'nix' | 'kerberos' | 'hydra' | 'heart')[]
  /** How many pictures he can take. With fewer than wishes, two of them have to fit in one. Otherwise, two never do. */
  film: number
  /** For beginners: going from stop to stop and taking any picture in the light always works. */
  gentle?: boolean
  /** Or else: how often someone who never looks ahead may win, from 0 to 1. Lower is harder. */
  luck?: number
  /** There are always at least this many plans that work. */
  ways: number
}

/** Every kind of puzzle. Each has a screen in src/minigames/puzzles.ts and button words in src/content/puzzleWords.ts. */
export type Puzzle = DigRules | MirrorRules | SlingshotRules | RoverRules | BalloonRules | RingRules | RollRules | TugRules | FlybyRules | FoldRules

/** A place with ground to stand on. */
export interface Place extends Sight {
  world: World
  puzzle: Puzzle
}

/**
 * What makes a dig special. The first ones are for real worlds, where something like it really happens.
 * - `tough`: one layer of hard rock that takes two taps.
 * - `boom`: buried boom boxes that blow up everything around them, which saves battery.
 * - `gas`: blocks that drain the battery and blow dirt back into the holes. Dig around them. Only for places where gas
 *   really shoots out of the ground, or where scientists think it could.
 * - `sand`: loose blocks that fall down into the holes below them.
 * - `ooze`: soft ice that slowly closes the holes in it again.
 * - `dark`: he only sees the lights close to the holes. For craters where the Sun never shines.
 * - `gates`: two little gates. Digging up one opens the other, too.
 *
 * And these are for the made-up worlds at other stars, on planets that are really solid:
 * - `slide`: after every third tap, two layers slide sideways, one each way.
 * - `burrow`: little animals that run off in a straight line when he taps them, and dig a tunnel.
 * - `lava`: it comes up from below and swallows one layer after the other.
 */
export type DigTwist = 'tough' | 'boom' | 'gas' | 'sand' | 'ooze' | 'dark' | 'gates' | 'slide' | 'burrow' | 'lava'

/** What a place is like to stand on. */
export interface World {
  ground: string
  rock: string
  /** The soil from top to bottom, one color for each row of blocks. */
  layers: [string, string, string, string]
  /** The dark behind the blocks. */
  cave: string
  sky: 'space' | 'mars' | 'venus' | 'titan'
  /** Color of the air far away. Leave it out where there is no air. */
  haze?: string
  /** Who helps him on the ground. Leave it out for the astronaut. */
  explorer?: 'robot'
}

/** Something buried in the ground. */
export interface Treasure {
  /** Fits in "Dig for ...!" */
  name: string
  color: string
  glow: string
  /** The lights that count nearby treasure are this color. Pick a light one: they sit on a dark panel. */
  clue: string
}

/** Earned on Ceres. It is not a rocket part: rockets to places that require it fill up on Ceres and leave from there. */
export const FUEL_STOP = 'fuelStop' as string as PartKind

/**
 * Earned at Jupiter. It is not a rocket part either: trips to places that require it start with a swing around Jupiter,
 * the way the Voyagers got to Saturn.
 */
export const SLINGSHOT = 'slingshot' as string as PartKind

/** Earned on Jupiter's moons. These two help him dig: see src/minigames/digTools.ts. */
export const MELT_PROBE = 'meltProbe' as string as PartKind
export const ICE_RADAR = 'iceRadar' as string as PartKind
/** On the other moons, the real prize is a piece of the star map (src/travel/pieces.ts). These name the pictures in their stories. */
export const SULFUR_BRICKS = 'sulfurBricks' as string as PartKind
export const MOON_BASE = 'moonBase' as string as PartKind

export const DRAGONFLY = 'dragonfly' as string as PartKind
export const JET_CATCHER = 'jetCatcher' as string as PartKind
export const WOBBLE_WATCHER = 'wobbleWatcher' as string as PartKind
export const RING_CAMERA = 'ringCamera' as string as PartKind
export const STATIC_CATCHER = 'staticCatcher' as string as PartKind

/** Earned at Saturn. This one is a rocket part. */
export const NUCLEAR_BATTERY: PartKind = 'nuclearBattery'

export const JET_PACK = 'jetPack' as string as PartKind
export const SODA_MAKER = 'sodaMaker' as string as PartKind
export const TOOL_PRINTER = 'toolPrinter' as string as PartKind
export const QUAKE_LISTENER = 'quakeListener' as string as PartKind
export const WATER_TELESCOPE = 'waterTelescope' as string as PartKind

/** Earned at Neptune. This one is a rocket part. */
export const FUSION_ENGINE: PartKind = 'fusionEngine'

/** Earned on Triton. His camera shows which way to turn after a wrong picture, and one look through the telescope shows more. */
export const COLD_CAMERA = 'coldCamera' as string as PartKind

/** Earned at Pluto. It is not a rocket part: it stands on Earth, and lets him hear robots that are farther away than Pluto. */
export const BIG_DISH = 'bigDish' as string as PartKind

/** Earned at the ruins. Made up: it will take him to other stars. It is not in any tray. */
export const WARP_DRIVE = 'warpDrive' as string as PartKind

export const ICE: Treasure = { name: 'ice', color: '#8fe6f2', glow: '#1a8fb0', clue: '#9fe4f7' }
