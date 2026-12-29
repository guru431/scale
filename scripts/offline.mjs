import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

const notices = await Promise.all(['react', 'react-dom', 'scheduler', 'lucide-react', '@fontsource-variable/onest'].map(async name =>
  name + '\n\n' + await readFile('node_modules/' + name + '/LICENSE', 'utf8')))
await writeFile('dist/licenses.txt', notices.join('\n\n'))

const files = []
const version = createHash('sha256')
for (const entry of (await readdir('dist', { recursive: true, withFileTypes: true })).filter(e => e.isFile())) {
  const path = (entry.parentPath + '/' + entry.name).replaceAll('\\', '/')
  const url = path.slice(path.lastIndexOf('dist/') + 4)
  if (url === '/sw.js') continue
  version.update(url).update(await readFile(path))
  files.push(url)
}
const script = await readFile('scripts/worker.js', 'utf8')
const cache = 'scale-' + version.update(script).digest('hex').slice(0, 16)
const mapAssets = files.filter(f => /^\/assets\/RegionMap-.*\.(js|css)$/.test(f))
if (mapAssets.length !== 2) throw Error('Expected separate map JS and CSS assets')
const html = await readFile('dist/index.html', 'utf8')
await writeFile('dist/index.html', html.replace('</head>',
  '<meta name="build" content="' + cache + '"><meta name="map-assets" content="' + mapAssets.join(' ') + '"></head>'))
const hashes = {}
let bytes = 0
for (const file of files) {
  const data = await readFile('dist' + file)
  hashes[file] = createHash('sha256').update(data).digest('hex')
  bytes += data.length
}
await writeFile('dist/sw.js', 'const cacheName = ' + JSON.stringify(cache) + ', hashes = ' + JSON.stringify(hashes) +
  ', bytes = ' + bytes + '\n' + script)
console.log(files.length, 'files for offline use,', cache)
