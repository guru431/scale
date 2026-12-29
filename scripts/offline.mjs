import { readdir, readFile, writeFile, stat } from 'node:fs/promises'
import { createHash } from 'node:crypto'

const notices = await Promise.all(['react', 'react-dom', 'scheduler', 'lucide-react', '@fontsource-variable/onest'].map(async name =>
  name + '\n\n' + await readFile('node_modules/' + name + '/LICENSE', 'utf8')))
notices.push(`World Scale — Earth and Humanity timelines
Dates, place coordinates and article titles · Wikidata contributors · https://www.wikidata.org/ · CC0
Local article extracts · Russian and English Wikipedia contributors · https://ru.wikipedia.org/ · https://en.wikipedia.org/
Abridged, formatting removed. Individual credits and revision links appear in the event cards.
CC BY-SA 4.0 · https://creativecommons.org/licenses/by-sa/4.0/`)
notices.push(`World Scale — astronomy data
HYG v4.1 by David Nash / Astronexus · https://github.com/astronexus/HYG-Database
OpenNGC by Mattia Verga · https://github.com/mattiaverga/OpenNGC
Adapted catalogues (selected entries and columns, rounded and converted coordinates, matched names)
CC BY-SA 4.0 · https://creativecommons.org/licenses/by-sa/4.0/
Minor planet data · NASA/JPL Small-Body Database · https://ssd-api.jpl.nasa.gov/doc/sbdb_query.html
Wikipedia article titles · Wikimedia contributors · https://dumps.wikimedia.org/
Planet and sky textures · INOVE / Solar System Scope · https://www.solarsystemscope.com/textures/
CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/

Hubble Messier images · https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/
` + Object.entries(JSON.parse(await readFile('src/data/hubble.json','utf8'))).map(([m,credit]) => 'M' + m + ' · ' + credit).join('\n'))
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
const estimated = (await Promise.all(files.map(f => stat('dist'+f)))).reduce((n,f) => n + f.size, 0)
await writeFile('dist/index.html', html.replace('</head>',
  '<meta name="offline-size" content="' + estimated + '"><meta name="build" content="' + cache + '"><meta name="map-assets" content="' + mapAssets.join(' ') + '"></head>'))
const hashes = {}, sizes = {}
let bytes = 0
for (const file of files) {
  const data = await readFile('dist' + file)
  hashes[file] = createHash('sha256').update(data).digest('hex')
  sizes[file] = data.length
  bytes += data.length
}
await writeFile('dist/sw.js', 'const cacheName = ' + JSON.stringify(cache) + ', hashes = ' + JSON.stringify(hashes) +
  ', bytes = ' + bytes + ', sizes = ' + JSON.stringify(sizes) + '\n' + script)
console.log(files.length, 'files for offline use,', cache)
