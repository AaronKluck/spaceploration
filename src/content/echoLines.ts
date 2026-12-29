import type { Line } from '../narration/narrator'
import { ship } from './galaxyLines'

/** What the warp ship says on the station where he sees himself twice. */
export const ECHO_LINES = {
  two: ship('echo-two', 'Whoa, there are two of you! The golden one is your echo. It does everything you do, but four steps later!'),
  plate: ship('echo-plate', 'Click! As long as somebody stands on that button, its gate is open.'),
  closed: ship('echo-closed', 'That gate is closed. Somebody has to stand on the button with the same shape!'),
  opened: ship('echo-opened', 'Ha! Your echo stepped on the button, and opened the gate for you! Go, go, go!'),
  wait: ship('echo-wait', 'You are faster than your echo! Tap Wait, and let it catch up.'),
  shapes: ship('echo-shapes', 'Two gates and two buttons! Look at the shapes, to see which ones belong together.'),
  both: ship('echo-both', 'Look, two buttons for one gate! Somebody has to stand on each of them at the same time.'),
  three: ship('echo-three', 'Light can go around a black hole twice! So now you have two echoes, and the second one is even later.'),
  pair: ship('echo-pair', 'Here is a trick! First step on the button that is far from the gate. Then stand on the one right beside the gate, and wait for your echo!'),
  order: ship('echo-order', 'Here is a trick! Step on both buttons before you go, and start with the one for the first gate. Then your echo opens both gates for you!'),
  dark: ship('echo-dark', 'Uh-oh, your lamp is empty! I will beam you back, and we try again.'),
  again: ship('echo-again', 'All right, back to the start!'),
  watch: ship('echo-watch', 'That was a tricky one. Watch, this is a way! Then I have a new one for you.'),
  hint: ship('echo-hint', 'I will help you a bit. The yellow ring shows a good step!'),
} satisfies Record<string, Line>

/** One of these after every station. */
export const ECHO_CHEERS = [
  ship('echo-cheer-1', 'You and you make a great team!'),
  ship('echo-cheer-2', 'High five! And high five again, a bit later!'),
  ship('echo-cheer-3', 'Hee hee! You held the gate open for yourself!'),
  ship('echo-cheer-4', 'Wow, captain! And wow, other captain!'),
  ship('echo-cheer-5', 'Click, whoosh, and through! Twice!'),
  ship('echo-cheer-6', 'I can’t tell which one of you is smarter!'),
]

export const ECHO_OOPS = [
  ship('echo-oops-1', 'Oopsie, all dark again! Beam up!'),
  ship('echo-oops-2', 'Too many steps! Beam up, both of you!'),
  ship('echo-oops-3', 'Lights out! Once more!'),
]
