import type { OutcomeKind, PartKind } from '../builder/rules'
import type { Line } from '../narration/narrator'
import type { PlaceId, RocketGoal } from './places'

const line = (id: string, text: string): Line => ({ id, text })

type UranusKeepsake = 'jetPack' | 'sodaMaker' | 'toolPrinter' | 'quakeListener' | 'waterTelescope'
/** Things he earns that are not rocket parts, so they never snap on. */
type KeepsakeKind = 'fuelStop' | 'slingshot' | 'dragonfly' | 'jetCatcher' | 'wobbleWatcher' | 'ringCamera' | 'staticCatcher' | 'meltProbe' | 'sulfurBricks' | 'iceRadar' | 'moonBase' | 'coldCamera' | 'bigDish' | 'warpDrive' | UranusKeepsake

/** What each part is called and what it does, said when it snaps on for the first time. */
export const PART_INFO: Record<PartKind, { name: string; about: Line }> & Record<KeepsakeKind, { name: string }> = {
  engine: { name: 'Engine', about: line('part-engine', 'An engine! Fire shoots down, and the rocket goes up.') },
  ionEngine: {
    name: 'Ion engine',
    about: line('part-ion', 'An ion engine! It carries its own gas. It pushes softly, but for a very long time.'),
  },
  fuel: { name: 'Fuel', about: line('part-fuel', 'Fuel! This is what burns.') },
  iceFuel: { name: 'Ice fuel', about: line('part-ice', 'Ice fuel! It is light, so you go farther.') },
  marsFuel: { name: 'Mars fuel', about: line('part-mars', 'Mars fuel! You made it from ice and air.') },
  oxygen: { name: 'Oxygen', about: line('part-oxygen', 'Oxygen! Fire needs it, and there is no air in space.') },
  cabin: { name: 'Cabin', about: line('part-cabin', 'The cabin! This is where you sit.') },
  fins: { name: 'Fins', about: line('part-fins', 'Fins! They keep you flying straight.') },
  booster: { name: 'Booster', about: line('part-booster', 'A booster! Extra push. Do you need one on each side?') },
  separator: {
    name: 'Splitter',
    about: line('part-separator', 'A splitter! It drops the empty part, so you get lighter. Put a new engine on top!'),
  },
  sunShield: {
    name: 'Sun shield',
    // https://science.nasa.gov/mission/messenger/
    about: line('part-sun-shield', 'A Sun shield! We stay cool behind it. A real robot named Messenger had one too, when it flew to Mercury.'),
  },
  solarWings: {
    name: 'Solar wings',
    about: line('part-solar-wings', 'Giant solar wings! They catch sunlight and make electricity, even where the Sun looks small.'),
  },
  nuclearBattery: {
    name: 'Nuclear battery',
    // https://science.nasa.gov/planetary-science/programs/radioisotope-power-systems/
    about: line('part-nuclear-battery', 'A nuclear battery! The stuff inside stays warm for years and years, and the heat makes electricity. It works even in the dark!'),
  },
  fusionEngine: {
    name: 'Fusion engine',
    // https://www.nasa.gov/directorates/stmd/niac/fusion-enabled-pluto-orbiter-and-lander/
    about: line('part-fusion', 'A fusion engine! It works like a tiny Sun in a bottle. It is heavy, but it goes farther than anything else, even in the dark!'),
  },
  lightSail: {
    name: 'Light sail',
    // https://www.nasa.gov/mission/acs3/
    about: line('part-light-sail', 'A light sail! Sunlight pushes it, so it needs no fuel. But it only works up in space, and it can’t pull heavy things.'),
  },
  fuelStop: { name: 'Fuel stop' },
  slingshot: { name: 'Gravity slingshot' },
  meltProbe: { name: 'Ice-melting robot' },
  sulfurBricks: { name: 'Sulfur bricks' },
  iceRadar: { name: 'Ice radar' },
  moonBase: { name: 'Moon base' },
  dragonfly: { name: 'Dragonfly robot' },
  jetCatcher: { name: 'Spray catcher' },
  wobbleWatcher: { name: 'Wobble watcher' },
  ringCamera: { name: 'Ring camera' },
  staticCatcher: { name: 'Zap catcher' },
  jetPack: { name: 'Jet pack' },
  sodaMaker: { name: 'Soda machine' },
  toolPrinter: { name: 'Tool printer' },
  quakeListener: { name: 'Quake listener' },
  waterTelescope: { name: 'Liquid telescope' },
  coldCamera: { name: 'Super-cold camera' },
  bigDish: { name: 'Giant space dish' },
  warpDrive: { name: 'Warp drive' },
}

export const OUTCOME_LINES: Record<Exclude<OutcomeKind, 'ok' | 'short'>, Line> = {
  empty: line('out-empty', 'Drag a piece over here to start building. Try an engine!'),
  noCabin: line('out-nocabin', 'Wait! Where do I sit? Add a cabin!'),
  noEngine: line('out-noengine', 'Click. Nothing happened! Put an engine at the bottom.'),
  noFuel: line('out-nofuel', 'Puff! There is nothing to burn. Add fuel!'),
  noOxygen: line('out-nooxygen', 'Puff! Fire needs oxygen. Add a blue tank!'),
  hotSeat: line('out-hotseat', 'Kaboom! That engine burned our own tank. Take it off, or put a splitter under it!'),
  tooWeak: line('out-tooweak', 'It pushes as softly as a sheet of paper! Put a big engine under it, to lift us up.'),
  ionStuck: line('out-ionstuck', 'The ion engine is stuck inside! Put a splitter under it, so the bottom can fall away.'),
  sailStuck: line('out-sailstuck', 'The sail has no room to open! Put a splitter under it, so the bottom can fall away.'),
  spaceOnly: line('out-spaceonly', 'The fusion engine only works up in space! Put a big engine under it, to lift us up.'),
  fusionStuck: line('out-fusionstuck', 'The fusion engine is stuck inside! Put a splitter under it, so the bottom can fall away.'),
  tooHot: line('out-toohot', 'Ouch, hot, hot, hot! We got too close to the Sun. Put a Sun shield on top!'),
  tooDim: line('out-toodim', 'The ion engine fell asleep! It needs more sunlight out here. Add giant solar wings!'),
  tooDark: line('out-toodark', 'The ion engine fell asleep! It is too dark out here, even for solar wings. Add the nuclear battery!'),
  tooHeavy: line('out-heavy', 'Oof! Too heavy! We need more push, or fewer pieces.'),
  lopsided: line('out-lopsided', 'Whoa! One side pushed harder. Put a booster on the other side too!'),
  wobbly: line('out-wobbly', 'Wibble, wobble! Fins help a rocket fly straight.'),
}

/** "Help me" gives the place's idea first, and then one step at a time. */
export const HINT_LINES = {
  add: line('hint-add', 'Try this piece next. See where it glows?'),
  remove: line('hint-remove', 'This piece is in the way. Tap it to take it off!'),
  ready: line('hint-ready', 'This rocket can make it! Press Launch!'),
} satisfies Record<string, Line>

