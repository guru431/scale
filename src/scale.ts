import type { HistoryEvent } from './data/history'
import { words, type Language } from './language'
import { MA, ORIGIN, type Period } from './data/periods'

// One linear axis for both views. The present is coordinate 0 and the past is negative.
export type View = { focus: number; span: number }
export type Domain = { min: number; max: number; minSpan: number }
export type Frame = View & { start: number; end: number }
export const YEAR = 365.2425
export const DAY_MS = 86_400_000
export const historyDomain: Domain = { min: -ORIGIN, max: 0, minSpan: 7 / YEAR }
export const startHistory: View = { focus: -170 * MA, span: 144 * MA }
export const AU_KM = 149_597_870.7
export const LY = 299792.458 * 86400 * 365.25 / AU_KM
export const PC = 648000 / Math.PI
export const horizon = 46.5e9 * LY

export function stellar(f: View) {
  return f.focus >= 4 * LY || f.focus + f.span / 2 > 300_000 || f.span > 300_000
}

export function distanceUnit(f: View, km: boolean) {
  if (km) return 1 / AU_KM
  const edge = Math.max(f.focus + f.span / 2, f.span)
  return stellar(f) ? LY * (edge >= LY * 1e9 ? 1e9 : edge >= LY * 1e6 ? 1e6 : 1) : 1
}

export function unitName(base: number, lang: Language) {
  const t = words[lang]
  return base === 1 ? t.au : base === LY ? t.ly : base === LY * 1e6 ? t.mly : base === LY * 1e9 ? t.gly : t.km
}
export const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))

function minSpanFor(focus:number, bounds:Domain) {
  return focus > 300_000 ? Math.max(bounds.minSpan, focus * 1e-10) : bounds.minSpan
}

export function limit(view: View, bounds: Domain): View {
  const focus = clamp(view.focus, bounds.min, bounds.max)
  // Keep the ruler resolvable at cosmological distances, even on a very wide screen.
  const smallest = minSpanFor(focus,bounds)
  return { focus, span: clamp(view.span, smallest, bounds.max - bounds.min) }
}

export function wholeSystem(domain: Domain) {
  return { focus: domain.max / 2, span: domain.max }
}

export function frame(view: View, domain: Domain): Frame {
  const { focus, span } = limit(view, domain)
  const start = clamp(focus - span / 2, domain.min, domain.max - span)
  return { focus, span, start, end: start + span }
}

export function position(value: number, view: Frame) {
  return (value - view.start) / view.span
}

export function zoom(view: View, domain: Domain, factor: number, anchor?: number): View {
  const { focus, span, start } = frame(view, domain)
  const size = clamp(span * factor, minSpanFor(focus,domain), domain.max - domain.min)
  if (anchor === undefined || size === span) return limit({ focus, span: size }, domain)
  const left = start + anchor * (span - size)
  return limit({ focus: left + size / 2, span: size }, domain)
}

export function number(n: number, digits = 3, lang: Language = 'ru') {
  return n.toLocaleString(lang, { maximumFractionDigits: digits })
}

function ageUnit(n: number, lang: Language): [number, string] {
  if (lang === 'en') return n >= 1e9 ? [1e9, 'billion'] : n >= MA ? [MA, 'million'] : [1, '']
  return n >= 1e9 ? [1e9, 'млрд'] : n >= MA ? [MA, 'млн'] : n >= 1e3 ? [1e3, 'тыс.'] : [1, '']
}

export function years(age: number, lang: Language = 'ru') {
  age = Math.round(age*1000)/1000
  const [basis, unit] = ageUnit(age, lang)
  const value = number(age / basis, 3, lang)
  if (lang === 'en') return value + (unit ? ' ' + unit : '') + (age === 1 ? ' year' : ' years')
  const suffix = !Number.isInteger(age) ? 'года' : age % 10 === 1 && age % 100 !== 11 ? 'год' : age % 10 >= 2 && age % 10 <= 4 && !(age % 100 >= 12 && age % 100 <= 14) ? 'года' : 'лет'
  return value + (unit ? ' ' + unit + ' лет' : ' ' + suffix)
}

