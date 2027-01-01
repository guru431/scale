import { catalogs, hasSatellites, keyFor, type Item } from './catalog'
import { families } from './data/particles'
import { elements } from './data/elements'
import { namedBands } from './bands'
import { charts } from './data/periods'
import { humanPeriods } from './data/humanity'
import type { Language } from './language'
import { isPresent, periodDates } from './scale'
import { skyNames, wikiTitles } from './data/spaceWiki'

export type Band = { title: string; short: string; start: number; end: number; humanity?: boolean; image?: string; dates?: string }
export type Table = { type: 'periodicTable' | 'particleTable'; symbol?: string }
export type Hit = { item?: Item; band?: Band; table?: Table; system?: string; rank: number; group?: 'asTitle' | 'asDate' | 'otherMatches'; extra?: string; title: string; key: string }

const constellation: Record<string,string> = {
  And:'Андромеда', Ant:'Насос', Aps:'Райская Птица', Aqr:'Водолей', Aql:'Орёл', Ara:'Жертвенник', Ari:'Овен', Aur:'Возничий',
  Boo:'Волопас', Cae:'Резец', Cam:'Жираф', Cnc:'Рак', CVn:'Гончие Псы', CMa:'Большой Пёс', CMi:'Малый Пёс', Cap:'Козерог',
  Car:'Киль', Cas:'Кассиопея', Cen:'Центавр', Cep:'Цефей', Cet:'Кит', Cha:'Хамелеон', Cir:'Циркуль', Col:'Голубь', Com:'Волосы Вероники',
  CrA:'Южная Корона', CrB:'Северная Корона', Crv:'Ворон', Crt:'Чаша', Cru:'Южный Крест', Cyg:'Лебедь', Del:'Дельфин', Dor:'Золотая Рыба',
  Dra:'Дракон', Equ:'Малый Конь', Eri:'Эридан', For:'Печь', Gem:'Близнецы', Gru:'Журавль', Her:'Геркулес', Hor:'Часы', Hya:'Гидра',
  Hyi:'Южная Гидра', Ind:'Индеец', Lac:'Ящерица', Leo:'Лев', LMi:'Малый Лев', Lep:'Заяц', Lib:'Весы', Lup:'Волк', Lyn:'Рысь', Lyr:'Лира',
  Men:'Столовая Гора', Mic:'Микроскоп', Mon:'Единорог', Mus:'Муха', Nor:'Наугольник', Oct:'Октант', Oph:'Змееносец', Ori:'Орион',
  Pav:'Павлин', Peg:'Пегас', Per:'Персей', Phe:'Феникс', Pic:'Живописец', Psc:'Рыбы', PsA:'Южная Рыба', Pup:'Корма', Pyx:'Компас',
  Ret:'Сетка', Sge:'Стрела', Sgr:'Стрелец', Sco:'Скорпион', Scl:'Скульптор', Sct:'Щит', Ser:'Змея', Sex:'Секстант', Tau:'Телец',
  Tel:'Телескоп', Tri:'Треугольник', TrA:'Южный Треугольник', Tuc:'Тукан', UMa:'Большая Медведица', UMi:'Малая Медведица',
  Vel:'Паруса', Vir:'Дева', Vol:'Летучая Рыба', Vul:'Лисичка',
}
const genitive: Record<string,string> = {earth:'Земли', mars:'Марса', jupiter:'Юпитера', saturn:'Сатурна', uranus:'Урана',
  neptune:'Нептуна', pluto:'Плутона', haumea:'Хаумеа', eris:'Эриды', makemake:'Макемаке', didymos:'Дидима',
  quaoar:'Квавара', orcus:'Орка', gonggong:'Гунгуна', sylvia:'Сильвии', eugenia:'Евгении', euphrosyne:'Евфросины',
  antiope:'Антиопы', camilla:'Камиллы', kleopatra:'Клеопатры', ida:'Иды', patroclus:'Патрокла', hektor:'Гектора',
  apollo:'Аполлона', salacia:'Салации', varda:'Варды', huya:'Гуйи', chariklo:'Харикло'}