/** Said when he gets there. */
export const STAR_LINES = {
  all: line('stars-all', 'Wow, three stars! You didn’t waste a single piece!'),
  boosters: line('stars-boosters', 'We made it! But boosters are heavy. Can you get here without them, for more stars?'),
  tanks: line('stars-tanks', 'We made it! But all those tanks are heavy. Can you use fewer, for more stars?'),
  pieces: line('stars-pieces', 'We made it! But we did not need every piece. Can you leave something out, for more stars?'),
  again: line('stars-again', 'We made it, and nothing was wasted! Fly it again to win all the stars!'),
} satisfies Record<string, Line>

export const SPACE_LINES = {
  sail: line('space-sail', 'Look, our giant sail! Sunlight pushes on it, very softly, and it never runs out!'),
  fusion: line('space-fusion', 'Wow, look at that glow! It works like a tiny Sun. Nobody has built a real one yet, but scientists have plans!'),
  ion: line('space-ion', 'We’re in space! See the blue glow? It pushes softly, but it can keep going for years!'),
} satisfies Record<string, Line>

export const SHORT_LINES: Record<RocketGoal, Line> = {
  moon: line('short-moon', 'So close! We ran out of fuel. Can you fit a bit more?'),
  mars: line('short-mars', 'So close! Those empty tanks are heavy. What could we drop on the way up?'),
  vesta: line('short-vesta', 'So close! Which fuel should burn first? And do we need more push?'),
  ceres: line('short-ceres', 'So close! Did you use the ion engine? It works best up in space.'),
  jupiter: line('short-jupiter', 'So close! Do we need more fuel, or better fuel?'),
  saturn: line('short-saturn', 'So close! The ion engine ran out of gas. What if we had another one?'),
  uranus: line('short-uranus', 'So close! Can we drop more empty parts on the way up?'),
  neptune: line('short-neptune', 'So close! A light sail flies best when the rocket is light. When should we open it?'),
  pluto: line('short-pluto', 'So close! Which engine goes the very farthest? And did you drop all the empty parts?'),
  ruins: line('short-ruins', 'So close! We need the very best of everything. And what should go last?'),
  venus: line('short-venus', 'So close! Some fuel takes us farther than other fuel. Which tanks would you pick?'),
  mercury: line('short-mercury', 'So close! We need a better brake for the end. Which fuel is the best one?'),
}

export const HANGAR_LINES: Record<RocketGoal, Line> = {
  moon: line('hangar-moon', 'Let’s build a rocket to the Moon! Drag the pieces over, or just tap them.'),
  mars: line('hangar-mars', 'Mars is far away, and we only have these pieces. How can we get there?'),
  vesta: line('hangar-vesta', 'Vesta is even farther than Mars! We have two kinds of fuel now. Which one goes where?'),
  ceres: line('hangar-ceres', 'Ceres is the farthest yet! Can you find a good job for your new ion engine?'),
  jupiter: line('hangar-jupiter', 'Next stop, Jupiter! The Sun looks tiny out there, so its light is weak. How can we help our ion engine?'),
  saturn: line('hangar-saturn', 'Saturn is twice as far away as Jupiter! Jupiter will give us a push, but we still have a long way to go. Look, you have two ion engines!'),
  uranus: line('hangar-uranus', 'A robot needed more than eight years to get to Uranus! What could take us there?'),
  // Voyager 2: https://science.nasa.gov/mission/voyager/
  neptune: line('hangar-neptune', 'Neptune is the farthest planet of all! A real robot needed twelve years to get there. What could take us that far?'),
  // https://science.nasa.gov/mission/new-horizons/
  pluto: line('hangar-pluto', 'Pluto is super far away! Even a really fast robot needed more than nine years. What could take us that far? Look, you have a fusion engine now!'),
  ruins: line('hangar-ruins', 'Something is beeping out there, even farther away than Pluto! Look, now you have two fusion engines! What else will help?'),
  venus: line('hangar-venus', 'Venus is closer to the Sun than we are. Which fuel should we take to get there?'),
  // https://science.nasa.gov/mission/messenger/
  mercury: line('hangar-mercury', 'Mercury is right beside the Sun! It gets super hot, and the Sun pulls us in faster and faster. What do we need?'),
}

/** Said on the main map when he can go here next. Two of these can follow each other. Side trips are never next. */
export const NEXT_LINES: Partial<Record<PlaceId, Line>> = {
  moon: line('map-first', 'Where should we go? Tap the Moon!'),
  mars: line('map-mars-open', 'You have ice fuel! Now you can reach Mars. Tap it!'),
  vesta: line('map-vesta-open', 'Now you can fly past Mars, to the asteroid belt! Tap it!'),
  ceres: line('map-ceres-open', 'Next is Ceres, the biggest world in the asteroid belt. Tap the belt to find it!'),
  jupiter: line('map-jupiter-open', 'You have a fuel stop and giant solar wings! Now we can fly all the way to Jupiter. Tap it!'),
  europa: line('map-europa-open', 'Jupiter has an icy moon named Europa. What could be hiding under the ice? Tap Jupiter to find it!'),
  saturn: line('map-saturn-open', 'You know the gravity slingshot! Now Jupiter can throw us all the way to Saturn. Tap it!'),
  titan: line('map-titan-open', 'Saturn has a moon with thick orange air! What is hiding under it? Tap Saturn to find Titan!'),
  uranus: line('map-uranus-open', 'Now we can fly super far, all the way to Uranus! It is the planet that lies on its side. Tap it!'),
  miranda: line('map-miranda-open', 'Uranus has a little moon with a giant cliff! Tap Uranus to find Miranda!'),
  neptune: line('map-neptune-open', 'Now we can fly to Neptune, the farthest planet of all! Tap it!'),
  triton: line('map-triton-open', 'Neptune has a moon that shoots smoke into the sky! Tap Neptune to find Triton!'),
  pluto: line('map-pluto-open', 'We can fly all the way to Pluto now! It is tiny, and it has a giant heart. Tap Pluto!'),
  ruins: line('map-beep', 'Beep, beep! Something is calling from the Kuiper Belt, a giant ring of icy worlds. What could it be? Tap the question marks!'),
  venus: line('map-venus-open', 'You can fly to Venus now, the hottest planet of all! Tap Venus!'),
  mercury: line('map-mercury-open', 'You have a Sun shield! Now you can visit Mercury, the closest planet to the Sun. Tap it!'),
}

