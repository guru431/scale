import { catalogs, keyFor, type Item } from './catalog'
import { namedBands } from './bands'
import type { Language } from './language'
import { periodDates } from './scale'

export type Band = { title: string; short: string; start: number; end: number }
export type Hit = { item?: Item; band?: Band; rank: number; extra?: string; title: string; key: string }

export const simplify = (s: string) => s.toLowerCase().replaceAll('ё', 'е')
  .normalize('NFD').replace(/([a-z])\p{M}+/gu, '$1').normalize('NFC').replace(/[ʻ‘’']/g, '').trim()
  .replace(/s\s*\/\s*(\d{4})\s*([a-z])\s*(\d+)/g, 's/$1 $2 $3')

function rank(name: string, query: string) {
  const text = simplify(name)
  return text === query ? 0 : text.startsWith(query) ? 1 : text.includes(query) ? 2 : 5
}

export function search(items: Item[], value: string, lang: Language, includeBands = false) {
  const query = simplify(value).replace(/^пангея$/, 'панге')
  const { t, categories, kinds, periods } = catalogs[lang]
  const other = catalogs[lang === 'ru' ? 'en' : 'ru']
  const rows: Hit[] = []
  if (includeBands && query) {
    const alternate = [...other.periods, ...namedBands(other.lang)]
    ;[...periods, ...namedBands(lang)].forEach((band, i) => {
      const match = (b: Band) => Math.min(rank(b.title, query), rank(b.short, query),
        'era' in b ? rank(String(b.era), query) : 5)
      const local = match(band), foreign = match(alternate[i])
      const n = Math.min(local, foreign)
      if (n < 5) rows.push({ band, rank: n, title: band.title, key: 'band/' + i,
        extra: (foreign < local ? alternate[i].title + ' · ' : '') + periodDates(band, lang) })
    })
  }
  for (const item of items) {
    const row: Hit = { title: item.title, key: keyFor(item), item, rank: 1 }
    if (!query) { rows.push(row); continue }
    const e = 'age' in item
    const alias = (e ? other.eventById : other.byId).get(item.id)!.title
    const local = rank(item.title, query), foreign = rank(alias, query)
    row.rank = Math.min(local, foreign)
    if (foreign < local) row.extra = alias
    if (row.rank === 5) {
      const fields = e ? [item.location, item.date, item.endDate, item.year, item.endYear,
        item.month && item.year + '-' + String(item.month).padStart(2, '0'), categories[item.category].title] : [kinds[item.kind].title]
      const field = [...fields, item.id].find(s => s && simplify(String(s)).includes(query))
      const pos = simplify(item.description).indexOf(query)
      if (!field && pos < 0) continue
      row.rank = field ? 3 : 4
      row.extra = t.mention + ' · ' + (field || ((pos > 32 ? '…' : '') + item.description.slice(Math.max(0, pos - 32), pos + query.length + 36) + '…'))
    } else if (row.rank === 0) row.extra = [t.match, row.extra].filter(Boolean).join(' · ')
    rows.push(row)
  }
  return rows.sort((a, b) => a.rank - b.rank)
}
