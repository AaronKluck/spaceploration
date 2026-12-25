# spaceploration

A playground app I made for my kid. Let's see how it goes!

It's a 3D space game: build a rocket, fly to the Moon, dig for ice, and use it to reach Mars and the asteroid belt.

```bash
npm install
npm run dev
```

- `npm test` checks the flight rules, digging puzzle and saved games.
- `npm run voices` records new or changed lines with [Kokoro](https://github.com/hexgrad/kokoro), on this computer. It needs `ffmpeg`, and downloads a 310 MB speech model the first time.
- `npm run build` makes a static site in `dist/`.

What it does and where it's going: [docs/DESIGN.md](docs/DESIGN.md). To add a fact or a place, start in `src/content/places.ts`.