/** Said instead when he has been there, but still has to win its prize. */
export const BACK_LINES: Partial<Record<PlaceId, Line>> = {
  jupiter: line('map-jupiter-back', 'Jupiter has something new to try! Can you throw a probe with its gravity? Tap Jupiter!'),
  saturn: line('map-saturn-back', 'There is still ice to crash in the rings of Saturn! Tap Saturn!'),
  uranus: line('map-uranus-back', 'There are still diamonds to catch at Uranus! Tap Uranus!'),
  neptune: line('map-neptune-back', 'There is a mystery to solve at Neptune! Can you find a hidden world? Tap Neptune!'),
  ruins: line('map-ruins-back', 'The giant gate in the ruins is still asleep. Can you wake it up? Tap the ruins!'),
}

/** Said up close instead, when he can go here next. */
export const CLOSE_LINES: Partial<Record<PlaceId, Line>> = {
  vesta: line('map-vesta-close', 'Here is the asteroid belt! Tap Vesta!'),
  ceres: line('map-ceres-close', 'You have an ion engine! Now you can reach Ceres. Tap it!'),
  // Moons are open too, while he still has to win the prize here.
  jupiter: line('map-jupiter-close', 'Here are Jupiter and its moons! Tap Jupiter to throw a probe with its gravity, or pick a moon to visit!'),
  saturn: line('map-saturn-close', 'Here are Saturn and five of its moons! Tap Saturn to crash some ice, or pick a moon to visit!'),
  uranus: line('map-uranus-close', 'Here are Uranus and its five big moons! Tap Uranus to catch diamonds, or pick a moon to visit!'),
  neptune: line('map-neptune-close', 'Here are Neptune and its moon Triton! Tap Neptune to be a planet detective, or tap Triton to visit it!'),
}

const MOON_LOCKED = line('map-moon-locked', 'That is one of Jupiter’s moons. Go to Jupiter first!')
const SATURN_MOON_LOCKED = line('map-saturn-moon-locked', 'That is one of Saturn’s moons. Go to Saturn first!')
const URANUS_MOON_LOCKED = line('map-uranus-moon-locked', 'That is one of the moons of Uranus. Go to Uranus first!')

/** Said when he taps a place he cannot reach yet. The Moon is always open, and the ruins only show up once he can go. */
export const LOCKED_LINES: Record<Exclude<PlaceId, 'moon' | 'ruins'>, Line> = {
  mars: line('map-mars-locked', 'Mars is too far for now. Find better fuel on the Moon first!'),
  // He hears this when he taps the whole belt, because Vesta comes first there.
  vesta: line('map-vesta-locked', 'The asteroid belt is even farther than Mars. Explore the Moon and Mars first!'),
  ceres: line('map-ceres-locked', 'Ceres is even farther than Vesta. Explore Vesta first!'),
  jupiter: line('map-jupiter-locked', 'Jupiter is super far away! We need a fuel stop on Ceres, and giant solar wings from Mercury.'),
  europa: MOON_LOCKED,
  io: MOON_LOCKED,
  ganymede: MOON_LOCKED,
  callisto: MOON_LOCKED,
  saturn: line('map-saturn-locked', 'Saturn is too far for our rocket. We need a big push! Learn the gravity slingshot at Jupiter first.'),
  titan: SATURN_MOON_LOCKED,
  enceladus: SATURN_MOON_LOCKED,
  mimas: SATURN_MOON_LOCKED,
  iapetus: SATURN_MOON_LOCKED,
  hyperion: SATURN_MOON_LOCKED,
  uranus: line('map-uranus-locked', 'Uranus is super, super far away, and it is dark out there! Get the nuclear battery at Saturn first.'),
  miranda: URANUS_MOON_LOCKED,
  ariel: URANUS_MOON_LOCKED,
  umbriel: URANUS_MOON_LOCKED,
  titania: URANUS_MOON_LOCKED,
  oberon: URANUS_MOON_LOCKED,
  neptune: line('map-neptune-locked', 'Neptune is the farthest planet of all! We need something better to get there. Win the light sail at Uranus first.'),
  triton: line('map-triton-locked', 'That is Triton, the biggest moon of Neptune. Go to Neptune first!'),
  pluto: line('map-pluto-locked', 'Pluto is super, super far away! Solve the mystery at Neptune first, and win the fusion engine.'),
  venus: line('map-venus-locked', 'Venus is too far for now. Find better fuel on the Moon first!'),
  mercury: line('map-mercury-locked', 'It is much too hot next to the Sun! Explore Venus first, and earn a Sun shield.'),
}

/** Said instead when this is the only thing still missing for a place that needs several. */
export const ALMOST_LINES: Partial<Record<PartKind | 'fuelStop', Line>> = {
  fuelStop: line('map-almost-fuel-stop', 'You have the solar wings! Now build a fuel stop on Ceres, and we can fly to Jupiter.'),
  solarWings: line('map-almost-solar-wings', 'You have the fuel stop! But the Sun looks tiny at Jupiter. Get giant solar wings on Mercury first!'),
}

export const MAP_LINES = {
  explore: line('place-explore', 'Look around as long as you like! When you are ready to go, tap “Where next?”'),
  exploreMoons: line('place-explore-moons', 'Look around as long as you like! When you are ready to go, tap “Visit a moon!”'),
  flyAgain: line('fly-again', 'Do you want to build a rocket, and fly here again?'),
  earth: line('map-earth', 'That’s Earth. That’s where we live!'),
  sun: line('map-sun', 'That’s the Sun. Way too hot to visit!'),
  // https://science.nasa.gov/science-research/heliophysics/nasas-parker-solar-probe-makes-history-with-closest-pass-to-sun/
  parker: line('map-parker', 'That’s the Sun! A real robot named Parker flew closer to it than anything else ever has. It hides behind a shield too!'),
  real: line('map-real', 'This is how far apart they really are! The planets are too tiny to see, so each circle is a zoomed-in picture. Slide the map to fly farther out!'),
  // At the speed of Voyager 1: https://science.nasa.gov/mission/voyager/
  nextStar: line('map-next-star', 'Wow, you made it past Pluto! The next star is still so far away, a robot would need more than seventy thousand years to get there.'),
  allDone: line('map-all-done', 'You have been everywhere we can go so far! Where do you want to go again?'),
  belt: line('map-belt', 'Here are Vesta and Ceres, in the asteroid belt! Which one do you want to visit?'),
  stars: line('map-stars', 'You have a warp drive now! It can take you all the way to another star. Tap “To the stars!”'),
  dish: line('map-dish', 'That is your giant dish on Earth! It can hear robots far past Pluto. Tap “Show the real size”, and find them!'),
  robots: line('map-robots', 'Your giant dish can hear three robots, way out past Pluto! Slide the map to find them, and tap them to say hello.'),
  farther: line('map-farther', 'Nothing we ever made has gone farther than this! But your giant dish can listen even farther. Hmm, what else is out there?'),
  zoomed: line('map-zoomed', 'Here is Earth and the Moon, the real way. Thirty Earths would fit in between!'),
} satisfies Record<string, Line>

