import type { OutcomeKind, PartKind } from '../builder/rules'
import type { Line } from '../narration/narrator'
import type { PlaceId } from './places'

const line = (id: string, text: string): Line => ({ id, text })

/** What each part is called and what it does, said when it snaps on for the first time. */
export const PART_INFO: Record<PartKind, { name: string; about: Line }> = {
  engine: { name: 'Engine', about: line('part-engine', 'An engine! Fire shoots down, and the rocket goes up.') },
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
  tooHeavy: line('out-heavy', 'Rrrrgh! Too heavy! Add boosters, or take something off.'),
  lopsided: line('out-lopsided', 'Whoa! One side pushed harder. Put a booster on the other side too!'),
  wobbly: line('out-wobbly', 'Wibble, wobble! Fins help a rocket fly straight.'),
}

export const SHORT_LINES: Record<PlaceId, Line> = {
  moon: line('short-moon', 'So close! You need more push to reach the Moon. Add more fuel and oxygen, or boosters!'),
  mars: line('short-mars', 'So close! Mars is really far. Use ice fuel tanks, and add boosters or a splitter!'),
}

export const HANGAR_LINES: Record<PlaceId, Line> = {
  moon: line('hangar-moon', 'Let’s build a rocket to the Moon! Drag the pieces over, or just tap them.'),
  mars: line('hangar-mars', 'Mars is far away! Take off the red tanks, and use your new ice fuel.'),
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
