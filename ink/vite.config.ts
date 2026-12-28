import { defineConfig, type Plugin } from 'vite'

/** Puts the script and all pictures into one index.html, so the game is a single file that works offline. */
const singleFile = (): Plugin => ({
  name: 'single-file',
  enforce: 'post',
  generateBundle(_options, bundle) {
    const html = bundle['index.html']
    if (html?.type !== 'asset') { return }
    for (const [name, file] of Object.entries(bundle)) {
      if (file.type !== 'chunk') { continue }
      const code = file.code.replace(/<\/script/g, '<\\/script').replace(/<!--/g, '<\\!--')
      html.source = String(html.source)
        .replace(/<script type="module"[^>]*><\/script>/, '')
        .replace('</body>', () => `<script type="module">${code}</script>\n</body>`)
      delete bundle[name]
    }
  }
})

export default defineConfig({
  base: './',
  build: { assetsInlineLimit: 10_000_000, modulePreload: false, chunkSizeWarningLimit: 4000 },
  plugins: [singleFile()]
})