/** The alien star map, and the strange pieces he digs up on the moons. They are the only made-up things before the ruins, and he hears that once, with the first piece. */
export const STAR_MAP_LINES = {
  first: line('piece-first', 'Hey, what is that? You found a strange, shiny piece with a glowing line on it! The moon is real, but this part is made up. Are there more pieces like it?'),
  another: line('piece-another', 'Look, another strange piece was hiding here! Let’s put it on the star map.'),
  enough: line('piece-enough', 'You have twelve pieces! That is enough to see where the lines go. Open the star map!'),
  last: line('piece-last', 'That is the very last piece! You found every single one!'),
  intro: line('star-map-intro', 'Wow, the strange pieces fit together! It is a star map! Who could have made it?'),
  // https://science.nasa.gov/mission/voyager/frequently-asked-questions/
  voyager: line('star-map-voyager', 'Real robots carry a map a bit like this! Both Voyagers have one, and its lines show where our Sun is.'),
  more: line('star-map-more', 'We need more pieces to see where the lines go. Tap an empty spot to find out which moon is hiding one!'),
  cross: line('star-map-cross', 'Now follow the lines! They all point to the same spot. Can you tap where they cross?'),
  miss: line('star-map-miss', 'The lines don’t cross there. Follow one with your finger, and then another!'),
  right: line('star-map-right', 'Yes! All the lines cross right there!'),
  listen: line('star-map-listen', 'But what is out there? We need something that can listen really, really far. Maybe there is something at Pluto that can help!'),
  // The belt and its icy worlds are real, and Pluto is one of them: https://science.nasa.gov/solar-system/kuiper-belt/facts/
  beep: line('star-map-beep', 'Shh, listen! Your giant dish hears a beep from that spot. It comes from the Kuiper Belt, way out past Neptune! What could it be?'),
  found: line('star-map-found', 'You found this piece already! See how its line glows?'),
  all: line('star-map-all', 'You have every single piece! There is a round door in the ruins that is just as big as this map!'),
  far: line('star-map-far', 'A piece goes here, but that moon is still too far away. Keep exploring!'),
  go: line('map-star-map', 'You have enough strange pieces to see where the lines go! Tap the star map!'),
  hunt: line('map-more-pieces', 'There are still strange pieces hiding on the moons! Tap the star map to see where.'),
} satisfies Record<string, Line>

/** Said when he taps the empty spot of a piece that he can go and get. */
export const PIECE_LINES: Partial<Record<PlaceId, Line>> = Object.fromEntries(
  (['Europa', 'Io', 'Ganymede', 'Callisto', 'Titan', 'Enceladus', 'Mimas', 'Iapetus', 'Hyperion', 'Miranda', 'Ariel', 'Umbriel', 'Titania', 'Oberon', 'Triton'] as const).map((name) => {
    const id = name.toLowerCase()
    return [id, line(`piece-${id}`, `One of the pieces is hiding on ${name}! Let’s go and find it!`)]
  }),
)

/** Said up close to a planet with moons. */
export const MOON_LINES: Partial<Record<PlaceId, Line>> = {
  jupiter: line('map-moons', 'Jupiter has four big moons! Which one do you want to visit?'),
  // 293 at the last count: https://science.nasa.gov/saturn/moons/
  saturn: line('map-saturn-moons', 'Saturn has almost 300 moons! Here are five of the best ones. Which one do you want to visit?'),
  // 29 in 2026: https://science.nasa.gov/uranus/moons/facts/
  uranus: line('map-uranus-moons', 'Uranus has more than twenty moons, and here are the five big ones! Which one do you want to visit?'),
  // https://science.nasa.gov/neptune/moons/
  neptune: line('map-neptune-moons', 'Neptune has sixteen moons, but Triton is a giant next to all the others! Do you want to visit it?'),
}

/** What the robots past Pluto say when he taps them. */
export const ROBOT_LINES = {
  // https://science.nasa.gov/missions/new-horizons/nasas-new-horizons-spacecraft-wakes-from-hibernation-in-good-health/
  newHorizons: line('robot-new-horizons', 'Beep, beep! That is New Horizons! It took the real pictures of Pluto, and then it just kept on flying.'),
  // https://science.nasa.gov/mission/voyager/
  voyager2: line('robot-voyager-2', 'Beep, beep! That is Voyager Two! It is the only robot that ever visited Uranus and Neptune.'),
  // https://science.nasa.gov/mission/voyager/where-are-voyager-1-and-voyager-2-now/
  voyager1: line('robot-voyager-1', 'Beep, beep! That is Voyager One, the farthest robot of all! Its radio whisper takes a whole day to get here.'),
} satisfies Record<string, Line>

/** The photo mission: finding things on a globe. */
export const HUNT_LINES = {
  intro: line('hunt-intro', 'Photo mission! Turn the world until you see it in the frame. Then press Snap! Wrong pictures use up your film.'),
  hot: line('hunt-hot', 'Ooh, hot! So close! Move just a little.'),
  warm: line('hunt-warm', 'Warm! It is not far from here.'),
  cold: line('hunt-cold', 'Ooh, chilly! Try a different side.'),
  arrow: line('hunt-arrow', 'Your super-cold camera sees a faint glow! Follow the arrow.'),
  lost: line('hunt-lost', 'Oops! No more film. We took too many silly pictures! Here is a bigger roll. Try again!'),
  clouds: line('hunt-clouds', 'All I see is clouds! Radar can look right through them. Press the radar button!'),
  radar: line('hunt-radar', 'Beep, beep! Radar goes through the clouds. Now we can see the ground!'),
  real: line('hunt-real', 'Look! This is a real photo!'),
  won: line('hunt-won', 'You did it! You took every picture. Look, something new popped up. Tap it!'),
} satisfies Record<string, Line>

export const DIG_LINES = {
  buried: line('dig-buried', 'You have to dig down to that one first!'),
  hint: line('dig-hint', 'Look for the sparkle!'),
  lights: line('dig-lights', 'See the lights? One light means one treasure is touching that block. Two lights mean two! Dark means none.'),
  tough: line('dig-tough', 'Tough rock! That takes two hits.'),
  boomBoxes: line('dig-boom-boxes', 'See the red boom boxes? One tap breaks lots of blocks. That saves battery!'),
  kaboom: line('dig-kaboom', 'Kaboom! That broke everything around it!'),
  gas: line('dig-gas', 'Careful! Blocks that puff gas drain your battery. Dig around those!'),
  whoosh: line('dig-whoosh', 'Whoosh! The gas drained your battery and blew dirt back in!'),
  empty: line('dig-empty', 'Uh-oh! The drill ran out of battery! Now you can see where the treasure was. Try a new spot!'),
  parts: line('dig-parts', 'This is a big dig, with two parts! First clear this one, and then the one below it.'),
  deeper: line('dig-deeper', 'Wow, there is even more, deeper down! Keep going!'),
  radar: line('dig-radar', 'Your ice radar can help here! Press its button, then tap a spot. It shows what is hiding under there!'),
  robot: line('dig-robot', 'Your ice-melting robot can help here! Press its button, then tap a spot. It melts all the way down, and uses no battery!'),
  aim: line('dig-aim', 'Now tap a spot!'),
  radarFound: line('dig-radar-found', 'Look, it is glowing! There is treasure in there!'),
  radarNothing: line('dig-radar-nothing', 'No treasure there! Now you know where not to dig.'),
  robotLeft: line('dig-robot-left', 'The battery is empty! But your robot can still help!'),
  sand: line('dig-sand', 'See the loose sand? It falls down into every hole below it! Dig around it, or take the sand away first.'),
  sandFell: line('dig-sand-fell', 'Oh no, the sand fell in!'),
  ooze: line('dig-ooze', 'Careful, the shiny ice is soft! With every tap, your holes in it get smaller, until they are closed. So think about your way first!'),
  oozed: line('dig-oozed', 'Look, the soft ice closed your hole again!'),
  dark: line('dig-dark', 'It is so dark in here! You only see the lights close to your holes. Every new hole shows you more!'),
  gates: line('dig-gates', 'See the two little gates? Tap one, and the other one opens, too! Then you can dig over there!'),
  through: line('dig-through', 'Whoosh! In at one gate, and out at the other!'),
} satisfies Record<string, Line>

