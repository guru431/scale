import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

const notices = await Promise.all(['react', 'react-dom', 'scheduler', 'lucide-react', '@fontsource-variable/onest'].map(async name =>
  name + '\n\n' + await readFile('node_modules/' + name + '/LICENSE', 'utf8')))
for (const path of ['qrcode/license','dijkstrajs/LICENSE.md']) notices.push(path+'\n'+await readFile('node_modules/'+path,'utf8'))
notices.push(`World Scale — Earth and Humanity timelines
Dates, place coordinates and article titles · Wikidata contributors · https://www.wikidata.org/ · CC0
Local article extracts · Russian and English Wikipedia contributors · https://ru.wikipedia.org/ · https://en.wikipedia.org/
Abridged, formatting removed. Individual credits and revision links appear in the event cards.
CC BY-SA 4.0 · https://creativecommons.org/licenses/by-sa/4.0/`)
notices.push(`World Scale — Depth
Global relief, SRTM15+ V2.7 (Tozer et al., 2019, https://doi.org/10.1029/2019EA000658).
GMT 15 arc minute filtered pixel grid, rounded to integer metres for this atlas.
https://www.generic-mapping-tools.org/remote-datasets/earth-relief.html`)
notices.push(`World Scale — Earth reconstructions
Cao, Collins, Pisarevsky, Flament, Li, Hasterok and Müller (2024). https://doi.org/10.5281/zenodo.13628813
Reconstructed with pyGPlates at 10 Myr steps, simplified, quantised and projected for this atlas.
PhanDA by Judd et al. (2024), selected and rounded temperature and CO2 percentiles. https://github.com/EJJudd/PhanDA
CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/
Atmospheric oxygen, Mills et al. (2023), block averages. https://github.com/bjwmills/AREPS_2023_O2_estimate
HadCRUT5, Met Office and University of East Anglia, global annual anomalies, 1850–2025. Contains public sector information licensed under the Open Government Licence v3.0.
https://hadleyserver.metoffice.gov.uk/hadobs/hadcrut5/ · https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
CO2, NOAA Global Monitoring Laboratory and EPA via Our World in Data. https://ourworldindata.org/grapher/co2-long-term-concentration
NOAA/NCEI magnetic dip poles. https://www.ncei.noaa.gov/products/wandering-geomagnetic-poles
Apparent polar wander, Vaes et al. (2023), Table S3, rounded. https://github.com/bramvaes/GlobalAPWP
Polarity boundaries, IODP Expedition 342, Table T7. https://publications.iodp.org/proceedings/342/102/102_t7.htm
Local Wikimedia Commons thumbnails retain individual attribution, original links and licences in the atlas.`)
notices.push(`World Scale — astronomy data
Planetary Systems Composite Parameters, NASA Exoplanet Archive (Caltech under contract with NASA, Exoplanet Exploration Program), accessed 2026-12-31.
https://exoplanetarchive.ipac.caltech.edu/ · Christiansen et al. (2025)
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
for (const entry of await readdir('dist', { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue
  const path = (entry.parentPath + '/' + entry.name).replaceAll('\\', '/')
  const url = path.slice(path.lastIndexOf('dist/') + 4)
  if (url !== '/sw.js') files.push(url)
}
files.sort()
const version = createHash('sha256')
const script = await readFile('scripts/worker.js', 'utf8')
const mapAssets = files.filter(f => /^\/assets\/RegionMap-.*\.(js|css)$/.test(f))
if (mapAssets.length !== 2) throw Error('Expected separate map JS and CSS assets')
const html = (await readFile('dist/index.html','utf8')).replace(/<meta name="(?:offline-size|build|map-assets|profiles)"[^>]*>/g,'')
const hashes = {}, sizes = {}
const profiles = { core:0, ru:0, en:0, full:0 }
for (const file of files) {
  const data = file==='/index.html' ? Buffer.from(html) : await readFile('dist'+file)
  version.update(file).update(data)
  if (file==='/index.html') continue
  hashes[file] = createHash('sha256').update(data).digest('hex')
  sizes[file] = data.length
  const language = /^\/(?:history|humanity)\/(ru|en)\//.exec(file)?.[1]
  for (const key of Object.keys(profiles)) if (!language || key===language || key==='full') profiles[key]+=data.length
}
const cache = 'scale-' + version.update(script).digest('hex').slice(0, 16)
let length=0, document
do {
  length = document ? Buffer.byteLength(document) : 0
  document=html.replace('</head>', '<meta name="offline-size" content="' + (profiles.full+length) +
    '"><meta name="profiles" content="' + Object.values(profiles).map(n=>n+length).join(' ') +
    '"><meta name="build" content="' + cache + '"><meta name="map-assets" content="' + mapAssets.join(' ') + '"></head>')
} while (length!==Buffer.byteLength(document))
await writeFile('dist/index.html',document)
hashes['/index.html']=createHash('sha256').update(document).digest('hex')
sizes['/index.html']=length
const bytes=profiles.full+length
await writeFile('dist/sw.js', 'const cacheName = ' + JSON.stringify(cache) + ', hashes = ' + JSON.stringify(hashes) +
  ', bytes = ' + bytes + ', sizes = ' + JSON.stringify(sizes) + '\n' + script)
console.log(files.length, 'files for offline use,', cache)
