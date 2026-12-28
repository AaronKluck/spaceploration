import type { Core } from './stops'

/**
 * The stars to squeeze. With one star, he sees what comes out of a squeeze, and where he would get stuck. For two, there are
 * lumps of iron in the way. For three, some have a piece too many, and then he makes iron. `luck` keeps out the ones where the
 * first idea works. Finding the big ones takes too long on a tablet, so they are ready-made, in the way `written` in
 * furnaceDeal.ts writes them.
 */
export const CORES: Core[][] = [
  [
    // The hand shows this one: first something out of the way, and then a squeeze.
    { lanes: 4, deep: 3, stuff: [1, 1, 2], goal: 3, spare: 1, least: 1, covered: true, gentle: true, guess: 0.5 },
    { lanes: 4, deep: 3, stuff: [1, 1, 2, 3], goal: 4, spare: 1, least: 1, gentle: true },
    { lanes: 4, deep: 3, stuff: [1, 1, 1, 1, 2, 2], goal: 4, spare: 1, least: 1, gentle: true },
  ],
  [
    { lanes: 4, deep: 3, stuff: [1, 1, 1, 1, 2, 2], goal: 4, spare: 1, least: 1, luck: 0.6 },
    { lanes: 4, deep: 3, stuff: [1, 1, 1, 1, 2, 2], goal: 4, lumps: 1, spare: 1, least: 1, luck: 0.4 },
    { lanes: 4, deep: 4, stuff: [1, 1, 1, 1, 2, 2, 3, 3], goal: 5, spare: 1, least: 2, luck: 0.35 },
    { lanes: 4, deep: 4, stuff: [1, 1, 1, 1, 2, 2, 3, 3], goal: 5, lumps: 1, spare: 1, least: 2, luck: 0.3, made: ['13 1261 123 - 4', '31 26 1 1312 3', '131 1263 21 - 4', '161 32 13 12 4', '3 1 126 1231 4', '- 1216 13 123 4', '1321 26 1 13 3', '1 213 1621 3 3', '21 16 12 313 4', '161 32 1 123 4', '123 1621 1 3 4', '1312 16 312 - 3'] },
    { lanes: 4, deep: 4, stuff: [1, 1, 1, 1, 2, 2, 3, 3], goal: 5, lumps: 2, spare: 1, least: 2, luck: 0.25, made: ['61 1 263 1213 4', '131 123 2 661 3', '21 16 3261 31 3', '31 12 136 612 3', '2613 1 1 3162 3', '13 1212 66 13 3', '2 136 61 1312 4', '131 612 132 6 3', '132 161 63 12 4', '12 6132 13 61 3', '613 261 13 12 4', '361 13 121 26 4'] },
  ],
  [
    { lanes: 4, deep: 3, stuff: [1, 1, 2, 2, 3], goal: 4, lumps: 1, burps: 1, spare: 1, least: 1, luck: 0.35 },
    { lanes: 4, deep: 4, stuff: [1, 1, 1, 1, 2, 2, 3], goal: 4, lumps: 1, burps: 1, spare: 0, least: 2, luck: 0.25 },
    { lanes: 4, deep: 4, stuff: [1, 1, 1, 2, 3, 4], goal: 5, lumps: 1, burps: 1, spare: 0, least: 2, luck: 0.2 },
    { lanes: 4, deep: 4, stuff: [1, 1, 2, 3, 4, 5], goal: 6, lumps: 2, spare: 0, least: 2, luck: 0.2, made: ['416 13 6 25 4', '6 63 41 125 3', '36 41 - 5126 4', '465 1 32 61 3', '41 6153 - 62 4', '26 13 561 4 4', '5 3124 6 16 4', '6 31 46 152 4', '1 641 - 3562 3', '36 5 216 41 4', '6124 13 65 - 4', '3 5 4161 62 4'] },
    { lanes: 4, deep: 4, stuff: [1, 1, 2, 2, 3, 4, 5], goal: 6, lumps: 1, burps: 1, spare: 0, least: 2, luck: 0.15, made: ['2 254 163 1 4', '236 5 41 12 3', '5 41 2162 3 3', '13 6 4 2512 3', '2 16 125 34 4', '32 526 14 1 3', '3126 - 4 152 3', '2153 4 162 - 4', '25 13 4 162 4', '16 251 42 3 3', '2141 32 5 6 3', '156 2 214 3 4'] },
    { lanes: 4, deep: 4, stuff: [1, 1, 2, 3, 3, 3, 4, 5], goal: 6, lumps: 1, burps: 1, spare: 0, least: 2, luck: 0.12, made: ['31 1423 3 56 3', '436 - 513 231 3', '1236 13 43 5 4', '3541 3 126 3 3', '3621 353 - 14 3', '3 3165 13 24 2', '3 5214 3 361 2', '63 31 32 154 2', '3 3 634 1251 3', '- 31 5263 134 3', '63 2435 13 1 3', '36 23 3451 1 3'] },
    { lanes: 4, deep: 4, stuff: [1, 1, 2, 3, 3, 3, 4, 5], goal: 6, lumps: 2, burps: 1, spare: 0, least: 2, luck: 0.1, made: ['6153 32 146 3 3', '163 3 5614 32 4', '13 15 234 663 2', '3151 664 3 32 3', '513 3 634 126 3', '4365 231 6 13 4', '6345 1 362 13 4', '31 41 36 6523 2', '13 32 4631 56 4', '1245 36 613 3 4', '1 1536 463 32 4', '2631 563 43 1 4', '215 3 41 3663 4', '23 3661 453 1 3', '3126 353 14 6 4', '5134 326 16 3 4', '- 3132 6361 54 4', '- 5431 13 3662 4', '4135 3 1 6632 3', '2 361 35 4361 3', '315 36 614 32 4', '6136 24 31 35 4', '261 - 453 6313 2', '1642 6 313 53 3'] },
  ],
]
