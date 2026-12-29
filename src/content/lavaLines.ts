import type { Line } from '../narration/narrator'

const ship = (id: string, text: string): Line => ({ id: `ship-lava-${id}`, text, by: 'ship' })

/** What the warp ship says about the stones in the lava. */
export const LAVA_LINES = {
  steps: ship('steps', 'Tap a stone next to it, and it hops there. But every stone sinks when it hops off! So think before you hop.'),
  home: ship('home', 'That is everybody! Now hop home, to the big green stone!'),
  notYet: ship('not-yet', 'Not home yet! Somebody is still waiting.'),
  cross: ship('cross', 'See the red cross? If we hop there, somebody gets left behind.'),
  cutOff: ship('cut-off', 'Uh-oh! Now we can’t get to everybody. I will beam you back, and we try again!'),
  lonely: ship('lonely', 'Here is a trick! Hop to the lonely stones first, with only a few stones around them. Later, we can’t get there!'),
  stuck: ship('stuck', 'Oopsie, no more stones! Beam up, everybody!'),
  again: ship('again', 'All right, back to the start!'),
  watch: ship('watch', 'That was a tricky one. Watch, this was a way! Then I have new stones for you.'),
  hint: ship('hint', 'I will help you a bit. The yellow ring shows a good stone!'),
  thick: ship('thick', 'Look, some stones have a white top! They hold two times.'),
  jets: ship('jets', 'See the little volcanoes? Hop on one, and whoosh! It throws you one stone further!'),
} satisfies Record<string, Line>

/** One of these after every field. */
export const LAVA_CHEERS = [
  ship('cheer-1', 'Everybody is home! Look at them bounce!'),
  ship('cheer-2', 'Hot, hot, hot! But we did it! Hee hee!'),
  ship('cheer-3', 'Boing, boing, home!'),
  ship('cheer-4', 'Not one little one left behind!'),
  ship('cheer-5', 'Wow, captain! You looked ahead!'),
  ship('cheer-6', 'Ha! Too slow, lava!'),
]

export const LAVA_OOPS = [
  ship('oops-1', 'Oopsie! Somebody is all alone there. Again!'),
  ship('oops-2', 'Glub, glub! There goes our stone. Again!'),
  ship('oops-3', 'Eek! No way across. Beam up!'),
]
