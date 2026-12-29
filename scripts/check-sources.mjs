// Manual editorial check. Never overwrite reviewed catalogue values.
import { moonOrbits } from '../src/data/moons.ts'

async function rows(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(20000) })
  if (!response.ok) throw Error(url + ' HTTP ' + response.status)
  const html = await response.text()
  const data = [...html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(row =>
    [...row[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(cell =>
      cell[1].replace(/<[^>]+>|&nbsp;/g, ' ').replace(/\s+/g,' ').trim()))
  if (data.length < 10) throw Error('Review table structure at ' + url)
  console.log(new Date().toISOString(), url, data.length, 'rows')
  return data
}

const [elements, discoveries, periods] = await Promise.all([
  rows('https://ssd.jpl.nasa.gov/sats/elem/'),
  rows('https://ssd.jpl.nasa.gov/sats/discovery.html'),
  rows('https://nssdc.gsfc.nasa.gov/planetary/factsheet/joviansatfact.html'),
])
const normalize = name => name.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/^philophrosyn$/, 'philophrosyne').replace(/^magaclite$/, 'megaclite')
const remote = new Map(elements.filter(row => row.length >= 14 && /^\d+$/.test(row[0]))
  .map(row => [normalize(row[2]), row]))
const years = new Map(discoveries.filter(row => row.length > 4 && /^\d{4}(,|$)/.test(row[3]))
  .map(row => [normalize(row[1] || row[2]), Number(row[3].split(',')[0])]))
const changes = []
for (const [,id,,axis,period,e,year] of moonOrbits) {
  const key = normalize(id)
  const row = remote.get(key)
  if (!row) { changes.push([id, 'missing elements']); continue }
  remote.delete(key)
  const nasa = ['io','europa','ganymede','callisto'].includes(id)
  const p = nasa ? periods.find(r => r[0]?.toLowerCase().startsWith(id + ' (') && r[4] === 'S')?.[3] : row[13]
  for (const [field, stored, actual] of [
    ['axis (km)', axis, row[7]], ['eccentricity', e, row[8]], ['period (d)', period, p],
    ['discovery', year, year ? years.get(key) : 0],
  ]) {
    if (actual == null || actual === '' || Number(actual) !== stored) changes.push([id, field, stored, actual ?? 'missing'])
  }
}
for (const row of remote.values()) changes.push([row[2], 'unmatched JPL row', row[1]])
console.log(moonOrbits.length, 'catalogue entries,', changes.length, 'items to review')
if (changes.length) {
  console.table(changes)
  process.exitCode = 1
}