export function tableHits(value: string, lang: Language): Hit[] {
  const q = simplify(value)
  if (!q) return []
  const { t } = catalogs[lang]
  const hits: Hit[] = []
  for (const e of elements) {
    const n = Math.min(rank(e.ru,q),rank(e.en,q))
    if (n <= 1 || simplify(e.symbol) === q || String(e.z) === q)
      hits.push({key:'element/'+e.symbol, title:e.symbol+' · '+e[lang], rank:n === 1 && simplify(e.symbol) !== q ? 2 : 0,
        extra:t.periodicTable+' · '+e.z, table:{type:'periodicTable', symbol:e.symbol}})
  }
  for (const f of families) for (const [symbol,,ru,en] of f.particles) {
    if ([ru,en,symbol].some(s => simplify(s) === q)) hits.push({key:'particle/'+symbol, rank:0,
      title:symbol+' · '+(lang==='ru'?ru:en), extra:t.particleTable, table:{type:'particleTable',symbol}})
  }
  for (const hit of hits) if (hit.table?.symbol === value.trim()) hit.rank = -2
  return hits.sort((a,b) => a.rank-b.rank)
}

const cellsByKey = {ru:new Map<string,Hit>(), en:new Map<string,Hit>()}
export function cellByKey(key: string, lang: Language) {
  if (!/^(element|particle)\//.test(key)) return
  if (!cellsByKey[lang].has(key)) {
    const cell = tableHits(key.slice(key.indexOf('/')+1),lang).find(hit => hit.key === key)
    if (cell) cellsByKey[lang].set(key,cell)
  }
  return cellsByKey[lang].get(key)
}

const months = ['января january jan','февраля february feb','марта march mar','апреля april apr','мая may',
  'июня june jun','июля july jul','августа august aug','сентября september sep sept','октября october oct',
  'ноября november nov','декабря december dec'].map((x,i) => [...x.split(' '), 'янв февр мар апр май июн июл авг сент окт нояб дек'.split(' ')[i], x.slice(0,3)])

export function queryDate(value: string) {
  const raw = value.trim().toLowerCase().replace(/,| г\.?$/g,'').replace(/\s+/g,' ')
  const iso = /^(\d{4})-(\d\d)-(\d\d)$/.exec(raw)
  const day = /^(\d{1,2})[. ](\d{1,2}|[a-zа-я]+)\.?[. ](\d{4})$/.exec(raw)
  const month = /^([a-z]+)\.? (\d{1,2}) (\d{4})$/.exec(raw)
  if (!iso && !day && !month) return
  const m = iso?.[2] ?? day?.[2] ?? month![1]
  const d = iso?.[3] ?? day?.[1] ?? month![2]
  const y = iso?.[1] ?? day?.[3] ?? month![3]
  const num = Number(m) || months.findIndex(row => row.includes(m)) + 1
  const date = y + '-' + String(num).padStart(2,'0') + '-' + d!.padStart(2,'0')
  if (Number(y) && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().startsWith(date)) return date
}

export const simplify = (s: string) => s.toLowerCase().replaceAll('ё', 'е')
  .normalize('NFD').replace(/([a-z])\p{M}+/gu, '$1').normalize('NFC').replace(/[ʻ‘’']/g, '').trim()
  .replace(/[\p{Pd} \t]+/gu,' ').trim()
  .replace(/[₀-₉]/g, c => String(c.charCodeAt(0) - 8320)).replace(/(^|[^\p{L}])[мm]\s*(?=\d)/gu, '$1m')
  .replace(/\b(hip|hd|hr)\s*(?=\d)/g, '$1 ')
  .replace(/s\s*\/\s*(\d{4})\s*([a-z])\s*(\d+)/g, 's/$1 $2 $3')

function rank(name: string, query: string) {
  return score(simplify(name), query)
}

function score(text: string, query: string) {
  return text === query ? 0 : text.startsWith(query) ? 1 : text.includes(query) ? 2 : 5
}

type SearchEntry = { local: string; foreign: string; alias: string; fields: string; terms: string; description: string }
const cache = { ru: new Map<string, SearchEntry>(), en: new Map<string, SearchEntry>() }
const geologyNames: Record<string, string> = {
  luca: 'ЛУКА последний универсальный общий предок last universal common ancestor',
  'earth-accretion': 'образование Земли формирование планеты formation of Earth',
  planetesimals: 'планетезималь планетезимали планетезималей planetesimal planetesimals',
  'planetary-embryos': 'протопланеты protoplanets',
  'axial-tilt': 'движение оси земли циклы Миланковича Milankovitch cycles',
  'polar-motion': 'движение полюсов движение оси земли polar motion',
  'pole-acceleration': 'дрейф магнитных полюсов движение магнитных полюсов magnetic pole drift',
  nuna: 'суперконтиненты supercontinents Нуна Колумбия',
  rodinia: 'суперконтиненты supercontinents Родиния',
  pangaea: 'суперконтиненты supercontinents Пангея Pangea',
  'pangaea-breakup': 'Pangea',
  gondwana: 'Гондваны Гондвану Гондвана и Лавразия Gondwanaland',
  laurasia: 'Лавразии Лавразию Гондвана и Лавразия',
}

function index(item: Item, lang: Language) {
  const cached = cache[lang].get(keyFor(item))
  if (cached) return cached
  const { t, categories, kinds } = catalogs[lang]
  const other = catalogs[lang === 'ru' ? 'en' : 'ru']
  const e = 'age' in item
  const micro = 'chapter' in item
  const depth = 'height' in item
  const alias = (depth ? other.depthById : micro ? other.microById : e ? other.eventById : other.byId).get(item.id)!.title
  const values = depth ? [t.depth,t[item.realm],String(item.height),item.id==='station' && 'МКС ISS',item.id==='challenger' && 'Марианская впадина Mariana Trench'] : micro ? [t[item.chapter], item.fact, ...item.wiki] :
    e ? [item.location !== item.title && item.location, item.date, item.endDate, item.year, item.endYear,
    item.month && item.year + '-' + String(item.month).padStart(2, '0'), categories[item.category].title,
    item.action === 'birth' && item.wiki[0].split(', ').reverse().join(' '),
    t[item.topic], item.action && t[item.action], ...(!item.action || item.topic === 'aviation' ? item.wiki : [])] : [kinds[item.kind].title]
  if (e && geologyNames[item.id]) values.push(geologyNames[item.id])
  if ('kind' in item) {
    const { star, deep, minor } = item
    const con = star?.[2] ?? deep?.[4]
    if (con) values.push(...(skyNames[con]??[]), constellation[con])
    if (star) values.push(star[0] > 0 && 'HIP ' + star[0], star[12] && 'HD ' + star[12], star[13] && 'HR ' + star[13], star[8], star[14])
    if (deep) values.push(deep[0], deep[0].replace(' ', ''), deep[1] && 'M' + deep[1], deep[1] && 'M ' + deep[1])
    if (minor) values.push(minor[1], minor[2])
    if (wikiTitles[item.id]) values.push(...wikiTitles[item.id]!)
  }
  if (e && item.action === 'birth') {
    const [surname, given] = item.wiki[0].split(', ')
    if (given) values.push(given.split(' ')[0] + ' ' + surname)
    const name = item.wiki[1].split(' ')
    if (name.length > 2) values.push(name[0] + ' ' + name.at(-1))
  }
  const fields = [...values, !/^Q\d+$/.test(item.id) && item.id].filter(Boolean).join('\n')
  const entry = { local: simplify(item.title), foreign: simplify(alias), alias, fields,
    terms: simplify(fields), description: 'kind' in item && (item.star || item.minor) ? '' : simplify(item.description ?? '') }
  cache[lang].set(keyFor(item), entry)
  return entry
}

function matchesToken(entry:SearchEntry,token:string) {
  return entry.local.includes(token) || entry.foreign.includes(token) || entry.terms.includes(token) || entry.description.includes(token)
}

export function yearRange(input:string) {
  const match=/(?:^|\s)(-?)(\d{1,4})(?:\s*[-–—]\s*(\d{1,4}))?\s*(bce?|до\s*н\.?\s*э\.?|ce|г\.?)?$/i.exec(input.trim())
  if (!match || !Number(match[2]) || match[3]==='0') return
  const text=simplify(input.trim().slice(0,match.index))
  if (text && (!match[3] && !match[4] && match[2]!.length<4 || /^(m|м|ngc|hip|hd|hr|q|s\/.*)$/.test(text))) return
  const bce=!!match[1] || /^(b|д)/i.test(match[4]??'')
  const a=bce ? 1-Number(match[2]) : Number(match[2])
  const b=match[3] ? bce ? 1-Number(match[3]) : Number(match[3]) : a
  return {from:Math.min(a,b),to:Math.max(a,b),text,single:!text && !match[3] && !match[4] && !bce ? a : undefined}
}

export function search(items: Item[], value: string, lang: Language, includeBands = false, humanToday?: number, today = humanToday) {
  const query = simplify(value).replace(/^пангея$/, 'панге').replace(/^лука$/, 'luca')
  const { t } = catalogs[lang]
  const other = catalogs[lang === 'ru' ? 'en' : 'ru']
  const rows: Hit[] = []
  const date = queryDate(value)
  const range = date ? undefined : yearRange(value)
  const year = range?.single
  const tokens = (range?.text ?? query).split(' ').filter(Boolean)
  const combined = range && !year
  if (value && !query) return []
  const catalogNumber = /^(hip|hd|hr) (\d+)$/.exec(query)
  const dayYear = date ? Number(date.slice(0,4)) : 0
  const qid = /^q\d+$/.test(query)
  const numeral = / (?=[IVXLCDM]+$)M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/.test(value.trim())
  const moons = /^(спутники |луны |moons of |satellites of )| moons$/.test(query)
  if ((includeBands || humanToday !== undefined) && query) {
    const bands = (code: Language) => [
      ...(includeBands ? [...charts[code].menu, ...namedBands(code)] : []),
      ...(humanToday === undefined ? [] : humanPeriods(humanToday, code)),
    ]
    const alternate = bands(other.lang)
    bands(lang).forEach((band, i) => {
      const match = (b: Band) => Math.min(rank(b.title, query), rank(b.short, query),
        'era' in b ? rank(String(b.era), query) : 5)
      const local = match(band), foreign = match(alternate[i]!)
      const n = Math.min(local, foreign)
      if (n < 5) rows.push({ band, rank: n, title: band.title, key: 'band/' + i,
        extra: (foreign < local ? alternate[i]!.title + ' · ' : '') + periodDates(band, lang) })
    })
  }
  for (const item of items) {
    if (!query) { rows.push({ title: item.title, key: keyFor(item), item, rank: 1 }); continue }
    if (qid) {
      if (item.id.toLowerCase() === query) rows.push({title:item.title,key:keyFor(item),item,rank:0})
      continue
    }
    if (catalogNumber) {
      if ('star' in item && item.star) {
        const col = catalogNumber[1]! === 'hip' ? 0 : catalogNumber[1]! === 'hd' ? 12 : 13
        const n = item.star[col]
        if (n && String(n).startsWith(catalogNumber[2]!)) rows.push({title:item.title, key:keyFor(item), item,
          rank:String(n) === catalogNumber[2]! ? 0 : 3, extra:catalogNumber[1]!.toUpperCase()+' '+n})
      }
      continue
    }
    if (date) {
      if (!('age' in item)) continue
      const present = isPresent(item) && Date.parse(date) === today
      const exact = present || item.date && item.date <= date && (item.endDate ?? item.date) >= date
      const coarse = !item.era && item.year && item.year <= dayYear && (item.endYear ?? item.year) >= dayYear && (!item.month || item.month === Number(date.slice(5,7)))
      if (exact || coarse) rows.push({ title:item.title, key:keyFor(item), item, rank:coarse ? 3 : present || item.date === date ? 0 : 1,
        extra:coarse ? t.possibleDates : !present && item.date !== date ? t.ongoing : t.exactDays })
      continue
    }
    if (combined && range) {
      if (!('age' in item)) continue
      const start = item.date ? Number(item.date.slice(0,4)) : item.year ?? (isPresent(item) && today ? new Date(today).getUTCFullYear() : 0)
      const end = item.endDate ? Number(item.endDate.slice(0,4)) : item.endYear ?? start
      if (!start || (item.era ? 1-start : start)>range.to || (item.era ? 1-end : end)<range.from) continue
      const entry = tokens.length ? index(item,lang) : undefined
      if (entry && !tokens.every(token=>matchesToken(entry,token))) continue
      rows.push({title:item.title,key:keyFor(item),item,rank:0,group:'asDate'})
      continue
    }
    if (year && 'age' in item) {
      const start = item.date ? Number(item.date.slice(0,4)) : item.year ?? (isPresent(item) && today ? new Date(today).getUTCFullYear() : undefined)
      const end = item.endDate ? Number(item.endDate.slice(0,4)) : item.endYear ?? start
      if (item.wiki.some(title => title === query || title.startsWith(query + ' ('))) {
        rows.push({title:item.title,key:keyFor(item),item,rank:-1,group:'asTitle'})
        continue
      }
      if (!item.era && start && end && start <= year && year <= end) {
        rows.push({title:item.title,key:keyFor(item),item,rank:0,group:'asDate',
          extra:start === year ? undefined : item.year ? t.possibleDates : t.ongoing})
        continue
      }
    }
    if (moons && 'kind' in item && hasSatellites.has(item.id)) {
      const name = catalogs.en.byId.get(item.id)!.title
      const parent = genitive[item.id] ?? catalogs.ru.byId.get(item.id)!.title
      if (['спутники '+parent,'луны '+parent,'moons of '+name,'satellites of '+name,name+' moons',name+'’s moons'].some(s => simplify(s) === query)) {
        const n = catalogs[lang].satellites(item.id).filter(b => b.kind === 'moon').length
        rows.push({key:'system/'+item.id, system:item.id, title:lang === 'ru' ? 'Спутники '+parent : 'Moons of '+name,
          rank:0.5, extra:t.moon+' · '+n+' · '+t.openSystem})
      }
    }
    const entry = index(item, lang)
    if (item.id === 'galileo' && ['спутники юпитера','jupiters moons'].includes(query)) {
      rows.push({title:item.title,key:keyFor(item),item,rank:0})
      continue
    }
    if (numeral && ![entry.local,entry.foreign].some(s => s === query || s.startsWith(query+' '))) continue
    if (numeral && ![entry.local,entry.foreign].includes(query)) {
      const qualified = [entry.local,entry.foreign].some(s=>s.startsWith(query+' of '))
      rows.push({title:item.title,key:keyFor(item),item,rank:qualified?1:2,extra:qualified?undefined:t.similarName})
      continue
    }
    if ((item.id === 'm31' && ['андромеда','андромеды','andromeda','м31','m31'].includes(query) ||
      item.id === 'water' && 'chapter' in item && query === 'h2o') && !('age' in item)) {
      rows.push({title:item.title,key:keyFor(item),item,rank:-1})
      continue
    }
    const local = score(entry.local, query), foreign = score(entry.foreign, query)
    let order = Math.min(local, foreign)
    let extra = foreign < local ? entry.alias : undefined
    if (order === 5) {
      const offset = entry.terms.indexOf(query)
      const field = offset>=0 && entry.fields.split('\n')[entry.terms.slice(0,offset).split('\n').length-1]
      const pos = entry.description.indexOf(query)
      if (!field && pos < 0) {
        if (tokens.length>1 && tokens.every(token=>matchesToken(entry,token))) {
          rows.push({title:item.title,key:keyFor(item),item,rank:4,extra:t.mention+' · '+tokens.join(' + ')})
        }
        continue
      }
      order = field ? 3 : 4
      extra = t.mention + ' · ' + (field || ((pos > 32 ? '…' : '') + item.description!.slice(Math.max(0, pos - 32), pos + query.length + 36) + '…'))
    } else if (order === 0) extra = [t.match, extra].filter(Boolean).join(' · ')
    rows.push({ title: item.title, key: keyFor(item), item, rank: year && 'age' in item ? order + 2 : order, group:year && Math.min(local,foreign)<5 ? 'asTitle' : undefined, extra })
  }
  return query ? rows.sort((a, b) => a.rank - b.rank) : rows
}
