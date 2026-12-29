import { useMemo, useState } from 'react'
import { catalogs, measure, orbit } from './catalog'
import { lengths } from './data/micro'
import { AU_KM, LY, eventTime, unitName } from './scale'
import { useLocale } from './locale'
import type { Language } from './language'
import type { Library } from './library'
import type { Hit } from './search'

type Context = {parent?:string; km:boolean}

// Keep calendar values at the precision given by the source, including BCE and month-only dates.
export function catalogueCsv(rows: Hit[], lang: Language, today: number, context?: Context) {
  const { t, byId } = catalogs[lang]
  const cell = (value: string | number = '') => {
    const text = typeof value === 'string' && /^\s*[=+@-]/.test(value) ? "'" + value : String(value)
    return '"' + text.replaceAll('"','""') + '"'
  }
  const lines = [[t.csvTitle,t.csvLabel,t.csvStart,t.csvEnd,t.csvUnit,t.csvPrecision,t.center,t.source].map(cell).join(',')]
  for (const {item} of rows) {
    if (!item) continue
    const values: (number|string|undefined)[] = [item.title]
    if ('age' in item) {
      const current = item.id === 'today'
      const start = current ? new Date(today).toISOString().slice(0,10) : item.date ??
        (item.month ? item.year + '-' + String(item.month).padStart(2,'0') : item.year ?? item.age)
      const precision = item.uncertain ? item.endAge == null ? t.disputedDate : t.uncertainRange : item.approximate ? t.approxYear :
        item.month ? t.uncertainMonth : item.year ? t.uncertainYear : item.date || current ? t.exactDate : t.estimate
      values.push(eventTime(item,lang),start,item.endDate ?? item.endYear ?? (item.year ? undefined : item.endAge),
        item.era ? t.beforeEra : item.year || item.date || current ? t.commonEra : t.yearsAgo,precision,'')
    } else if ('kind' in item) {
      const origin = context?.parent === item.id
      const km = context?.km ?? !!item.parent
      const base = km ? 1/AU_KM : item.au < 4*LY ? 1 : item.au >= 1e9*LY ? 1e9*LY : item.au >= 1e6*LY ? 1e6*LY : LY
      const value = (au:number) => Number((au/base).toPrecision(14))
      values.push(orbit(item,lang,km),value(item.au),item.toAu == null ? '' : value(item.toAu),unitName(base,lang),
        origin ? t.reference : t[measure(item)],origin ? item.title : byId.get(item.parent ?? 'sun')?.title)
    } else {
      const length = lengths[item.id]
      values.push(item.fact,length?.[1],length?.[2],length ? t.nanometre : '',length ? t[length[0]] : t[item.chapter],'')
    }
    values.push('age' in item ? item.datingSource ?? item.source : item.source)
    lines.push(values.map(cell).join(','))
  }
  return '\ufeff'+lines.join('\r\n')
}

export function ResultTools({ hits, context, library, checked, toggle, today }: {
  hits: Hit[]; context?: Context; library: Library; checked: string[]; toggle: (open:boolean) => void; today: number
}) {
  const { t, lang } = useLocale()
  const [dest, setDest] = useState(library.name)
  const [saved, confirm] = useState(false)
  const present = new Set(library.collections.get(dest))
  const duplicates = checked.filter(k => present.has(k)).length
  const count = useMemo(() => hits.reduce((n,h) => n + Number(!!h.item),0),[hits])
  function download() {
    const link = document.createElement('a')
    const csv = catalogueCsv(hits,lang,today,context)
    link.href = URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
    link.download = 'world-scale-' + lang + '.csv'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href),1000)
  }
  return <details className="result-tools" onToggle={e => toggle(e.currentTarget.open)}>
    <summary>{t.multiTools}</summary>
    <div className="quick">
      <button disabled={!count} onClick={download}>CSV · {t.allRows} · {count}</button>
      <select aria-label={t.destination} value={dest} onChange={e => { setDest(e.target.value); confirm(false) }}>
        {[...library.collections].map(([key,ids]) => <option key={key} value={key} disabled={!ids}>{key || t.defaultCollection}</option>)}
      </select>
      <button disabled={!library.collections.get(dest) || checked.length === duplicates} onClick={async () => {
        confirm(await library.merge(checked,false,true,dest))
      }}>{t.saveSelected} · {checked.length}</button>
    </div>
    <small role="status">{t.checkedOnly} · {checked.length} · {t.newCount} {checked.length-duplicates} · {t.duplicates} {duplicates}
      {saved && checked.length > 0 && duplicates === checked.length && ' · '+t.localSaved}</small>
  </details>
}
