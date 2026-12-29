import type { HistoryEvent } from './history'
import { parentOf, type Topic } from '../topics'
import type { Language } from '../language'
import { indexRows } from './indexes'

// Keep the bilingual index separate from readings and photo credits.
type Occurrence = [older: number, younger: number, id: number, country: string, name: string]
type Row = [number, Topic, NonNullable<HistoryEvent['action']>, string | Occurrence, string, string, number?, number?]
const highlights = new Set([243, 361, 362, 486, 899, 6534, 7350, 8676, 12551, 42005, 42976, 130754, 178275, 8094772])

// Keep the event ID, the dates of the process and its editorial context together.
const context: Record<number, [string, string, string]> = {
  122701: ['Дата рождения приведена по биографии Университета Глазго.', 'The date of birth follows the University of Glasgow biography.', 'https://www.gla.ac.uk/schools/physics/theschool/lordkelvin/'],
  153248: ['Дата рождения сверена с библиографией Национальной библиотеки Франции.', 'The birth date follows the Bibliothèque nationale de France bibliography.', 'https://www.bnf.fr/fr/marguerite-duras-1914-1996-bibliographie'],
  230412: ['Дата рождения по каталогу Национальной библиотеки Франции.', 'Birth date from the Bibliothèque nationale de France catalogue.', 'https://catalogue.bnf.fr/ark%3A/12148/cb13891732m.public'],
  233943: ['На шкале принята дата из реестра Нобелевской премии, 24 августа 1898 года. Обе версии статьи приводят 24 августа 1899 года.', 'The timeline follows the Nobel Prize register, which gives 24 August 1898. Both editions of the article give 24 August 1899.', 'https://data.nobelprize.org/resource/laureate/403'],
  310618: ['Дата рождения сверена с биографией EBSCO.', 'The date of birth follows the EBSCO biography.', 'https://www.ebsco.com/research-starters/biography/glenn-beck/'],
  1753858: ['Отмечено первое заседание министров по протоколу от 19 октября 1943 года. Английская справка включает более широкий период встречи.', 'The marker follows the minutes of the first ministerial session on 19 October 1943. The English account covers a wider period.', 'https://history.state.gov/historicaldocuments/frus1943v01/d575'],
  9348145: ['Отмечено вступление договора в силу при обмене ратификационными грамотами. Подписание состоялось 16 августа 1945 года.', 'The marker shows entry into force upon exchange of ratifications. The treaty was signed on 16 August 1945.', 'https://treaties.un.org/Pages/showDetails.aspx?objid=0800000280164b0a'],
  2316233: ['Первые протесты начались осенью 2008 года. Массовые выступления продолжились в январе 2009 года.', 'Protests began in autumn 2008 and continued with mass demonstrations in January 2009.', 'https://www.tactics4change.org/case-studies/cutlery-revolution/'],
  5684272: ['Отмечены выборы 1954 года, на которых демократы получили большинство в законодательном собрании территории.', 'The marker shows the 1954 election in which Democrats won a majority in the territorial legislature.', 'https://manoa.hawaii.edu/aplpj/wp-content/uploads/sites/120/2011/11/APLPJ_04.2_cruz.pdf#page=16'],
  208460: ['Оруэлл опубликовал роман в 1949 году. Вынесенный в заглавие 1984 год для первых читателей был будущим. В этом мире власть меняет даже историю прошлых событий.', 'Orwell published the novel in 1949. For its first readers, the year in the title lay in the future. In this world the authorities can rewrite even the record of past events.', 'https://www.orwellfoundation.com/the-orwell-foundation/orwell/books-by-orwell/nineteen-eighty-four/'],
  74287: ['В 1937 году читатели познакомились с Бильбо Бэггинсом. История его похода к Одинокой горе стала основой кинотрилогии, первая часть которой вышла в 2012 году.', 'Readers met Bilbo Baggins in 1937. His journey to the Lonely Mountain inspired a film trilogy that began in 2012.', 'https://www.tolkienestate.com/writing/john-d-rateliff-the-hobbit/'],
  80379: ['Фильм Питера Джексона открывает трилогию по книге Дж. Р. Р. Толкина 1937 года.', 'Peter Jackson’s film opens a trilogy adapted from J. R. R. Tolkien’s 1937 book.', 'https://en.wikipedia.org/wiki/The_Hobbit:_An_Unexpected_Journey'],
  2517983: ['Отметка относится к суду в Риме. Научные споры начались после публикации наблюдений в 1610 году.', 'The date marks the trial in Rome. The wider controversy followed the publication of observations in 1610.', 'https://galileo.library.rice.edu/chron/galileo.html'],
  10543737: ['Отсчёт от вторжения в Литву в конце 1701 года. Польский этап начался в 1702 году.', 'The date marks the invasion of Lithuania in late 1701. The campaign in Poland followed in 1702.', 'https://etalpykla.lituanistika.lt/object/LT-LDB-0001%3AJ.04~2010~1367176480436/J.04~2010~1367176480436.pdf'],
  685916: ['Заказ для капеллы Черази относится к 1600 году. На шкале отмечено завершение работы.', 'The Cerasi Chapel commission dates to 1600. The timeline marks completion.', 'https://www.turismoroma.it/sites/default/files/Monografia%20Caravaggio_ENG_WEB.pdf'],
  118976: ['Отмечен выход в прокат. 25 ноября 1938 года состоялся предварительный показ в Доме кино.', 'The date marks general release. A preview at the House of Cinema took place on 25 November 1938.', 'https://mpgu.su/novosti/est-takaja-professija-rodinu-zashhishhat-22/'],
  2115098: ['Отмечен первый тур. Второй прошёл 27 ноября 2011 года.', 'The date marks the first round. The runoff took place on 27 November 2011.', 'https://cominf.org/en/node/1166490347'],
  44061: ['Мюнхенская регистрация рождения указывает на 1905 год. В ряде биографий указан 1906 год.', 'The Munich birth record gives 1905. Some biographies give 1906.', 'https://hollisarchives.lib.harvard.edu/catalog/hua02016'],
  174044: ['Оценка года рождения князя.', 'Estimated year of birth of the prince.', 'https://www.prlib.ru/node/619274'],
}

export function article(event: HistoryEvent, lang: Language) {
  const title = event.wiki[lang === 'ru' ? 0 : 1]
  return 'https://' + lang + '.wikipedia.org/wiki/' + encodeURIComponent(title.replaceAll(' ', '_')).replaceAll('%2F', '/')
}

export function additionalEvents(lang: Language, humanOnly = false): HistoryEvent[] {
  const countries = new Intl.DisplayNames(lang, { type: 'region' })
  return indexRows<Row>(humanOnly ? 'humanity' : 'timeline').map(([qid, topic, action, when, ru, en, lat, lon]) => {
    const title = lang === 'ru' ? ru : en
    const source = 'https://www.wikidata.org/wiki/Q' + qid
    const event: HistoryEvent = {
      id: 'Q' + qid, topic, category: parentOf[topic], action, title, source, wiki: [ru, en],
      rank: highlights.has(qid) ? 2 : 4, age: 0,
    }
    if (humanOnly) event.humanOnly = true
    if (qid === 174044) event.wiki[0] = 'Александр Ярославич Невский'
    if (qid === 361 || qid === 362) {
      event.endDate = qid === 361 ? '1918-11-11' : '1945-09-02'
      event.action = 'datedEvent'
    }
    if (context[qid]) {
      event.description = context[qid][lang === 'ru' ? 0 : 1]
      event.datingSource = context[qid][2]
      if (qid === 44061 || qid === 233943) event.uncertain = true
    }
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