export function periodDates({ start, end, dates }: Pick<Period, 'start' | 'end' | 'dates'>, lang: Language = 'ru') {
  if (dates) return dates
  const [basis, unit] = ageUnit(start, lang)
  if (end === 0) return years(start, lang) + (lang === 'en' ? ' ago – present' : ' назад — сегодня')
  const range = number(start / basis, 4, lang) + (lang === 'en' ? '–' : ' — ') + number(end / basis, 4, lang)
  return range + ' ' + unit + (lang === 'en' ? ' years ago' : ' лет назад')
}

export const firstCalendar = { history: Date.parse('-001999-01-01'), humanity: Date.parse('-003999-01-01') }
export function calendarMode(view: View, today: number, humanity = false) {
  const first = humanity ? firstCalendar.humanity : firstCalendar.history
  return view.span <= (humanity ? 5000 : 1800) && -view.focus <= (today - first) / DAY_MS / YEAR
}

export function intersects(e: HistoryEvent, start: number, end: number, period = false) {
  return -(e.endAge ?? e.age) >= start && (period && end !== 0 ? -e.age < end : -e.age <= end)
}

export function nearest(items: HistoryEvent[], focus: number) {
  let best
  for (const item of items) {
    const at = clamp(focus, -item.age, -(item.endAge ?? item.age))
    if (!best || Math.abs(at - focus) < Math.abs(best.at - focus)) best = { item, at }
    if (at === focus) break
  }
  return best!
}

const calendarFormats = new Map<string, Intl.DateTimeFormat>()
function calendarDate(ms: number, lang: Language) {
  const date = new Date(ms)
  const bce = date.getUTCFullYear() < 1
  const key = lang + bce
  if (!calendarFormats.has(key)) calendarFormats.set(key, new Intl.DateTimeFormat(lang, {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC', era: bce ? 'short' : undefined,
  }))
  return calendarFormats.get(key)!.format(date).replace(/ BC$/, ' BCE').replace(/ г\.$/, '')
}

export function absoluteTime(age: number, today: number) {
  return today - Math.round(age * YEAR) * DAY_MS
}

export function timeWindow(view: Frame, today: number, lang: Language, human: boolean) {
  if (calendarMode(view, today, human)) {
    // The filter includes event days whose centres fall inside the window.
    const first = today + Math.ceil(view.start * YEAR - 1e-6) * DAY_MS
    const last = today + Math.floor(view.end * YEAR + 1e-6) * DAY_MS
    return calendarDate(first, lang) + ' – ' + calendarDate(last, lang)
  }
  return focusDate(-view.start, view.span, today, lang, human, false) + ' – ' +
    focusDate(-view.end, view.span, today, lang, human, false)
}

export function yearView(year: number, bce: boolean, today: number) {
  const y = bce ? 1 - year : year
  const d = new Date(0)
  const start = d.setUTCFullYear(y, 0, 1)
  const end = Math.min(d.setUTCFullYear(y, 11, 31), today)
  // A leap year is centred halfway between two dates. Keep both outer half-days.
  const day = (start + end) / 2
  return { day, focus: (day - today) / DAY_MS / YEAR, span: ((end - start) / DAY_MS + 1) / YEAR }
}

export function focusDate(age: number, span: number, today: number, lang: Language = 'ru', humanity = false, calendar = calendarMode({focus:-age,span},today,humanity)) {
  if (age < 0.5 / YEAR) return words[lang].today
  if (calendar) {
    const time = absoluteTime(age, today)
    if (humanity && span >= 100) {
      const year = new Date(time).getUTCFullYear()
      return year > 0 ? year + (lang === 'ru' ? ' г.' : ' CE') : (1 - year) + (lang === 'ru' ? ' г. до н. э.' : ' BCE')
    }
    return calendarDate(time, lang)
  }
  if (span < 1 && age >= MA && age !== Math.round(age)) {
    const base = Math.round(age)
    const days = (base - age) * YEAR
    return number(base,0,lang) + (lang==='en'?' years':' лет') + (lang === 'en' ? ' ago ' : ' назад ') +
      (days > 0 ? '+' : '−') + number(Math.abs(days), 2, lang) + ' ' + words[lang].days
  }
  const [unit, suffix] = ageUnit(age, lang)
  const precision = clamp(Math.ceil(Math.log10(unit / span)) + 2, 0, 11)
  const n = Math.round(age / unit * 10 ** precision) / 10 ** precision
  const label = suffix ? number(n, precision, lang) + ' ' + suffix + (lang === 'en' ? ' years' : ' лет') : years(n, lang)
  return label + (lang === 'en' ? ' ago' : ' назад')
}