/** For puzzles that can be won again in a harder way. */
export const PUZZLE_STAR_LINES = {
  first: line('puzzle-stars-first', 'You won a star too! Want to try a trickier one, for more stars?'),
  pick: line('puzzle-stars-pick', 'How many stars do you want to play for? More stars are trickier!'),
  more: line('puzzle-stars-more', 'Two stars! Can you get the last one, too?'),
  all: line('puzzle-stars-all', 'Three stars! You won them all! You are a real puzzle master!'),
  again: line('puzzle-stars-again', 'You did it again! Hooray!'),
} satisfies Record<string, Line>

/** On the map, when he comes home from the last star: every puzzle can be played again, and in a trickier way. */
export const PUZZLE_TOUR_LINES = {
  look: line('puzzle-tour-look', 'All your puzzles are still here! See the little stars under the names? They show how many you have won.'),
  two: line('puzzle-tour-two', 'Go back to a puzzle, and pick two stars. That one is trickier!'),
  three: line('puzzle-tour-three', 'And then pick three stars! That one is super tricky. Can you win them all?'),
  far: line('puzzle-tour-far', 'And see this button? It takes you back to the other stars. You can play all of their puzzles again, too!'),
} satisfies Record<string, Line>

/** Bouncing sunlight into a dark crater. */
export const MIRROR_LINES = {
  stuck: line('mirror-stuck', 'Blue mirrors are frozen stuck! They never turn, but light still bounces off them.'),
  half: line('mirror-half', 'The pink mirror is half window! Some light goes through it, and some bounces off.'),
  place: line('mirror-place', 'See the thin light? Tap a square on it to put down a mirror. Tap again to turn it!'),
  shine: line('mirror-shine', 'The light has to touch all the ice. When you are ready, press Shine!'),
  flashes: line('mirror-flashes', 'You only get three flashes, so the ice stays cold. Think first!'),
  almost: line('mirror-almost', 'So close! Some ice is still in the dark. Where should the light go?'),
  missed: line('mirror-missed', 'Bonk! That missed the ice! Look where the light went.'),
  again: line('mirror-again', 'Not yet! Look where the light went.'),
  none: line('mirror-none', 'No more mirrors! Tap one until it goes away. Then put it somewhere else.'),
  next: line('mirror-next', 'Wow, look at it sparkle! Now try a trickier crater!'),
  onward: line('mirror-onward', 'Sparkly! On to the next crater!'),
  last: line('mirror-last', 'Wow! Only one crater left, and it is the trickiest!'),
  lost: line('mirror-lost', 'Uh-oh! That was too much light, and the ice is getting warm! Look, this way works. Now try a new crater!'),
  warm: line('mirror-warm', 'Uh-oh, too warm! Look, this way works.'),
  more: line('mirror-more', 'Now the thin light shows you more of the way!'),
  ring: line('mirror-ring', 'See the yellow ring? A mirror goes there!'),
} satisfies Record<string, Line>

/** Folding a sheet of space, in the ruins. */
export const FOLD_LINES = {
  pick: line('fold-pick', 'Tap a shining line. Then you can see where everything would land!'),
  press: line('fold-press', 'A green ring means that stars touch! Then press Fold!'),
  two: line('fold-two', 'You need two folds! First, line the stars up. Look for a green line!'),
  row: line('fold-row', 'A green line! Now the stars are in a row. Press Fold!'),
  more: line('fold-more', 'Look, more stars! They all have to touch!'),
  green: line('fold-green', 'Whoa, three folds! Look for something green every time!'),
  plan: line('fold-plan', 'This sheet is trickier! Green is not always the best way now. Plan before you start!'),
  closer: line('fold-closer', 'When nothing is green, bring the stars closer together! Then look for green again.'),
  holes: line('fold-holes', 'Watch out for black holes! If one touches a star, it gobbles it up. A red ring warns you!'),
  blue: line('fold-blue', 'Gold stars belong together, and so do blue stars. But gold and blue must never touch!'),
  gulp: line('fold-gulp', 'Gulp! The black hole ate a star! Good thing that you can unfold it again.'),
  zap: line('fold-zap', 'Zap! Gold and blue touched! Good thing that you can unfold it again.'),
  out: line('fold-out', 'No more folds, and the stars are still apart. What if you start with another line?'),
  again: line('fold-again', 'Not yet! Try another line first.'),
  next: line('fold-next', 'You folded space! Look, the gate is waking up! Here comes the next sheet!'),
  onward: line('fold-onward', 'Yes! More lamps are on!'),
  last: line('fold-last', 'Only one sheet left, and it is the trickiest!'),
  lost: line('fold-lost', 'Oh no, that was the last try! Watch, this way works. Now try a new sheet!'),
  short: line('fold-lost-short', 'Watch, this way works!'),
  backOne: line('fold-back', 'Uh-oh, some lamps went out! Watch, this way works. Then go back one sheet!'),
  glow: line('fold-glow', 'See the yellow line? Start there!'),
  open: line('fold-open', 'Whoa! The gate is open! Look at all those stars! Nobody knows where that is!'),
} satisfies Record<string, Line>

/** The door in the ruins that needs every piece of the star map. */
export const ROOM_LINES = {
  closed: line('room-closed', 'A round door! It is as big as your star map. Maybe the star map is the key! But it still needs more pieces.'),
  fits: line('room-fits', 'Your star map has every piece, and it fits! Stand back!'),
  inside: line('room-inside', 'Wow, a secret room! Is that Earth? But it looks so different! Tap it!'),
} satisfies Record<string, Line>

