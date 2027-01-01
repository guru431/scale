import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { catalogs, keyFor, measure, orbitRange } from './catalog'
import { previewImport, validView } from './library'
import { search } from './search'
import { DAY_MS, YEAR, intersects, nearest } from './scale'
import { photos } from './data/photos'

const today = Date.UTC(2026, 11, 29)
const entries = catalogs.ru.chronology(today)
const bodies = catalogs.ru.bodies
const read = (file: string) => readFileSync(file, 'utf8')

it('selects one period at the boundary, includes ongoing events and finds the closest end', () => {
  const ice = entries.find(e => e.id === 'paleozoic-ice')!
  const periods = catalogs.ru.periods
  for (const p of periods.filter(p => ['Карбон','Пермь'].includes(p.short))) {
    expect(intersects(ice, -p.start, -p.end, true)).toBe(true)
  }
  for (const age of [201.4e6, 66e6]) {
    const event = entries.find(e => e.age === age)!
    expect(periods.filter(p => intersects(event, -p.start, -p.end, true))).toHaveLength(1)
  }
  const dec = (Date.parse('1796-12-05') - today) / DAY_MS / YEAR
  expect(nearest(entries.filter(e => e.topic === 'glaciers'), dec).item.id).toBe('little-ice')
  const closest = nearest(entries.filter(e => !e.action && e.category === 'human'), dec)
  expect(closest.item.id).toBe('catherine')
  expect(closest.at).toBe(-closest.item.endAge!)
  expect(nearest([closest.item], -400).at).toBe(-closest.item.age)
})

it('matches short names, ages, epochs and both JPL spellings in both languages', () => {
  for (const lang of ['ru', 'en'] as const) {
    const items = [...catalogs[lang].chronology(today), ...catalogs[lang].bodies]
    for (const q of ['Архей','Мезоархей','Proterozoic','Неопротерозой','Cryogenian','Триас','Юра','Пермь','Карбон','Кембрий','Байосский','Jurassic','Holocene']) {
      const row = search(items, q, lang, true)[0]!
      expect(row.band, q).toBeDefined()
      expect(row.rank).toBe(0)
    }
    const a = search(items, 'S/2023 S61', lang)[0]!
    expect(a.item?.title).toBe('S/2023 S 61')
    expect(a).toEqual(search(items, 'S/2023 S 61', lang)[0])
  }
})

it('limits orbit ranges to modeled orbits and distinguishes reference points', () => {
  const body = (id: string) => catalogs.en.byId.get(id)!
  expect(measure(body('styx'))).toBe('barycenter')
  expect(measure(body('charon'))).toBe('relative')
  for (const id of ['s-2009-s1', 'mk2', 'voyager-1', 'oort-cloud']) expect(orbitRange(body(id))).toBeUndefined()
  const io = body('io')
  expect(orbitRange(io)).toEqual([io.au * (1 - io.eccentricity!), io.au * (1 + io.eccentricity!)])
})

it('merges bookmark keys only after validation, including legacy arrays', () => {
  const keys = ['history/galileo', 'solar/ganymede', 'solar/ganymede', 'unknown']
  const result = previewImport(JSON.stringify({version: 1, bookmarks: keys}), [keys[0]!])
  expect(result).toEqual({ additions: [keys[1]], duplicates: 2, unknown: 1 })
  expect(previewImport(JSON.stringify(keys), keys).additions).toEqual([])
  for (const data of ['[1]', '{}', '!', '{"version":2,"bookmarks":[]}']) expect(() => previewImport(data, keys)).toThrow()
  const view = { section: 'distances' as const, filters: ['moon'], focus: 0, span: 1, km: true, parent: 'jupiter' }
  expect(validView(view)).toBe(true)
  expect(validView({...view, parent: '__proto__'})).toBe(false)
  expect(validView({...view, target:'solar/unknown'})).toBe(false)
})

