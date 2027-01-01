import { catalogs, measure, orbit } from './catalog'
import { lengths } from './data/micro'
import { elevation } from './data/depth'
import { datePrecision, isPresent, AU_KM, LY, eventTime, unitName } from './scale'
import type { Language } from './language'
import type { Hit } from './search'

export type Context = {parent?:string; km:boolean}

export function cell(value:string|number='') {
  const text=typeof value==='string' && /^\s*[=+@-]/.test(value) ? "'" + value : String(value)
  return '"' + text.replaceAll('"','""') + '"'
}

// Keep calendar values at the precision given by the source, including BCE and month-only dates.
export function catalogueCsv(rows: Hit[], lang: Language, today: number, context?: Context, notes?:Record<string,string>) {
  const { t, byId } = catalogs[lang]
  const lines = [[t.csvTitle,t.csvLabel,t.csvStart,t.csvEnd,t.csvUnit,t.csvPrecision,t.center,t.source,...(notes?[t.noteLabel]:[])].map(cell).join(',')]
  for (const {item,key} of rows) {
    if (!item) continue
    const values: (number|string|undefined)[] = [item.title]
    if ('age' in item) {
      const current = isPresent(item)
      const start = current ? new Date(today).toISOString().slice(0,10) : item.date ??
        (item.month ? item.year + '-' + String(item.month).padStart(2,'0') : item.year ?? item.age)
      const precision = datePrecision(item,t)
      values.push(eventTime(item,lang),start,item.endDate ?? item.endYear ?? (item.year ? undefined : item.endAge),
        item.era ? t.beforeEra : item.year || item.date || current ? t.commonEra : t.yearsAgo,precision,'')
    } else if ('kind' in item) {
      const origin = context?.parent === item.id
      const km = context?.km ?? !!item.parent
      const base = km ? 1/AU_KM : item.au < 4*LY ? 1 : item.au >= 1e9*LY ? 1e9*LY : item.au >= 1e6*LY ? 1e6*LY : LY
      const value = (au:number) => Number((au/base).toPrecision(14))
      values.push(orbit(item,lang,km),value(item.au),item.toAu == null ? '' : value(item.toAu),unitName(base,lang),
        origin ? t.reference : t[measure(item)],origin ? item.title : byId.get(item.parent ?? 'sun')?.title)
    } else if ('height' in item) {
      values.push(elevation(item.height,lang),item.height,'',lang==='ru'?'м':'m',t[item.realm],
        item.realm==='aboveGround' && item.id==='burj' || item.realm==='belowGround' ? t.depthReference : t.seaLevel)
    } else {
      const length = lengths[item.id]
      values.push(item.fact,length?.[1],length?.[2],length ? t.nanometre : '',length ? t[length[0]] : t[item.chapter],'')
    }
    values.push('age' in item ? item.datingSource ?? item.source : item.source)
    if(notes) values.push(notes[key])
    lines.push(values.map(cell).join(','))
  }
  return '\ufeff'+lines.join('\r\n')
}
