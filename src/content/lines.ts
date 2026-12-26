import type { OutcomeKind, PartKind } from '../builder/rules'
import type { Line } from '../narration/narrator'
import type { PlaceId, RocketGoal } from './places'

const line = (id: string, text: string): Line => ({ id, text })

type UranusKeepsake = 'jetPack' | 'sodaMaker' | 'toolPrinter' | 'quakeListener' | 'waterTelescope'
/** Things he earns that are not rocket parts, so they never snap on. */
type KeepsakeKind = 'fuelStop' | 'slingshot' | 'meltProbe' | 'sulfurBricks' | 'iceRadar' | 'moonBase' | UranusKeepsake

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
  jetPack: { name: 'Jet pack' },
  sodaMaker: { name: 'Soda machine' },
  toolPrinter: { name: 'Tool printer' },
  quakeListener: { name: 'Quake listener' },
  waterTelescope: { name: 'Liquid telescope' },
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
  tooHot: line('out-toohot', 'Ouch, hot, hot, hot! We got too close to the Sun. Put a Sun shield on top!'),
  tooDim: line('out-toodim', 'The ion engine fell asleep! It needs more sunlight out here. Add giant solar wings!'),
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
  again: line('stars-again', 'We made it, and nothing was wasted! Fly it again to win all the stars!'),
} satisfies Record<string, Line>

export const SPACE_LINES = {
  sail: line('space-sail', 'Look, our giant sail! Sunlight pushes on it, very softly, and it never runs out!'),
  ion: line('space-ion', 'We’re in space! See the blue glow? It pushes softly, but it can keep going for years!'),
} satisfies Record<string, Line>

export const SHORT_LINES: Record<RocketGoal, Line> = {
  moon: line('short-moon', 'So close! We ran out of fuel. Can you fit a bit more?'),
  mars: line('short-mars', 'So close! Those empty tanks are heavy. What could we drop on the way up?'),
  vesta: line('short-vesta', 'So close! Which fuel should burn first? And do we need more push?'),
  ceres: line('short-ceres', 'So close! Did you use the ion engine? It works best up in space.'),
  jupiter: line('short-jupiter', 'So close! Do we need more fuel, or better fuel?'),
  uranus: line('short-uranus', 'So close! Can we drop more empty parts on the way up?'),
  venus: line('short-venus', 'So close! Some fuel takes us farther than other fuel. Which tanks would you pick?'),
  mercury: line('short-mercury', 'So close! We need a better brake for the end. Which fuel is the best one?'),
}

export const HANGAR_LINES: Record<RocketGoal, Line> = {
  moon: line('hangar-moon', 'Let’s build a rocket to the Moon! Drag the pieces over, or just tap them.'),
  mars: line('hangar-mars', 'Mars is far away, and we only have these pieces. How can we get there?'),
  vesta: line('hangar-vesta', 'Vesta is even farther than Mars! We have two kinds of fuel now. Which one goes where?'),
  ceres: line('hangar-ceres', 'Ceres is the farthest yet! Can you find a good job for your new ion engine?'),
  jupiter: line('hangar-jupiter', 'Next stop, Jupiter! The Sun looks tiny out there, so its light is weak. How can we help our ion engine?'),
  uranus: line('hangar-uranus', 'Uranus is so far away that a real robot needed more than eight years! What could take us that far?'),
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
  uranus: line('map-uranus-open', 'Now we can fly super far, all the way to Uranus! It is the planet that lies on its side. Tap it!'),
  miranda: line('map-miranda-open', 'Uranus has a little moon with a giant cliff! Tap Uranus to find Miranda!'),
  venus: line('map-venus-open', 'You can fly to Venus now, the hottest planet of all! Tap Venus!'),
  mercury: line('map-mercury-open', 'You have a Sun shield! Now you can visit Mercury, the closest planet to the Sun. Tap it!'),
}

/** Said instead when he has been there, but still has to win its prize. */
export const BACK_LINES: Partial<Record<PlaceId, Line>> = {
  jupiter: line('map-jupiter-back', 'Jupiter has something new to try! Can you throw a probe with its gravity? Tap Jupiter!'),
  uranus: line('map-uranus-back', 'There are still diamonds to catch at Uranus! Tap Uranus!'),
}