/** The slingshot puzzle. It works at any big planet, so these never say its name. */
export const SLING_LINES = {
  far: line('sling-far', 'Pull back anywhere, and let go! The farther you pull, the harder it throws. Get the probe through the yellow ring!'),
  close: line('sling-close', 'You did it! The next ring needs a bigger turn. What happens if you fly closer to the planet?'),
  soft: line('sling-soft', 'Great shot! Now the ring is way around the corner. What happens if you only pull a little?'),
  onward: line('sling-onward', 'Wow! Last one! Slip past the moons, and fly on to the next planet!'),
  both: line('sling-both', 'See the blue ring? Fly through it first, and then the yellow one opens. One throw for both!'),
  bothSoft: line('sling-both-soft', 'Two rings with one throw! Now the path has to bend way around. How far will you pull?'),
  bothMiddle: line('sling-both-middle', 'Amazing! This one is picky. What if you pull not too hard, and not too softly?'),
  bothOnward: line('sling-both-onward', 'Last one! Go through both rings, and fly on to the next planet!'),
  moving: line('sling-moving', 'Look, this ring rides along with a moon! It starts to move when you let go. Throw to where it will be!'),
  // Io goes around four times while Ganymede goes around once: https://science.nasa.gov/jupiter/jupiter-moons/europa/europa-facts/
  movingAway: line('sling-moving-away', 'You caught it! See the moon close to the planet? It zooms around faster than the others. Watch out for it!'),
  movingBoth: line('sling-moving-both', 'Great catch! Now fly through the blue ring first, and then catch the moon!'),
  movingAll: line('sling-moving-all', 'Last one! A blue ring, a fast moon, and a ring to catch. You can do it!'),
  next: line('sling-next', 'Great throw! Here comes another one!'),
  watchMoon: line('sling-watch-moon', 'Wow, you are good at this! Now watch out for the moon. It is in the way!'),
  tap: line('sling-tap', 'Hold on, and pull back like a slingshot. The farther you pull, the harder it throws!'),
  planet: line('sling-planet', 'Sploosh! Right into the clouds! Stay a bit farther away.'),
  moon: line('sling-moon', 'Bonk! That moon was in the way.'),
  tooMuch: line('sling-too-much', 'Whoops, it turned too much! Try flying a bit farther from the planet.'),
  tooLittle: line('sling-too-little', 'Whee! It didn’t turn enough. Fly closer to the planet, or pull less.'),
  stopTooMuch: line('sling-stop-too-much', 'You missed the blue ring! Fly a bit farther from the planet.'),
  stopTooLittle: line('sling-stop-too-little', 'You missed the blue ring! Fly a bit closer to the planet.'),
  thenTooMuch: line('sling-then-too-much', 'You got the blue ring! But then it turned too much. Fly a bit farther out, or pull harder.'),
  thenTooLittle: line('sling-then-too-little', 'You got the blue ring! But then it didn’t turn enough. Try to pull less!'),
  // Short ones, for when he has heard the long ones in a long run.
  againTooMuch: line('sling-again-too-much', 'Too much! Try a bit farther out.'),
  againTooLittle: line('sling-again-too-little', 'Not enough! Try a bit closer, or pull less.'),
  flewOn: line('sling-flew-on', 'The moon kept flying! The orange ring shows where it was. Throw to where it will be!'),
  around: line('sling-around', 'Round and round it goes! Now it is a tiny moon. Try a bigger pull!'),
  dots: line('sling-dots', 'See the orange dots? That was your last throw. Now change it just a little!'),
  empty: line('sling-empty', 'Uh-oh, no more probes! Here is a bigger box, and bigger rings. Try again!'),
  backOne: line('sling-back-one', 'Uh-oh, no more probes! Let’s fill up the box, and go back just one ring.'),
  again: line('sling-again', 'The green dots show what worked before. Can you do it again?'),
} satisfies Record<string, Line>

export const ROVER_LINES = {
  // https://www.nasa.gov/podcasts/on-a-mission/how-to-drive-a-mars-rover-s4e8/
  why: line('rover-why', 'Radio takes many minutes to reach another planet. So rover drivers send the whole plan at once!'),
  how: line('rover-how', 'Tap the arrows to make a plan. The ghost rover shows where it ends. Tap a move to clear it and everything after it. Then press Go!'),
  // https://www.jpl.nasa.gov/news/nasa-to-begin-attempts-to-free-sand-trapped-mars-rover/
  sand: line('rover-sand', 'Great driving! Now watch out for soft sand. A real rover named Spirit got stuck in sand on Mars!'),
  // https://www.jpl.nasa.gov/news/nasas-perseverance-rover-looks-back-while-climbing-slippery-slope/
  hills: line('rover-hills', 'Wow! Each hill uses three bars of battery. Go over one, or around it?'),
  sun: line('rover-sun', 'This rover runs on sunlight! Stop at the sunny spot to fill up its battery.'),
  sunLater: line('rover-sun-later', 'Great driving! Now, when should you stop at the sunny spot? Too early will not help!'),
  sunClimb: line('rover-sun-climb', 'Going around takes too long! How can you get enough battery for a hill?'),
  sunHills: line('rover-sun-hills', 'The last map! Over a hill, or around? And do you need the sunny spot?'),
  // https://science.nasa.gov/photojournal/spirit-greets-new-terrain-new-season-on-mars
  twoSuns: line('rover-two-suns', 'Wow! Now you need both sunny spots. A real rover named Spirit parked on a sunny slope for the winter!'),
  ledge: line('rover-ledge', 'The rover can hop down the ledge, but it cannot climb back up! What should it get first?'),
  // https://science.nasa.gov/?p=943626
  ledgeWay: line('rover-ledge-way', 'Look before you hop! Real drivers made sure their rover could get back out before it went into a crater.'),
  ledgeSun: line('rover-ledge-sun', 'Wow, you did it! Now there is a ledge and a sunny spot. Think about them both!'),
  ledgeAll: line('rover-ledge-all', 'The last map! Think about the ledge, the hills and the sunny spot!'),
  next: line('rover-next', 'Great driving! Here is the next map.'),
  crash: line('rover-crash', 'Bonk! That’s a rock! Look for the red move, and fix your plan.'),
  stuck: line('rover-stuck', 'Uh-oh! We sank into the soft sand! Can you plan a way around it?'),
  fell: line('rover-fell', 'Whoops! We drove right off the edge! Look for the red move, and fix your plan.'),
  empty: line('rover-empty', 'The battery is empty! Can you find a shorter way?'),
  tired: line('rover-tired', 'Phew! Hills use up a lot of battery! Is there a better way to go?'),
  dark: line('rover-dark', 'The battery is empty! Can you stop at a sunny spot before it runs out?'),
  steep: line('rover-steep', 'That is too steep to climb! Get everything up there before you hop down.'),
  above: line('rover-above', 'Oh no, there is still ice up on the ledge! Get it before you hop down.'),
  early: line('rover-early', 'Hmm, the plan is over, but there is still ice out there. Add more moves!'),
  full: line('rover-full', 'Your plan is full! Tap a move to clear it and everything after it.'),
  long: line('rover-long', 'Your plan is full! Is there a shorter way, over a hill?'),
  none: line('rover-none', 'The rover needs a plan first! Tap an arrow.'),
  trail: line('rover-trail', 'Follow the blue dots! They show a good way to go.'),
  ghost: line('rover-ghost', 'Look, a ghost rover! It shows where your plan ends.'),
  arrow: line('rover-arrow', 'Look, a blue arrow! It shows which way the ghost rover will face.'),
  glow: line('rover-glow', 'Tap the button that glows!'),
} satisfies Record<string, Line>

