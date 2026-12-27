// Builds one site: the menu at the root and every game from games.json in its own folder.
// Usage: node build.mjs [output folder]. Vercel runs it, see ph6-deploy/frontend/vercel.json
import { execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const out = resolve(process.argv[2] ?? join(here, 'dist'))
const games = JSON.parse(readFileSync(join(here, 'games.json'), 'utf8'))

function build(folder, target) {
  const run = (command) => { execSync(command, { cwd: folder, stdio: 'inherit', env: { ...process.env, VITE_HUB: '../' } }) }
  if (!existsSync(join(folder, 'package.json'))) { throw new Error(`No game in ${folder}`) }
  if (!existsSync(join(folder, 'node_modules'))) { run('npm ci --include=dev --no-audit --no-fund') }
  run('npx tsc --noEmit')
  run(`npx vite build --emptyOutDir --outDir "${target}"`)
}

rmSync(out, { recursive: true, force: true })
build(here, out)
for (const game of games) {
  if (!existsSync(join(here, 'public/covers', `${game.id}.webp`))) { throw new Error(`No cover for ${game.id}`) }
  build(resolve(here, '..', game.folder), join(out, game.id))
}

// The list of files with their versions: a phone downloads only what has changed
const files = {}
for (const entry of readdirSync(out, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) { continue }
  const path = join(entry.parentPath ?? entry.path, entry.name)
  files[relative(out, path).split(sep).join('/')] = createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 12)
}
const worker = readFileSync(join(here, 'sw.js'), 'utf8')
if (!worker.includes('/* FILES */ {}')) { throw new Error('sw.js has no place for the list of files') }
writeFileSync(join(out, 'sw.js'), worker.replace('/* FILES */ {}', () => JSON.stringify(files)))
console.log(`Site: ${out}, ${Object.keys(files).length} files`)