/** Said up close instead, when he can go here next. */
export const CLOSE_LINES: Partial<Record<PlaceId, Line>> = {
  vesta: line('map-vesta-close', 'Here is the asteroid belt! Tap Vesta!'),
  ceres: line('map-ceres-close', 'You have an ion engine! Now you can reach Ceres. Tap it!'),
  // Moons are open too, while he still has to win the prize here.
  jupiter: line('map-jupiter-close', 'Here are Jupiter and its moons! Tap Jupiter to throw a probe with its gravity, or pick a moon to visit!'),
  uranus: line('map-uranus-close', 'Here are Uranus and its five big moons! Tap Uranus to catch diamonds, or pick a moon to visit!'),
}

const MOON_LOCKED = line('map-moon-locked', 'That is one of Jupiter’s moons. Go to Jupiter first!')
const URANUS_MOON_LOCKED = line('map-uranus-moon-locked', 'That is one of the moons of Uranus. Go to Uranus first!')

/** Said when he taps a place he cannot reach yet. The Moon is always open. */
export const LOCKED_LINES: Record<Exclude<PlaceId, 'moon'>, Line> = {
  mars: line('map-mars-locked', 'Mars is too far for now. Find better fuel on the Moon first!'),
  // He hears this when he taps the whole belt, because Vesta comes first there.
  vesta: line('map-vesta-locked', 'The asteroid belt is even farther than Mars. Explore the Moon and Mars first!'),
  ceres: line('map-ceres-locked', 'Ceres is even farther than Vesta. Explore Vesta first!'),
  jupiter: line('map-jupiter-locked', 'Jupiter is super far away! We need a fuel stop on Ceres, and giant solar wings from Mercury.'),
  europa: MOON_LOCKED,
  io: MOON_LOCKED,
  ganymede: MOON_LOCKED,
  callisto: MOON_LOCKED,
  uranus: line('map-uranus-locked', 'Uranus is super, super far away! Learn the gravity slingshot at Jupiter first.'),
  miranda: URANUS_MOON_LOCKED,
  ariel: URANUS_MOON_LOCKED,
  umbriel: URANUS_MOON_LOCKED,
  titania: URANUS_MOON_LOCKED,
  oberon: URANUS_MOON_LOCKED,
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
  visited: line('map-visited', 'You have been here before! Do you want to visit, or build a rocket?'),
  mystery: line('map-mystery', 'We can’t go there yet. More worlds are coming!'),
  earth: line('map-earth', 'That’s Earth. That’s where we live!'),
  sun: line('map-sun', 'That’s the Sun. Way too hot to visit!'),
  // https://science.nasa.gov/science-research/heliophysics/nasas-parker-solar-probe-makes-history-with-closest-pass-to-sun/
  parker: line('map-parker', 'That’s the Sun! A real robot named Parker flew closer to it than anything else ever has. It hides behind a shield too!'),
  real: line('map-real', 'This is how far apart they really are! The planets are too tiny to see, so each circle is a zoomed-in picture. Slide the map to fly farther out!'),
  // At the speed of Voyager 1: https://science.nasa.gov/mission/voyager/
  nextStar: line('map-next-star', 'Wow, you made it past Pluto! The next star is still so far away, a robot would need more than seventy thousand years to get there.'),
  allDone: line('map-all-done', 'You have been everywhere we can go so far! Where do you want to go again?'),
  belt: line('map-belt', 'Here are Vesta and Ceres, in the asteroid belt! Which one do you want to visit?'),
  zoomed: line('map-zoomed', 'Here is Earth and the Moon, the real way. Thirty Earths would fit in between!'),
} satisfies Record<string, Line>

/** Said up close to a planet with moons. */
export const MOON_LINES: Partial<Record<PlaceId, Line>> = {
  jupiter: line('map-moons', 'Jupiter has four big moons! Which one do you want to visit?'),
  // 29 in 2026: https://science.nasa.gov/uranus/moons/facts/
  uranus: line('map-uranus-moons', 'Uranus has more than twenty moons, and here are the five big ones! Which one do you want to visit?'),
}

