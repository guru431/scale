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
export const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x))

export function limit(view: View, bounds: Domain): View {
  return { focus: clamp(view.focus, bounds.min, bounds.max), span: clamp(view.span, bounds.minSpan, bounds.max - bounds.min) }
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
  const size = clamp(span * factor, domain.minSpan, domain.max - domain.min)
  if (anchor === undefined || size === span) return { focus, span: size }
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
  const [basis, unit] = ageUnit(age, lang)
  const value = number(age / basis, 3, lang)
  if (lang === 'en') return value + (unit ? ' ' + unit : '') + (age === 1 ? ' year' : ' years')
  const suffix = age % 10 === 1 && age % 100 !== 11 ? 'год' : age % 10 >= 2 && age % 10 <= 4 && !(age % 100 >= 12 && age % 100 <= 14) ? 'года' : 'лет'
  return value + (unit ? ' ' + unit + ' лет' : ' ' + suffix)
}

export function periodDates({ start, end }: Period, lang: Language = 'ru') {
  const [basis, unit] = ageUnit(start, lang)
  if (end === 0) return years(start, lang) + (lang === 'en' ? ' ago – present' : ' назад — сегодня')
  const range = number(start / basis, 4, lang) + (lang === 'en' ? '–' : ' — ') + number(end / basis, 4, lang)
  return range + ' ' + unit + (lang === 'en' ? ' years ago' : ' лет назад')
}

function calendarDate(ms: number, lang: Language) {
  return new Date(ms).toLocaleDateString(lang, {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  }).replace(/ г\.$/, '')
}

export function absoluteTime(age: number, today: number) {
  return today - Math.round(age * YEAR) * DAY_MS
}

export function focusDate(age: number, span: number, today: number, lang: Language = 'ru') {
  if (age < 0.5 / YEAR) return words[lang].today
  if (age < 2000 && span < 2000) return calendarDate(absoluteTime(age, today), lang)
  const [unit, suffix] = ageUnit(age, lang)
  const precision = clamp(Math.ceil(Math.log10(unit / span)) + 2, 0, 11)
  const n = Math.round(age / unit * 10 ** precision) / 10 ** precision
  const label = suffix ? number(n, precision, lang) + ' ' + suffix + (lang === 'en' ? ' years' : ' лет') : years(n, lang)
  return label + (lang === 'en' ? ' ago' : ' назад')
}

export function normalizeDates(e: HistoryEvent, today: number): HistoryEvent {
  const since = (date: string) => (today - Date.parse(date)) / DAY_MS / YEAR
  const yearStart = (year: number) => since(String(year).padStart(4, '0') + '-01-01')
  return {
    ...e, age: e.date ? since(e.date) : e.year ? yearStart(e.year) : e.age,
    endAge: e.endDate ? since(e.endDate) : e.endYear ? yearStart(e.endYear) : e.endAge,
  }
}

export function eventTime(e: HistoryEvent, lang: Language = 'ru') {
  if (e.date) return calendarDate(Date.parse(e.date), lang) + (e.endDate ? ' – ' + calendarDate(Date.parse(e.endDate), lang) : '')
  if (e.year) return e.year + (e.endYear ? '–' + e.endYear : '') + (lang === 'en' ? ' CE' : ' г.')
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
  return ([1, 2, 5, 10].find(x => x * power >= n - 1e-14) ?? 10) * power
}

export type Tick = { at: number; label?: string; middle?: boolean }
export type Ticks = { ticks: Tick[]; step: number; unit: string }

export function ruler(f: Frame, width: number, today: number, distanceUnit?: number, lang: Language = 'ru'): Ticks {
  const t = words[lang]
  const time = distanceUnit === undefined
  const calendar = time && f.start > -2000 && f.span <= 1800
  const ratio = Math.max(Math.abs(f.start), Math.abs(f.end)) / f.span
  const pixelStep = ratio > 1e5 ? 165 : ratio > 1e3 ? 125 :
    !time && distanceUnit !== 1 ? 124 : calendar && f.span <= 3 ? 81 : 80
  const count = Math.max(2, Math.floor(width / pixelStep))
  const ticks: Tick[] = []
  if (calendar && f.span > 3) {
    const year = new Date(absoluteTime(-f.start, today)).getUTCFullYear()
    const step = Math.max(1, stepFor(f.span / count))
    const minor = Math.max(1, step >= 10 ? step / 10 : 1)
    for (let y = Math.floor(year / step) * step; y <= year + f.span + 1; y += minor) {
      const ms = Date.parse(String(y).padStart(4, '0') + '-01-01')
      const at = (ms - today) / DAY_MS / YEAR
      if (at >= f.start && at <= f.end) ticks.push({ at, label: y % step === 0 ? String(y) : undefined })
    }
    return { ticks, step, unit: lang === 'en' ? 'year' : 'год' }
  }
  const [base, unit] = calendar ? [1 / YEAR, t.days] : time ? ageUnit(-f.focus || f.span, lang) :
    [distanceUnit, distanceUnit === 1 ? t.au : t.km]
  const step = (calendar ? Math.max(1, stepFor(f.span / count / base)) : stepFor(f.span / count / base)) * base
  const minor = step / 10
  const precision = clamp(Math.ceil(-Math.log10(step / base)), 0, 12)
  const first = Math.ceil(f.start / minor)
  // Count offsets rather than successively incrementing a potentially very large tick index.
  const tickCount = Math.floor(f.end / minor - first + 1e-7)
  for (let offset = 0; offset <= tickCount; offset++) {
    const i = first + offset
    const at = i * minor
    let label
    if (i % 10 === 0) label = calendar
      ? new Date(absoluteTime(-at, today)).toLocaleDateString(lang, { day: 'numeric', month: 'short', timeZone: 'UTC' })
      : number(Math.abs(at) / base, precision, lang)
    ticks.push({ at, label, middle: i % 5 === 0 })
  }
  const yearLabel = (unit ? unit + ' ' : '') + (lang === 'en' ? 'years' : 'лет')
  return { ticks, step, unit: time && !calendar ? yearLabel : unit }
}
