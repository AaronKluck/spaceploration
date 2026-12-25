import type { OutcomeKind, PartKind } from '../builder/rules'
import type { Line } from '../narration/narrator'
import type { PlaceId } from './places'

const line = (id: string, text: string): Line => ({ id, text })

/** What each part is called and what it does, said when it snaps on for the first time. */
export const PART_INFO: Record<PartKind, { name: string; about: Line }> = {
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
  ion: line('space-ion', 'We’re in space! See the blue glow? It pushes softly, but it can keep going for years!'),
} satisfies Record<string, Line>

export const SHORT_LINES: Record<PlaceId, Line> = {
  moon: line('short-moon', 'So close! We ran out of fuel. Can you fit a bit more?'),
  mars: line('short-mars', 'So close! Those empty tanks are heavy. What could we drop on the way up?'),
}

export const HANGAR_LINES: Record<PlaceId, Line> = {
  moon: line('hangar-moon', 'Let’s build a rocket to the Moon! Drag the pieces over, or just tap them.'),
  mars: line('hangar-mars', 'Mars is far away, and we only have these pieces. How can we get there?'),
}

export const MAP_LINES = {
  first: line('map-first', 'Where should we go? Tap the Moon!'),
  marsLocked: line('map-mars-locked', 'Mars is too far for now. Find better fuel on the Moon first!'),
  marsOpen: line('map-mars-open', 'You have ice fuel! Now you can reach Mars. Tap it!'),
  done: line('map-done', 'You explored the Moon and Mars! Where do you want to go again?'),
  mystery: line('map-mystery', 'We can’t go there yet. More worlds are coming!'),
  earth: line('map-earth', 'That’s Earth. That’s where we live!'),
  sun: line('map-sun', 'That’s the Sun. Way too hot to visit!'),
  real: line('map-real', 'This is how far apart they really are! Space is mostly empty. The planets are too tiny to see.'),
  zoomed: line('map-zoomed', 'Here is Earth and the Moon, the real way. Thirty Earths would fit in between!'),
} satisfies Record<string, Line>

export const LAND_LINES = {
  tooFast: line('land-fast', 'Boing! Too fast. Hold the button longer to slow down!'),
  chuteGood: line('land-chute', 'Whoosh! Great parachute! Now hold the button to land gently.'),
  chuteLate: line('land-chute-late', 'Phew! It opened by itself. Now hold the button to land gently.'),
} satisfies Record<string, Line>

export const DIG_LINES = {
  buried: line('dig-buried', 'You have to dig down to that one first!'),
  hint: line('dig-hint', 'Look for the sparkle!'),
} satisfies Record<string, Line>