/** The photo mission: finding things on a globe. */
export const HUNT_LINES = {
  intro: line('hunt-intro', 'Photo mission! Turn the world until you see it in the frame. Then press Snap! Wrong pictures use up your film.'),
  hot: line('hunt-hot', 'Ooh, hot! So close! Move just a little.'),
  warm: line('hunt-warm', 'Warm! It is not far from here.'),
  cold: line('hunt-cold', 'Ooh, chilly! Try a different side.'),
  lost: line('hunt-lost', 'Oops! No more film. We took too many silly pictures! Here is a bigger roll. Try again!'),
  clouds: line('hunt-clouds', 'All I see is clouds! Radar can look right through them. Press the radar button!'),
  radar: line('hunt-radar', 'Beep, beep! Radar goes through the clouds. Now we can see the ground!'),
  won: line('hunt-won', 'You did it! You took every picture. Look, something new popped up. Tap it!'),
} satisfies Record<string, Line>

export const LAND_LINES = {
  tooFast: line('land-fast', 'Boing! Too fast. Hold the button longer to slow down!'),
  look: line('land-look', 'Look first! Find a way down to the yellow ring. Slide your finger to steer. Then press Go!'),
  bump: line('land-bump', 'Bonk! That knocked off some fuel!'),
  noFuel: line('land-no-fuel', 'Out of fuel! Boing, back to the top! Hold the button only when you need it.'),
  deadEnd: line('land-dead-end', 'Dead end! Boing, back to the top! Find another way down.'),
  hint: line('land-hint', 'Follow the blue lights. They show the way!'),
  chuteGood: line('land-chute', 'Whoosh! Great parachute! Now hold the button to land gently.'),
  chuteLate: line('land-chute-late', 'Phew! It opened by itself. Now hold the button to land gently.'),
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
} satisfies Record<string, Line>

/** For puzzles that can be won again in a harder way. */
export const PUZZLE_STAR_LINES = {
  first: line('puzzle-stars-first', 'You won a star too! Want to try a trickier one, for more stars?'),
  pick: line('puzzle-stars-pick', 'How many stars do you want to play for? More stars are trickier!'),
  more: line('puzzle-stars-more', 'Two stars! Can you get the last one, too?'),
  all: line('puzzle-stars-all', 'Three stars! You won them all! You are a real puzzle master!'),
  again: line('puzzle-stars-again', 'You did it again! Hooray!'),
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
  none: line('mirror-none', 'No more mirrors! Tap one until it goes away. Then put it somewhere else.'),
  next: line('mirror-next', 'Wow, look at it sparkle! Now try a trickier crater!'),
  lost: line('mirror-lost', 'Uh-oh! That was too much light, and the ice is getting warm! Look, this way works. Now try a new crater!'),
  more: line('mirror-more', 'Now the thin light shows you more of the way!'),
  ring: line('mirror-ring', 'See the yellow ring? A mirror goes there!'),
} satisfies Record<string, Line>

/** The slingshot puzzle. It works at any big planet, so these never say its name. */
export const SLING_LINES = {
  far: line('sling-far', 'Pull back anywhere, and let go! The farther you pull, the harder it throws. Get the probe through the yellow ring!'),
  close: line('sling-close', 'You did it! The next ring needs a bigger turn. What happens if you fly closer to the planet?'),
  soft: line('sling-soft', 'Great shot! Now the ring is way around the corner. What happens if you only pull a little?'),
  onward: line('sling-onward', 'Wow! Last one! Slip past the moons, and fly on to the next planet!'),
  tap: line('sling-tap', 'Hold on, and pull back like a slingshot. The farther you pull, the harder it throws!'),
  planet: line('sling-planet', 'Sploosh! Right into the clouds! Stay a bit farther away.'),
  moon: line('sling-moon', 'Bonk! That moon was in the way.'),
  tooMuch: line('sling-too-much', 'Whoops, it turned too much! Try flying a bit farther from the planet.'),
  tooLittle: line('sling-too-little', 'Whee! It didn’t turn enough. Fly closer to the planet, or pull less.'),
  around: line('sling-around', 'Round and round it goes! Now it is a tiny moon. Try a bigger pull!'),
  dots: line('sling-dots', 'See the orange dots? That was your last throw. Now change it just a little!'),
  empty: line('sling-empty', 'Uh-oh, no more probes! Here is a bigger box, and bigger rings. Try again!'),
  again: line('sling-again', 'The green dots show what worked before. Can you do it again?'),
} satisfies Record<string, Line>

