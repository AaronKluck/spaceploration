/** Builds only the planet drums, for a private page: node tools/page/demo.mjs <new folder> */
import { resolve } from 'node:path'
import { build } from 'vite'

const root = resolve(import.meta.dirname, '../..')
await build({
  root: resolve(root, 'tools/page'),
  base: './',
  publicDir: false,
  logLevel: 'warn',
  plugins: [
    {
      name: 'only-drums',
      enforce: 'pre',
      transform: (code, id) => (id.endsWith('src/narration/narrator.ts') ? code.replace("'./voice/*.mp3'", "'./voice/ship-drums-*.mp3'") : undefined),
    },
  ],
  build: {
    outDir: resolve(process.argv[2]),
    emptyOutDir: false,
    assetsDir: 'a',
    assetsInlineLimit: 1_000_000,
    chunkSizeWarningLimit: 5000,
    rollupOptions: { input: resolve(root, 'tools/page/demo.html'), output: { assetFileNames: 'a/[name][extname]', entryFileNames: 'a/demo.js' } },
  },
})
