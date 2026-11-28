import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import { versionDefine } from './vite.version.ts'

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url))

// One site, several skins of the same game:
//   /            skin picker (index.html + public/skins.json)
//   /classic/    original pixel-art Tabletop Racer
//   /papercraft/ pop-up paper Tabletop Racer (three.js)
// To add a skin: add <name>/index.html here, list it in `input`, and add an entry to public/skins.json.
export default defineConfig({
  define: versionDefine,
  resolve: {
    alias: { 'papercraft/': at('./papercraft/src/papercraft/') },
  },
  build: {
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      input: {
        main: at('./index.html'),
        classic: at('./classic/index.html'),
        papercraft: at('./papercraft/index.html'),
      },
    },
  },
})
