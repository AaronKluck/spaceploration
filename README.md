# spaceploration

A playground app I made for my kid. Let's see how it goes!

**Play it: <https://aaronkluck.github.io/spaceploration/>**

It's a 3D space game: build a rocket, fly to the Moon, dig for ice, and use it to reach Mars and the asteroid belt.

```bash
npm install
npm run dev
```

- `npm test` checks the flight rules, the puzzles and saved games.
- `npm run voices` records new or changed lines with [Kokoro](https://github.com/hexgrad/kokoro), on this computer. It needs `ffmpeg`, and downloads a 310 MB speech model the first time.
- `npm run build` makes a static site in `dist/`.
- `npm run publish-game` puts what is on `main` on the page above. It goes to the `gh-pages` branch, which only holds the files that the game needs to run, plus those of the version before for anyone who still has that one open.

What it does and where it's going: [docs/DESIGN.md](docs/DESIGN.md). To add a fact or a place, start in `src/content/places.ts`.
