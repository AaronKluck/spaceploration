import type { Line } from '../narration/narrator'
import { ship } from './galaxyLines'

/** What the warp ship says while he builds something with two shadows. */
export const SHADOW_LINES = {
  steps: ship('shadow-steps', 'Drag a piece onto the floor! Look at the walls. A glimmer wakes up when a shadow covers it.'),
  turning: ship('shadow-turning', 'Tap a piece to turn it! From one side it can look wide, and from the other side thin.'),
  sinking: ship('shadow-sinking', 'Every piece you put down takes a bit of time, and the suns go down. Be done before both of them are gone!'),
  clouds: ship('shadow-clouds', 'Now there are clouds in front of the suns. Build first, and think of the shadows in your head! Then tap Shine!'),
  taken: ship('shadow-taken', 'See the puddles on the floor? Nothing can stand there. You have to build around them!'),
  extra: ship('shadow-extra', 'I brought one piece too many. Which one don’t you need?'),
  tooBig: ship('shadow-big', 'Oops, too much shadow! The red squares want to stay in the light.'),
  look: ship('shadow-look', 'Not yet! Look at both walls. Then move a piece, and the clouds come back.'),
  tallest: ship('shadow-tallest', 'Here is a trick! Start with the tallest piece. It goes where the glimmers reach the highest, on both walls!'),
  sunset: ship('shadow-sunset', 'One sunset, and another sunset! Now it is dark, and all the glimmers wake up. Tomorrow we try again!'),
  morning: ship('shadow-morning', 'Good morning, two suns! I put one piece in its place for you.'),
  again: ship('shadow-again', 'Good morning! Here is a new one, and I put a piece in its place for you.'),
  fresh: ship('shadow-fresh', 'Good morning, two suns! Here is a new one for you.'),
  helped: ship('shadow-helped', 'Here is a new one, and I put a piece in its place for you.'),
  next: ship('shadow-next', 'Both shadows fit! Look how the glimmers glow! Come along, there is another wall!'),
} satisfies Record<string, Line>

/** After the first one he ever finishes, only one of these. */
export const SHADOW_CHEERS = [
  ship('shadow-cheer-1', 'Two suns, two shadows, and one clever captain!'),
  ship('shadow-cheer-2', 'Ooh, they glow! Hee hee!'),
  ship('shadow-cheer-3', 'Wide from here, thin from there! Perfect!'),
  ship('shadow-cheer-4', 'Not one glimmer left asleep!'),
  ship('shadow-cheer-5', 'My own shadow is clapping! Both of them!'),
  ship('shadow-cheer-6', 'Wiggle, wiggle! They love the dark!'),
]

/** When the shadows do not fit again. */
export const SHADOW_OOPS = [
  ship('shadow-oops-1', 'Hmm, not quite!'),
  ship('shadow-oops-2', 'Almost! One of the walls is not happy.'),
  ship('shadow-oops-3', 'Oopsie! Try turning a piece.'),
  ship('shadow-oops-4', 'That is a funny shadow! But it does not fit yet.'),
]
