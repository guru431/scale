import { MA, periodFor, periodsFor, type Period } from './data/periods'
import type { Language } from './language'
import { DAY_MS, YEAR, calendarMode, historyDomain, type Frame } from './scale'

// Subdivisions are nested in the periods from data/periods.ts (same ICS chart).
const epochs: [number, string, string][] = [
  [251.902, 'Ранний триас', 'Early Triassic'], [246.7, 'Средний триас', 'Middle Triassic'], [237, 'Поздний триас', 'Late Triassic'],
  [201.4, 'Ранняя юра', 'Early Jurassic'], [174.7, 'Средняя юра', 'Middle Jurassic'], [161.5, 'Поздняя юра', 'Late Jurassic'],
  [143.1, 'Ранний мел', 'Early Cretaceous'], [100.5, 'Поздний мел', 'Late Cretaceous'],
  [66, 'Палеоцен', 'Paleocene'], [56, 'Эоцен', 'Eocene'], [33.9, 'Олигоцен', 'Oligocene'],
  [23.04, 'Миоцен', 'Miocene'], [5.333, 'Плиоцен', 'Pliocene'], [2.58, 'Плейстоцен', 'Pleistocene'], [.0117, 'Голоцен', 'Holocene'],
]
const stages: [number, string, string][] = [
  [201.4, 'Геттангский', 'Hettangian'], [199.5, 'Синемюрский', 'Sinemurian'], [192.9, 'Плинсбахский', 'Pliensbachian'],
  [184.2, 'Тоарский', 'Toarcian'], [174.7, 'Ааленский', 'Aalenian'], [170.9, 'Байосский', 'Bajocian'],
  [168.2, 'Батский', 'Bathonian'], [165.3, 'Келловейский', 'Callovian'], [161.5, 'Оксфордский', 'Oxfordian'],
  [154.8, 'Кимериджский', 'Kimmeridgian'], [149.2, 'Титонский', 'Tithonian'],
]
const tints = ['#7ddac8', '#95bddf', '#c4b1f1', '#b6d790']
function roman(n:number) {
  let result=''
  for (const [value,digit] of [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']] as const) {
    while (n>=value) { n-=value; result+=digit }
  }
  return result
}

function centuryName(n: number, lang: Language) {
  if (lang === 'ru') return roman(n) + ' век'
  const ending = n >= 11 && n <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'
  return n + ending + ' century'
}

function calendarBands(view: Frame, today: number, lang: Language) {
  const start = new Date(today + Math.ceil(view.start * YEAR - 1e-6) * DAY_MS)
  const y = start.getUTCFullYear()
  const step = view.span > 28 ? 100 : view.span > 1.5 ? 1 : 0
  const toAge = (d: Date) => (today - d.getTime()) / DAY_MS / YEAR
  const cursor = new Date(0)
  cursor.setUTCFullYear(step === 100 ? Math.floor((y - 1) / 100) * 100 + 1 : y, step === 0 ? start.getUTCMonth() : 0, 1)
  const bands = []
  while (toAge(cursor) >= -view.end) {
    const year = cursor.getUTCFullYear()
    const century = (year - 1) / 100
    const name = step === 100 ? (year < 1 ? centuryName(-century, lang) + (lang === 'en' ? ' BCE' : ' до н. э.') : centuryName(century + 1, lang))
      : year < 1 ? cursor.toLocaleDateString(lang, { timeZone: 'UTC', era: 'short', year: 'numeric', ...(step ? {} : { month: 'long' }) })
      : step === 1 ? year + (lang === 'ru' ? ' год' : '')
      : cursor.toLocaleDateString(lang, { month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(/ г\.$/, '')
    const title = name.charAt(0).toUpperCase() + name.slice(1).replace(/ BC$/, ' BCE')
    const index = step ? Math.floor((year - 1) / step) : cursor.getUTCMonth()
    const age = toAge(cursor)
    if (step) cursor.setUTCFullYear(year + step)
    else cursor.setUTCMonth(cursor.getUTCMonth() + 1)
    const end = Math.max(0, toAge(cursor))
    bands.push({ start: age, end, currentDay: toAge(cursor) < 0, title, short: step === 1 && year > 0 ? String(year) : title, color: tints[(index % 4 + 4) % 4]! })
  }
  return bands
}

export function subdivisions(view: Frame, today: number, lang: Language = 'ru', eras?: Period[]) {
  if (calendarMode(view, today, !!eras)) return calendarBands(view, today, lang)
  if (eras) return eras
  // Reveal the subdivisions of the unit named in the panorama on the ruler below it.
  const periods = periodsFor(lang, view.span / 2)
  if (view.span > 90 * MA || -view.end > 251.902 * MA) return periods
  const rows = view.span > 23 * MA ? epochs : [...epochs.slice(0, 3), ...stages, ...epochs.slice(6)]
  const bands = rows.map(([age, ru, en], i) => {
    const name = lang === 'ru' ? ru : en
    const start = age * MA
    const { color } = periodFor(start)
    const title = view.span <= 23 * MA && age <= 201.4 && age > 143.1 ? name + (lang === 'ru' ? ' век' : ' Age') : name
    return { start, end: (rows[i + 1]?.[0] ?? 0) * MA, color: i % 2 ? color : tints[i % 4]!, title, short: name }
  })
  return [...periods.filter(p => p.end >= 251.902 * MA), ...bands]
}

export function namedBands(lang: Language) {
  return [epochs, stages].flatMap(rows => rows.map(([age, ru, en], i) => {
    const short = lang === 'ru' ? ru : en
    return { start: age * MA, end: (rows[i + 1]?.[0] ?? (rows === stages ? 143.1 : 0)) * MA,
      short, title: short + (rows === stages ? (lang === 'ru' ? ' век' : ' Age') : '') }
  }))
}

export function bandView(start: number, end: number, humanity = false) {
  return { focus: -(start + end) / 2, span: Math.min(historyDomain.max - historyDomain.min, (start - end) * (humanity ? 1 : 2.45)) }
}