describe('release documentation', () => {
  it('derives published totals, system counts and image credits from local records', () => {
    const en = read('README.md'), ru = read('README.ru.md'), solar = read('docs/solar.md')
    const summary = [entries.length, entries.filter(e => e.lat != null).length, entries.filter(e => e.date).length,
      bodies.length, Object.keys(photos).length, readdirSync('public/scenes').length, readdirSync('public/events').length]
    expect(new Set([...entries, ...bodies].map(keyFor)).size).toBe(entries.length + bodies.length)
    for (const doc of [en, ru]) for (const n of summary) expect(doc).toMatch(new RegExp('\\b' + n + '\\b'))
    const years = entries.filter(e => e.year && !e.endYear && !e.month && !e.approximate).length
    expect(en).toContain(years + ' specify a year')
    expect(ru).toContain(years + ' известен')
    const approximate = entries.filter(e => e.approximate).length
    const months = entries.filter(e => e.month).length
    expect(en).toContain(months + ' specify a month')
    expect(ru).toContain(months + ' известен месяц')
    expect(en).toContain(approximate + ' have approximate calendar dates')
    expect(ru).toContain(approximate + ' указана приблизительная')
    expect(solar).toContain('В каталоге ' + bodies.length)
    const kinds = ['star','planet','dwarf','asteroid','comet','moon','region','probe','galaxy','nebula','starCluster',
      'group','cluster','filament','void','cosmos','quasar','blackHole','exoplanet']
    expect(new Set(kinds)).toEqual(new Set(Object.keys(catalogs.en.kinds)))
    const counts = kinds.map(k => bodies.filter(b => b.kind === k).length)
    expect([...solar.matchAll(/^\| [^|]+ \| (\d+) \|/gm)].map(m => Number(m[1]))).toEqual(counts)
    const labels = ['planets', 'dwarf planets', 'other minor planets', 'comets', 'moons', 'regions', 'spacecraft']
    const translated = ['планет', 'карликовых планет', 'других малых планет', 'комет', 'спутников', 'областей', 'аппаратов']
    labels.forEach((phrase, i) => {
      expect(en).toContain(counts[i + 1] + ' ' + phrase)
      expect(ru).toContain(counts[i + 1] + ' ' + translated[i])
    })
    for (const parent of ['jupiter','saturn','uranus','neptune']) {
      const n = catalogs.ru.satellites(parent).filter(b => b.kind === 'moon').length
      expect(solar).toContain(' ' + n + (parent === 'neptune' ? '.' : ','))
    }
    const images = read('docs/photos.md')
    expect(readdirSync('public/photos').sort()).toEqual(Object.keys(photos).map(id => id + '.webp').sort())
    for (const [id, [code, author]] of Object.entries(photos)) {
      expect(catalogs.en.byId.has(id)).toBe(true)
      const row = images.split('\n').find(l => l.startsWith('| ' + id + ' |'))
      expect(row).toContain('[' + code + ' · ')
      expect(row).toContain('https://images.nasa.gov/details/' + code + ') | ' + author + ' |')
    }
  })
  it('resolves internal markdown paths and heading anchors', () => {
    const markdown = [...readdirSync('.').filter(f=>/^(README.*|AGENTS|CLAUDE)\.md$/.test(f)),
      ...readdirSync('docs',{recursive:true,encoding:'utf8'}).filter(f=>f.endsWith('.md')).map(f=>join('docs',f))]
    for (const file of markdown) {
      for (const [, url] of read(file).matchAll(/(?:\]\(|(?:href|src)=")([^)"\s]+)/g)) {
        if (!url || url.startsWith('https://') || url.startsWith('http://')) continue
        const [ref, anchor] = url.split('#')
        const target = ref ? join(dirname(file), ref) : file
        expect(existsSync(target), url).toBe(true)
        if (anchor) {
          const ids = [...read(target).matchAll(/^#+ (.*)$/gm)].map(m => m[1]!.toLowerCase().replace(/[^\p{L}\p{N} -]/gu,'').replaceAll(' ','-'))
          expect(ids, file + ' → ' + url).toContain(anchor)
        }
      }
    }
  })
})

it('documents each worker content type in both hosting checklists',()=>{
  const mime=read('scripts/worker.js').split('const types = {')[1]!.split('}')[0]!
  const languages=read('docs/hosting.md').split(/^## /m).slice(1,3)
  expect(languages).toHaveLength(2)
  for(const [,ext,types] of mime.matchAll(/(\w+): \[([^\]]+)\]/g)) {
    for(const text of languages) {
      expect(text).toContain('.'+ext)
      for(const type of types!.matchAll(/'([^']+)'/g)) expect(text).toContain(type[1])
    }
  }
})
