import type { HistoryEvent } from './history'
import { parentOf, type Topic } from '../topics'
import type { Language } from '../language'
import source from './timeline.json?raw'
import humanity from './humanity.json?raw'

// Keep the bilingual index separate from readings and photo credits.
type Occurrence = [older: number, younger: number, id: number, country: string, name: string]
type Row = [number, Topic, NonNullable<HistoryEvent['action']>, string | Occurrence, string, string, number?, number?]
const rows: Row[] = JSON.parse(source)
const humanRows: Row[] = JSON.parse(humanity)
const highlights = new Set([243, 361, 362, 486, 899, 6534, 7350, 8676, 12551, 42005, 42976, 130754, 178275, 8094772])

export function article(event: HistoryEvent, lang: Language) {
  const title = event.wiki[lang === 'ru' ? 0 : 1]
  return 'https://' + lang + '.wikipedia.org/wiki/' + encodeURIComponent(title.replaceAll(' ', '_')).replaceAll('%2F', '/')
}

export function additionalEvents(lang: Language, humanOnly = false): HistoryEvent[] {
  const countries = new Intl.DisplayNames(lang, { type: 'region' })
  return (humanOnly ? humanRows : rows).map(([qid, topic, action, when, ru, en, lat, lon]) => {
    const title = lang === 'ru' ? ru : en
    const source = 'https://www.wikidata.org/wiki/Q' + qid
    const event: HistoryEvent = {
      id: 'Q' + qid, topic, category: parentOf[topic], action, title, source, wiki: [ru, en],
      rank: highlights.has(qid) ? 2 : 4, age: 0,
    }
    if (humanOnly) event.humanOnly = true
    if (typeof when === 'string' && when.startsWith('~')) {
      event.approximate = true
      when = when.slice(1)
    }
    if (Array.isArray(when)) {
      event.age = when[0]
      event.endAge = when[1]
      event.uncertain = true
      event.location = /^[A-Z]{2}$/.test(when[3]) ? when[4] + ' · ' + countries.of(when[3]) : when[4]
      event.source = 'https://paleobiodb.org/data1.2/occs/single.json?id=occ:' + when[2] + '&show=class,coords,loc&vocab=pbdb'
    } else if (when.startsWith('-')) {
      event.era = 'BCE'
      event.year = -Number(when)
    } else if (when.length === 10) event.date = when
    else {
      event.year = Number(when.slice(0, 4))
      if (when.length === 7) event.month = Number(when.slice(5))
    }
    if (lat !== undefined && lon !== undefined) {
      event.location ??= title
      event.placeType = action === 'firstRecord' ? 'findSite' : 'regionalPoint'
      event.lat = lat
      event.lon = lon
      event.coordinateSource = action === 'firstRecord' ? event.source : source + '#P625'
      event.coordinateStep = 0.01
    }
    return event
  })
}
