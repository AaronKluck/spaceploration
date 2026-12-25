# Spaceploration: design

A browser-based 3D space game for a curious 6-year-old who loves Lego, Minecraft, explosions and space facts.

Status: building the first playable version.

## Principles

1. **Fun first, then true.** Every fact is attached to something he did or can see.
2. **Playable without reading.** Everything important is spoken. Text is short and large.
3. **No dead ends.** Failure is funny, explained in one sentence, and retried in one tap. Mini-games get easier after misses.
4. **Real and invented are never mixed up.** Every statement carries a truth level.
5. **Small and polished beats big and rough.** We finish one stage before starting the next.

## The loop

Build a rocket → fly somewhere → do something fun there → earn new rocket tech → reach farther places.

A session should feel complete in 10 to 15 minutes.

## Progression

| Stage | Places | Earns | What it rests on |
|---|---|---|---|
| 1 | Earth, Moon | Ice into fuel | Real: there is ice near the Moon's poles, and water can be split into hydrogen and oxygen |
| 2 | Mars | Methane fuel | Real chemistry: Mars has carbon dioxide air and water ice |
| 3 | Asteroid belt (Vesta, Ceres) | Ion engine | Real: NASA's Dawn used one to visit both |
| 4 | Jupiter, Saturn, their big moons | Gravity slingshot, nuclear power | Real: Voyager and Cassini used both. The nuclear part makes electricity, not thrust |
| 5 | Uranus, Neptune, Pluto | Giant light sail, fusion engine | Scientists are working on it: small solar sails have flown; fusion engines have not |
| 6 | Alien ruins at the edge of the solar system | Warp drive | Made up |
| 7 | Nearby stars with known planets | Star map, alien friends | Real stars and planets, imagined scenery |
| 8 | Black holes, pulsars, nebulae | The weird stuff | Real objects, made-up visit |

The ruins stay out past Pluto on purpose. They mark the point where the story turns from science to science fiction. The alien who narrates made-up things is met there.

Mercury and Venus are optional side trips that open with stage 2.

## Rocket builder

Parts snap onto a vertical stack, with side slots for boosters and fins. No free placement, no rotation controls.

**Parts:** nose or capsule, fuel tank, oxidizer tank, engine, side booster, fins, stage separator. Later stages add the earned tech.

**What decides the flight:**

| Check | If it fails |
|---|---|
| Has fuel *and* oxidizer | Sad little puff. "Fire needs oxygen. Add a blue tank!" |
| Pushes harder than it weighs | Shakes, never leaves the pad. "Too heavy! Add an engine." |
| Balanced left and right | Corkscrews into the sea. "One side pushed harder." |
| Has fins or steering | Tips over |
| Enough range for the destination | Falls short and drifts home. "Almost! Drop empty tanks on the way up." |

Underneath, range uses the real rocket equation with friendly numbers, so staging really helps and heavier rockets really struggle. He only sees a "how far can it go" bar with planets marked on it.

The ion engine is a deliberate puzzle: it cannot lift off from Earth, but it goes very far once in space. The answer is to put it on top of a chemical stage.

Failed launches never destroy a design. He gets it back immediately.

## Exploring

- Tap a destination. The camera follows the rocket there in 5 to 10 seconds, skippable.
- At the planet: drag to spin, tap glowing hotspots. Three to five per place, chosen for wow.
- Each place has one activity that earns something.
- A visit adds a card to his collection. For real places, the card shows an actual photo.

### Mini-games

Five reusable types, dressed differently per place. We do not build one-off games.

| Type | Examples |
|---|---|
| Land | Moon (no air), Mars (parachute), Titan (thick air) |
| Dig | Moon ice, Mars ice, Europa |
| Catch | Asteroid samples, Saturn ring ice, comet dust |
| Aim | Gravity slingshot, light sail |
| Repair | Rover, satellite, alien gate |

### Two maps

- **Easy map:** big planets, close together. Used for play.
- **Real map:** true sizes and distances. One button smoothly morphs between them, and the planets shrink to specks.

The real map also shows travel times. The Moon is about 3 days away, Mars about 7 months, and at Voyager 1's speed the nearest star is over 70,000 years away. That is the reason he needs a warp drive.

## Real or made up

| Level | Badge | Voice |
|---|---|---|
| **We know** | Green check | Friendly scientist |
| **Scientists think** | Yellow question mark | Friendly scientist |
| **Made up** | Pink star | Goofy alien |

Never rely on color alone: icon, word and voice all differ.

Exoplanets need care. We often know a planet's size, year length and rough temperature, but not its appearance. The planet gets **We know** facts, and its scenery is labeled **Made up**.

Each *We know* and *Scientists think* fact must have a source link in its data. Parents can see sources; he does not have to.

## Art style

One planet generator makes both real and invented worlds, so they look like they belong together. A world is described by rules (bands, oceans, craters, colors), and the style decides how to draw it. For real places the rules are matched to NASA images so key features are recognizable.

The style is **Toy Box**: glossy plastic, snap-together parts, soft shadows. (Comic ink and all-cubes versions were tried and dropped.)

All shapes are built in code. Generated images are only for flat things: characters, collection cards, icons. They are a poor fit for planet surfaces, which need to wrap around a ball without a visible seam.

## Voice and sound

- Audio is generated ahead of time from the fact data and shipped as files. The game never calls an AI service or contains a key, so it costs nothing to play and works offline.
- The browser's built-in voice stands in until then.
- Dad recording some lines is an option. The audio lookup does not care where a file came from.

## Tech

- Three.js, TypeScript, Vite. A static site with no server.
- Progress is saved in the browser.
- Touch works from day one: big targets, nothing that needs hover or a right click.
- Tablet target: Amazon Fire. Aim for 30 frames per second, under 150 draw calls and under 300,000 triangles per scene. Amazon says parents can add approved web addresses for a child, so a hosted site should be reachable. **Untested:** whether the kids' browser runs 3D well. Check this early with the first playable version.

Suggested layout:

```
src/
  content/     places, facts, parts, mini-game settings (data only)
  world/       planet generator and style
  builder/     rocket builder and flight rules
  travel/      maps and flight animation
  minigames/   one folder per type
  narration/   speech, captions, badges
  save/        progress
```

Content is plain data checked by a schema, so new places can be added in parallel without touching game code. Flight rules are plain functions with unit tests and no 3D in them.

## First playable version

Done when he can do all of this without help from an adult reading the screen:

- Build a rocket from 6 to 8 parts, with at least three funny ways to fail
- Launch, and fly to the Moon
- Land on the Moon, then dig for ice to earn new fuel
- Use that to reach Mars, and explore it
- Hear every fact spoken, with truth badges
- Morph to the real map and back
- Close the browser and find his progress still there

Not in this version: anything past Mars, the alien, generated art, accounts, sharing.

**Then we stop and watch him play before building stage 3.** Things to look for: where he gets stuck, what he repeats for fun, what he skips.

## How the work splits

First, in one session: project structure, content format, planet generator in the chosen style.

Then in parallel, since each touches its own folder: builder and flight rules; travel and maps; Land and Dig games; Moon and Mars content with sources; narration.

## Open questions

- What is the game called, and does his character have a name?
- Dad's voice, generated voices, or both?
