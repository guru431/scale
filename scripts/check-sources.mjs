// Manual editorial check. Never overwrite reviewed catalogue values.
import { normalize, sourceRows } from './source-rows.ts'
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
const { remote, years, changes } = sourceRows(elements, discoveries)
for (const [,id,,axis,period,e,year] of moonOrbits) {
  const key = normalize(id)
  const row = remote.get(key)
  if (!row) { changes.push([id, 'missing elements']); continue }
  remote.delete(key)
  const nasa = ['io','europa','ganymede','callisto'].includes(id)
  const solutions = nasa ? periods.filter(r => r[0]?.toLowerCase().startsWith(id + ' (') && r[4] === 'S') : []
  if (nasa && solutions.length !== 1) changes.push([id, 'expected one sidereal period', solutions.length])
  const p = nasa ? solutions[0]?.[3] : row[13]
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