export function normalizeDates(e: HistoryEvent, today: number): HistoryEvent {
  const since = (date: string) => (today - Date.parse(date)) / DAY_MS / YEAR
  const edge = (year: number, last = false) => {
    const date = new Date(0)
    date.setUTCFullYear(e.era === 'BCE' ? 1 - year : year, last ? e.month ?? 12 : (e.month ?? 1) - 1, last ? 0 : 1)
    return (today - (last ? Math.min(today,date.getTime()) : date.getTime())) / DAY_MS / YEAR
  }
  return {
    ...e, age: e.date ? since(e.date) : e.year ? edge(e.year) : e.age,
    endAge: e.endDate ? since(e.endDate) : e.year ? edge(e.endYear ?? e.year, true) : e.endAge,
  }
}

export function eventTime(e: HistoryEvent, lang: Language = 'ru') {
  if (e.date) return calendarDate(Date.parse(e.date), lang) + (e.endDate ? ' – ' + calendarDate(Date.parse(e.endDate), lang) : '')
  if (e.year && e.month) {
    const date = new Date(0)
    date.setUTCFullYear(e.era==='BCE'?1-e.year:e.year,e.month-1,1)
    const month=date.toLocaleDateString(lang,{month:'long',timeZone:'UTC'})
    return month.charAt(0).toUpperCase()+month.slice(1)+' '+e.year+(e.era==='BCE'?(lang==='ru'?' до н. э.':' BCE'):'')
  }
  const yearSuffix = e.endYear ? ' гг.' : ' г.'
  if (e.year) return (e.approximate ? (lang === 'en' ? 'c. ' : 'около ') : '') + e.year + (e.endYear ? '–' + e.endYear : '') + (e.era === 'BCE' ? (lang === 'en' ? ' BCE' : yearSuffix+' до н. э.') : lang === 'en' ? ' CE' : yearSuffix)
  if (e.age === 0) return words[lang].today
  if (lang === 'en' && e.endAge !== undefined) {
    const [base] = ageUnit(e.age, lang)
    const start = base === ageUnit(e.endAge, lang)[0] ? number(e.age / base, 3, lang) : years(e.age, lang)
    return start + '–' + years(e.endAge, lang) + ' ago'
  }
  return (e.endAge === undefined ? years(e.age, lang) : years(e.age, lang) + ' – ' + years(e.endAge, lang)) + (lang === 'en' ? ' ago' : ' назад')
}

export function stepFor(n: number) {
  const power = 10 ** Math.floor(Math.log10(n))
  return ([1, 2, 5, 10].find(x => x * power >= n * (1 - 1e-14)) ?? 10) * power
}

export type Tick = { at: number; label?: string; middle?: boolean }
export type Ticks = { ticks: Tick[]; step: number; unit: string; edges: string[] }

