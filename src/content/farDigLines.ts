import type { Line } from '../narration/narrator'
import { ship } from './galaxyLines'

/** What the warp ship says about the digs at other stars. The lights and the battery are explained in DIG_LINES. */
export const FAR_DIG_LINES = {
  burrow: ship('dig-burrow', 'See the fuzzy little diggers? Tickle one, and off it runs, the way its arrow points! It digs a whole tunnel for you, with only one tap!'),
  ran: ship('dig-ran', 'Whee! Run, little digger, run!'),
  slide: ship('dig-slide', 'Hear the drum? One, two, boom! After every third tap, two layers slide over. Look at the yellow arrows!'),
  slid: ship('dig-slid', 'Boom! Everybody slide over!'),
  lava: ship('dig-lava', 'Hot, hot, hot! The lava comes up, and it swallows one layer after the other. So get the deepest ones first, captain!'),
  rose: ship('dig-rose', 'Uh-oh, here comes the lava!'),
  swallowed: ship('dig-swallowed', 'Oh no, the lava was faster! Next time, get the deepest ones first. Let’s try a new spot!'),
} satisfies Record<string, Line>
