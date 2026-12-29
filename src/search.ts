import { catalogs, keyFor, type Item } from './catalog'
import { namedBands } from './bands'
import { humanPeriods } from './data/humanity'
import type { Language } from './language'
import { periodDates } from './scale'
import { skyNames, wikiTitles } from './data/spaceWiki'

export type Band = { title: string; short: string; start: number; end: number; humanity?: boolean; image?: string; dates?: string }
export type Hit = { item?: Item; band?: Band; rank: number; extra?: string; title: string; key: string }

export const simplify = (s: string) => s.toLowerCase().replaceAll('ё', 'е')
  .normalize('NFD').replace(/([a-z])\p{M}+/gu, '$1').normalize('NFC').replace(/[ʻ‘’']/g, '').trim()
  .replace(/s\s*\/\s*(\d{4})\s*([a-z])\s*(\d+)/g, 's/$1 $2 $3')

function rank(name: string, query: string) {
  return score(simplify(name), query)
}

function score(text: string, query: string) {
  return text === query ? 0 : text.startsWith(query) ? 1 : text.includes(query) ? 2 : 5
}

type SearchEntry = { local: string; foreign: string; alias: string; fields: string; terms: string; description: string }
const cache = { ru: new WeakMap<Item, SearchEntry>(), en: new WeakMap<Item, SearchEntry>() }

function index(item: Item, lang: Language) {
  const cached = cache[lang].get(item)
  if (cached) return cached
  const { t, categories, kinds } = catalogs[lang]
  const other = catalogs[lang === 'ru' ? 'en' : 'ru']
  const e = 'age' in item
  const micro = 'chapter' in item
  const alias = (micro ? other.microById : e ? other.eventById : other.byId).get(item.id)!.title
  const values = micro ? [t[item.chapter], item.fact, ...item.wiki] :
    e ? [item.location !== item.title && item.location, item.date, item.endDate, item.year, item.endYear,
    item.month && item.year + '-' + String(item.month).padStart(2, '0'), categories[item.category].title,
    item.action === 'birth' && item.wiki[0].split(', ').reverse().join(' '),
    t[item.topic], item.action && t[item.action], ...(!item.action ? item.wiki : [])] : [kinds[item.kind].title]
  if ('kind' in item) {
    const { star, deep, minor } = item
    const con = star?.[2] ?? deep?.[4]
    if (con) values.push(...skyNames[con])
    if (star) values.push(star[0] > 0 && 'HIP ' + star[0], star[12] && 'HD ' + star[12], star[13] && 'HR ' + star[13], star[8], star[14])
    if (deep) values.push(deep[0], deep[0].replace(' ', ''), deep[1] && 'M' + deep[1], deep[1] && 'M ' + deep[1])
    if (minor) values.push(minor[1], minor[2])
    if (wikiTitles[item.id]) values.push(...wikiTitles[item.id])
  }
  const fields = [...values, item.id].filter(Boolean).join('\n')
  const entry = { local: simplify(item.title), foreign: simplify(alias), alias, fields,
    terms: simplify(fields), description: 'kind' in item && (item.star || item.minor) ? '' : simplify(item.description ?? '') }
  cache[lang].set(item, entry)
  return entry
}

// Queries can use the partially prepared cache. Yield between slices for gestures and rendering.
export function warmSearch(items: Item[], lang: Language) {
  let position = 0
  let cancel: () => void
  function run() {
    const start = performance.now()
    while (position < items.length) {
      index(items[position++], lang)
      if (position % 64 === 0 && performance.now() - start >= 4) break
    }
    if (position < items.length) schedule()
  }
  function schedule() {
    if (window.requestIdleCallback) {
      const id = window.requestIdleCallback(run)
      cancel = () => window.cancelIdleCallback(id)
    } else {
      const id = window.setTimeout(run, 32)
      cancel = () => window.clearTimeout(id)
    }
  }
  schedule()
  return () => cancel()
}

export function search(items: Item[], value: string, lang: Language, includeBands = false, humanToday?: number) {
  const query = simplify(value).replace(/^пангея$/, 'панге')
  const { t } = catalogs[lang]
  const other = catalogs[lang === 'ru' ? 'en' : 'ru']
  const rows: Hit[] = []
  if ((includeBands || humanToday !== undefined) && query) {
    const bands = (code: Language) => [
      ...(includeBands ? [...catalogs[code].periods, ...namedBands(code)] : []),
      ...(humanToday === undefined ? [] : humanPeriods(humanToday, code)),
    ]
    const alternate = bands(other.lang)
    bands(lang).forEach((band, i) => {
      const match = (b: Band) => Math.min(rank(b.title, query), rank(b.short, query),
        'era' in b ? rank(String(b.era), query) : 5)
      const local = match(band), foreign = match(alternate[i])
      const n = Math.min(local, foreign)
      if (n < 5) rows.push({ band, rank: n, title: band.title, key: 'band/' + i,
        extra: (foreign < local ? alternate[i].title + ' · ' : '') + periodDates(band, lang) })
    })
  }
  for (const item of items) {
    if (!query) { rows.push({ title: item.title, key: keyFor(item), item, rank: 1 }); continue }
    const entry = index(item, lang)
    const local = score(entry.local, query), foreign = score(entry.foreign, query)
    let order = Math.min(local, foreign)
    let extra = foreign < local ? entry.alias : undefined
    if (order === 5) {
      const field = entry.terms.includes(query) && entry.fields.split('\n').find(s => simplify(s).includes(query))
      const pos = entry.description.indexOf(query)
      if (!field && pos < 0) continue
      order = field ? 3 : 4
      extra = t.mention + ' · ' + (field || ((pos > 32 ? '…' : '') + item.description!.slice(Math.max(0, pos - 32), pos + query.length + 36) + '…'))
    } else if (order === 0) extra = [t.match, extra].filter(Boolean).join(' · ')
    rows.push({ title: item.title, key: keyFor(item), item, rank: order, extra })
  }
  return query ? rows.sort((a, b) => a.rank - b.rank) : rows
}