export function ruler(f: Frame, width: number, today: number, distanceUnit?: number, lang: Language = 'ru', humanity = false): Ticks {
  const t = words[lang]
  const time = distanceUnit === undefined
  const calendar = time && calendarMode(f, today, humanity)
  const ratio = Math.max(Math.abs(f.start), Math.abs(f.end)) / f.span
  const pixelStep = ratio > 1e5 ? 165 : ratio > 1e3 ? 125 :
    !time && (distanceUnit !== 1 || f.span < .001) ? 148 : calendar && f.span <= 3 ? 81 : 80
  const count = Math.max(2, Math.floor(width / pixelStep))
  const ticks: Tick[] = []
  if (calendar && f.span > 3) {
    const year = new Date(absoluteTime(-f.start, today)).getUTCFullYear()
    const step = Math.max(1, stepFor(f.span / count))
    const minor = Math.max(1, step >= 10 ? step / 10 : 1)
    for (let y = year; y <= year + f.span + 1; y++) {
      const n = y < 1 ? 1 - y : y
      if (n % minor) continue
      const date = new Date(0)
      date.setUTCFullYear(y, 0, 1)
      const at = (date.getTime() - today) / DAY_MS / YEAR
      const label = String(n) + (y < 1 ? lang === 'en' ? ' BCE' : ' до н. э.' : '')
      if (at >= f.start && at <= f.end) ticks.push({ at, label: n % step === 0 ? label : undefined })
    }
    const edges = [f.start,f.end].map(at => {
      const y = new Date(absoluteTime(-at, today)).getUTCFullYear()
      return y < 1 ? (1-y) + (lang === 'en' ? ' BCE' : ' до н. э.') : String(y)
    })
    return { ticks, step, unit: lang === 'en' ? 'year' : 'год', edges }
  }
  const [base, unit] = calendar ? [1 / YEAR, t.days] : time ? ageUnit(f.span, lang) :
    [distanceUnit, unitName(distanceUnit, lang)]
  // Keep the minor grid above the floating-point spacing even at the far end of the axis.
  const extent = Math.max(Math.abs(f.start), Math.abs(f.end))
  const target = Math.max(f.span / count, 20 * Number.EPSILON * extent) / base
  let step = Math.max(calendar ? 1 : 0, stepFor(target)) * base
  if (step > f.span && !calendar) step = stepFor(target / 2) * base
  const minor = step / 10
  const precision = clamp(Math.ceil(-Math.log10(step / base)), 0, 15)
  const first = Math.ceil(f.start / minor)
  const origin = first * minor
  for (let offset = 0; offset <= Math.ceil(f.span / minor); offset++) {
    const at = origin + offset * minor
    if (at > f.end || (ticks.length && at <= ticks[ticks.length - 1]!.at)) continue
    const i = first + offset
    let label
    if (i % 10 === 0) {
      if (calendar) {
        const date = new Date(absoluteTime(-at, today))
        label = date.toLocaleDateString(lang, {
          day: 'numeric', month: 'short', timeZone: 'UTC',
          ...(date.getUTCFullYear() < 1 ? { year: 'numeric', era: 'short' } : {}),
        }).replace(/ BC$/, ' BCE')
      } else {
        const value = Math.abs(at) / base
        label = !time && value > 0 && value < 1e-5
          ? value.toLocaleString(lang, { notation: 'scientific', maximumSignificantDigits: clamp(precision + Math.floor(Math.log10(value)) + 1, 1, 15) })
          : number(value, precision, lang)
      }
    }
    ticks.push({ at, label, middle: i % 5 === 0 })
  }
  const yearLabel = (unit ? unit + ' ' : '') + (lang === 'en' ? 'years' : 'лет')
  const edges = [f.start,f.end].map(at => {
    if (calendar) return calendarDate(absoluteTime(-at,today),lang)
    const value = Math.abs(at)/base
    const label = number(value, Math.min(15,precision+1), lang)
    if (time || label.length * 22 + 20 <= width) return label
    return value.toLocaleString(lang, { notation:'scientific', maximumSignificantDigits:clamp(Math.ceil(Math.log10(ratio))+3,5,13) })
  })
  return { ticks, step, unit: time && !calendar ? yearLabel : unit, edges }
}

export const isPresent = (e:HistoryEvent) => !e.date && !e.year && e.age===0
export function datePrecision(e:HistoryEvent, t:typeof words.ru) {
  return e.action === 'firstRecord' ? t.fossilSpan : e.uncertain ? e.endAge == null ? t.disputedDate : t.uncertainRange :
    e.approximate ? t.approxYear : e.month ? t.uncertainMonth : e.year && !e.endYear ? t.uncertainYear :
    e.endAge !== undefined ? t.duration : e.date || isPresent(e) ? t.exactDate : t.estimate
}

export function lowerBound(count:number, before:(i:number)=>boolean) {
  let lo=0
  while (lo<count) {
    const mid=(lo+count)>>>1
    if (before(mid)) lo=mid+1
    else count=mid
  }
  return lo
}

// A prefix maximum preserves intervals starting before the left edge.
export function intervalIndex<T>(items:T[], start:(i:T)=>number, end:(i:T)=>number) {
  const starts=Float64Array.from(items,start), ends=Float64Array.from(items,end)
  const max=new Float64Array(items.length)
  for(let i=0;i<items.length;i++) max[i]=Math.max(i ? max[i-1]! : -Infinity,ends[i]!)
  return (f:Frame) => {
    const first=lowerBound(items.length,i=>max[i]!<f.start)
    const last=lowerBound(items.length,i=>starts[i]!<=f.end)
    const result:T[]=[]
    for(let i=first;i<last;i++) if(ends[i]!>=f.start) result.push(items[i]!)
    return result
  }
}

export function logAxis(max:number, unit:number) {
  const total=Math.log1p(max/unit)
  return {at:(value:number)=>Math.log1p(value/unit)/total, value:(x:number)=>Math.expm1(x*total)*unit}
}