export const ROVER_LINES = {
  // https://www.nasa.gov/podcasts/on-a-mission/how-to-drive-a-mars-rover-s4e8/
  why: line('rover-why', 'Radio takes many minutes to reach another planet. So rover drivers send the whole plan at once!'),
  how: line('rover-how', 'Tap the arrows to make a plan. Then press Go! You can tap a move to take it out.'),
  // https://www.jpl.nasa.gov/news/nasa-to-begin-attempts-to-free-sand-trapped-mars-rover/
  sand: line('rover-sand', 'Great driving! Now watch out for soft sand. A real rover named Spirit got stuck in sand on Mars!'),
  // https://www.jpl.nasa.gov/news/nasas-perseverance-rover-looks-back-while-climbing-slippery-slope/
  hills: line('rover-hills', 'Wow, you did it! Now there are hills. They are hard work! Each hill uses three bars of battery.'),
  crash: line('rover-crash', 'Bonk! That’s a rock! Look for the red move, and fix your plan.'),
  stuck: line('rover-stuck', 'Uh-oh! We sank into the soft sand! Can you plan a way around it?'),
  fell: line('rover-fell', 'Whoops! We drove right off the edge! Look for the red move, and fix your plan.'),
  empty: line('rover-empty', 'The battery is empty! Can you find a shorter way?'),
  tired: line('rover-tired', 'Phew! That hill used up our battery! Can you find a way around it?'),
  early: line('rover-early', 'Hmm, the plan is over, but there is still ice out there. Add more moves!'),
  full: line('rover-full', 'Your plan is full! Tap a move to take it out.'),
  none: line('rover-none', 'The rover needs a plan first! Tap an arrow.'),
  trail: line('rover-trail', 'Follow the blue dots! They show a good way to go.'),
  ghost: line('rover-ghost', 'Look, a blue rover! It shows where your plan ends.'),
  glow: line('rover-glow', 'Tap the button that glows!'),
} satisfies Record<string, Line>

export const BALLOON_LINES = {
  arrows: line('balloon-arrows', 'Tap how high you want to fly! The arrows show how far the wind will blow you. High up, it is super fast!'),
  gas: line('balloon-gas', 'Going up or down uses gas. And the wind never blows back, so look ahead before you pick!'),
  storms: line('balloon-storms', 'Great flying! Now stay away from the dark clouds. They are full of acid, and it could eat a hole in our balloon!'),
  ship: line('balloon-ship', 'See your ship? Catch all the air first, and then fly into it!'),
  warm: line('balloon-warm', 'Phew, it is hot down here! Fly up high to cool off.'),
  noGas: line('balloon-no-gas', 'We do not have enough gas to go there!'),
  popped: line('balloon-popped', 'Whoosh! The acid made a hole in our balloon! Stay out of the dark clouds.'),
  toast: line('balloon-toast', 'Too hot! We popped up like toast! Cool off up high before you get that hot.'),
  missed: line('balloon-missed', 'Oh no, we blew right past! The wind never blows back. Which way could work?'),
  hint: line('balloon-hint', 'Follow the yellow arrow!'),
} satisfies Record<string, Line>

/** Turning a wheel full of diamonds. */
export const ROLL_LINES = {
  how: line('roll-how', 'Tap an arrow to turn the wheel! Everything inside tumbles down. Get the diamond into the blue hole!'),
  battery: line('roll-battery', 'Every turn uses battery. So think about where things will fall, before you turn!'),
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