export const BALLOON_LINES = {
  arrows: line('balloon-arrows', 'Tap how high you want to fly! The arrows show how far the wind will blow you. High up, it is super fast!'),
  gas: line('balloon-gas', 'Going up or down uses gas. And the wind never blows back, so look ahead before you pick!'),
  storms: line('balloon-storms', 'Great flying! Now stay away from the dark clouds. They are full of acid, and it could eat a hole in our balloon!'),
  ship: line('balloon-ship', 'See your ship? Catch all the air first, and then fly into it!'),
  warm: line('balloon-warm', 'Phew, it is hot down here! Fly up high to cool off.'),
  cross: line('balloon-cross', 'See the red cross? That way goes wrong! Pick a blue arrow.'),
  noGas: line('balloon-no-gas', 'We do not have enough gas to go there!'),
  popped: line('balloon-popped', 'Whoosh! The acid made a hole in our balloon! Stay out of the dark clouds.'),
  toast: line('balloon-toast', 'Too hot! We popped up like toast! Cool off up high before you get that hot.'),
  missed: line('balloon-missed', 'Oh no, we blew right past! The wind never blows back. Which way could work?'),
  hint: line('balloon-hint', 'Follow the yellow arrow!'),
  drafts: line('balloon-drafts', 'See the arrows in the air? Rising air lifts you up, and sinking air pulls you down. And that uses no gas!'),
  sinking: line('balloon-sinking', 'That happened to the real balloons here, too! Sinking air pushed them way down.'),
  updrafts: line('balloon-updrafts', 'Look, rising and sinking air again! It saves gas.'),
  clouds: line('balloon-clouds', 'The dark clouds are back! Do not touch them.'),
  last: line('balloon-last', 'This is the last part! Catch the air, and find your ship!'),
  robot: line('balloon-robot', 'Now you have a little robot to drop! It has to land right on the target.'),
  dots: line('balloon-dots', 'The wind blows it along while it falls. The dots show where it would land from here.'),
  planned: line('balloon-planned', 'Engineers once had a plan to drop little robots from a balloon here. Nobody has done it yet!'),
  landed: line('balloon-landed', 'What a perfect landing!'),
  astray: line('balloon-astray', 'Oops! The little robot landed in the wrong place. Look where the dots go before you drop it!'),
} satisfies Record<string, Line>

/** Breaking ice in the rings with chain reactions. It works at any planet with icy rings, so these never say its name. */
export const RING_LINES = {
  pick: line('ring-pick', 'Tap a chunk of ice! Dotted lines show where its pieces will fly.'),
  whole: line('ring-whole', 'Orange rings mean crash! All of those chunks will break. Which chunk breaks every other one?'),
  // From two stars on.
  leftover: line('ring-leftover', 'Now the biggest crash is not the best start! Which ice will be left for the next snowball?'),
  ways: line('ring-ways', 'Pieces fly four ways! Around the ring both ways, and straight in and out, to the other rings.'),
  solid: line('ring-solid', 'Blue chunks are strong! They need two hits. The first one only cracks them.'),
  another: line('ring-another', 'You have another snowball! Can you break the rest?'),
  // Only on one star. Later, the biggest crash is never a good start.
  two: line('ring-two-big', 'Now you get two snowballs! Start with the biggest crash. Then break what is left!'),
  next: line('ring-next', 'You broke it all! Here comes more ice!'),
  one: line('ring-one', 'So close! Just one is left. Try that again!'),
  missed: line('ring-missed', 'Some ice is still there! Try that again. Which chunk should go first?'),
  lost: line('ring-lost', 'Uh-oh, no more snowballs! Watch, this way works. Then try some new ice!'),
  ring: line('ring-ring', 'See the yellow ring? Start there!'),
  // https://science.nasa.gov/saturn/moons/pan/
  moon: line('ring-moon', 'That is a tiny moon! It is too strong to break, so pieces of ice bounce off it.'),
  turning: line('ring-turning', 'Now the rings turn after every snowball! The ones close to the planet go faster, just like the real ones.'),
  turned: line('ring-turned', 'See how the rings turned? Now everything lines up in a new way!'),
  clear: line('ring-clear', 'The way is clear! Dive, dive, dive!'),
} satisfies Record<string, Line>

/** Turning a wheel full of diamonds. */
export const ROLL_LINES = {
  how: line('roll-how', 'Tap an arrow to turn the wheel! Everything inside tumbles down. Get the diamond into the blue hole!'),
  battery: line('roll-battery', 'Every turn uses battery. So think about where things will fall, before you turn!'),
  dots: line('roll-dots', 'Look at the dots! They show where things will roll when you tap an arrow.'),
  peek: line('roll-peek', 'You can also drag the wheel a little, just to peek. Let go, and it rolls back!'),
  hot: line('roll-hot', 'Watch out for the orange hole! It is so hot that diamonds are gone in a puff!'),
  two: line('roll-two', 'Now there are two diamonds. You need them both!'),
  rock: line('roll-rock', 'A loose rock! It is too big for the blue hole. But it can stop a diamond in just the right place!'),
  plug: line('roll-plug', 'Rocks are not afraid of the heat! Drop one into the orange hole, to close it.'),
  // https://www.jpl.nasa.gov/news/what-uranus-cloud-tops-have-in-common-with-rotten-eggs/
  bubble: line('roll-bubble', 'Pew, a stinky bubble! It floats up when diamonds fall down. Get it out of the green hole!'),
  burned: line('roll-burned', 'Sizzle! The diamond is gone in a puff! Stay away from the orange hole.'),
  popped: line('roll-popped', 'Pop! Pew, what a stink! The bubble got too hot.'),
  wrongBox: line('roll-wrong-box', 'Pew! Now our diamond box stinks! The bubble belongs in the green hole.'),
  wrongChimney: line('roll-wrong-chimney', 'Whoosh! The diamond fell out of the green hole! That one is only for bubbles.'),
  empty: line('roll-empty', 'Uh-oh, the battery is empty! Which turn could you change?'),
  more: line('roll-more', 'Here is a bigger battery. Try the same wheel again!'),
  first: line('roll-first', 'The arrow that glows is a good way to start!'),
  all: line('roll-all', 'Follow the arrows that glow!'),
  next: line('roll-next', 'You got it! Now try a trickier wheel!'),
} satisfies Record<string, Line>

