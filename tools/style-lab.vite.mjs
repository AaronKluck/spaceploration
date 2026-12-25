// Builds the style lab on its own and shares just that over Wi-Fi, so a phone can open it.
export default {
  build: { outDir: 'dist-lab', rollupOptions: { input: 'style-lab.html' } },
  preview: { host: true, port: 5280, strictPort: true },
}