/** Finding a hidden world. It works for any world, so these never say its name. */
export const TUG_LINES = {
  tugged: line('tug-tugged', 'Each ball of ice should be in its ring. But something hidden tugged it out!'),
  draw: line('tug-draw', 'Put your finger on a ball of ice, and draw a line the way it was tugged!'),
  dim: line('tug-dim', 'Almost! Your line should go right through the ball of ice. Turn it until it lights up!'),
  another: line('tug-another', 'Great line! Something is hiding along it. Now draw one for the other ball!'),
  meet: line('tug-meet', 'Where do your lines meet? Tap there, and press Look! But think first, because you only have a few looks.'),
  // The closest world always pulls the hardest, if they are about as heavy.
  planet: line('tug-planet', 'Look, a big planet that we can see! It tugs on ice too. So which balls did the hidden world tug?'),
  toPlanet: line('tug-to-planet', 'That line goes to the big planet! So the planet tugged this one. Try the other balls!'),
  next: line('tug-next', 'Here is a trickier map! What can you find?'),
  found: line('tug-found', 'There it is! You found a hidden world!'),
  nothing: line('tug-nothing', 'Only stars there! Look at your lines again.'),
  close: line('tug-close', 'Ooh, so close! See the blue light? Move just a little that way.'),
  drawFirst: line('tug-draw-first', 'Only stars there! Do not guess. Draw your lines first, and see where they meet!'),
  lost: line('tug-lost', 'No more looks! Look, it was hiding here, where the green lines meet.'),
  arrows: line('tug-arrows', 'Here is a new map, with a bigger telescope! The yellow arrows show which way the ice was tugged.'),
  lines: line('tug-lines', 'Here is a new map! The yellow lines are a good start.'),
  // Two stars: his own probes.
  probes: line('tug-probes', 'Only one ball of ice? One line is not enough! Tap a good spot, and drop a probe. Then watch which way it goes!'),
  dropped: line('tug-dropped', 'It moved! Now draw a line from your probe, too.'),
  wasted: line('tug-wasted', 'Oh no, the big planet tugged that one! Probes far away from the planet work better.'),
  onlyProbes: line('tug-only-probes', 'No ice at all! Now everything depends on your probes. Choose good spots!'),
  planetAlone: line('tug-planet-alone', 'Watch out for the big planet! It tugs on every probe that is too close.'),
  // Three stars: worlds never stand still. The two people who found Neptune looked again the next night, and it had moved: https://en.wikipedia.org/wiki/Discovery_of_Neptune
  nights: line('tug-nights', 'This world moves! Pink ice shows where it was last night, and blue ice where it is tonight. Where will it be tomorrow?'),
  tomorrow: line('tug-tomorrow', 'You found two spots! It takes the same step every night. So where does the next step go? Look there!'),
  probeTonight: line('tug-probe-tonight', 'Only one ball of blue ice! Drop a probe, to find out where the world is tonight.'),
  cloudy: line('tug-cloudy', 'Oh no, tomorrow will be cloudy! So find out where it will be in two nights. That is two steps!'),
  moved: line('tug-moved', 'Only stars there! Remember, it keeps moving. Think about its next step!'),
  lostPath: line('tug-lost-path', 'No more looks! See the dots? That is how it moved, one step every night.'),
} satisfies Record<string, Line>

/** Planning the pictures of one flight past Pluto. New Horizons really had to turn its whole body to aim its cameras. */
export const FLYBY_LINES = {
  // One star: one step at a time, and what he should tap glows.
  aim: line('flyby-aim', 'See the moon that glows? The robot can see it from here. Tap it!'),
  fly: line('flyby-fly', 'Good! The robot takes one picture at each stop. Now tap the number that glows!'),
  ahead: line('flyby-ahead', 'The robot can not see our moons from here yet. Tap the number that glows, and it flies on!'),
  moved: line('flyby-moved', 'Look, all the moons moved! Tap the one that glows now.'),
  takeOut: line('flyby-take-out', 'Hmm, this plan gets stuck. Tap the photo that glows to take it out!'),
  go: line('flyby-go', 'Every moon has a check mark! Now press Go!'),
  early: line('flyby-early', 'Wait! Some moons have no check mark yet. Tap what glows!'),
  turn: line('flyby-turn', 'Careful, now the robot turns slowly! Tap the moon that glows, and I will show you.'),
  narrow: line('flyby-narrow', 'See the light? The robot can only turn this far in one stop. Moons outside the light have to wait!'),
  wider: line('flyby-wider', 'Now the light is wider! The robot had more time to turn.'),
  all: line('flyby-all', 'Now all five moons! Which one can wait, and which one is about to hide?'),
  heart: line('flyby-heart', 'Now get a picture of the heart, too! Pluto turns, so the heart has to look at the robot.'),
  two: line('flyby-two', 'Uh-oh, there is not enough film! Two moons have to fit in one picture. When do they line up?'),
  dark: line('flyby-dark', 'The robot can not see that one from here! Tap a moon with a ring.'),
  tooFast: line('flyby-too-fast', 'The robot can not turn that far so fast! Leave more stops between those two pictures.'),
  noFilm: line('flyby-no-film', 'No more film! Tap a photo on the film to take it out.'),
  notNeeded: line('flyby-not-needed', 'We do not need a picture of that one this time.'),
  none: line('flyby-none', 'First, plan a picture! Tap a moon in the light.'),
  blurry: line('flyby-blurry', 'Whoops, blurry! The robot was still turning. Can you give it more time?'),
  hidden: line('flyby-hidden', 'Peekaboo! Something big was in the way. Can you catch the moon before it hides?'),
  far: line('flyby-far', 'It is only a tiny dot! That was too far away.'),
  turned: line('flyby-turned', 'That is the back of Pluto! Wait until the heart looks at the robot.'),
  missing: line('flyby-missing', 'Nice pictures! But something is still missing. Where can you get it?'),
  again: line('flyby-again', 'Not yet! Look for the red picture.'),
  next: line('flyby-next', 'Wow, what great pictures! Here comes a trickier one!'),
  onward: line('flyby-onward', 'Great pictures! On to the next one!'),
  last: line('flyby-last', 'Only one flight left, and it is the trickiest!'),
  lost: line('flyby-lost', 'Oh no, that was our last robot! Look, this plan works. Now try with new moons!'),
  lostShort: line('flyby-lost-short', 'That was our last robot! Look, this plan works.'),
  backOne: line('flyby-back-one', 'That was our last robot! Look, this plan works. Now we go back one flight.'),
  dots: line('flyby-dots', 'See the little dots under each moon? There is one for each stop. A bright dot means that the robot can see it from there!'),
  rare: line('flyby-rare', 'Look at the little dots! Who has the fewest bright ones? Plan that one first!'),
  glow: line('flyby-glow', 'One picture is already planned for you. Can you find the others?'),
} satisfies Record<string, Line>
