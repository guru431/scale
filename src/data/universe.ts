import type { Language } from '../language'
import { LY, PC } from '../scale'
import type { SolarKind, SolarObject } from './solar'
import { skyNames, wikiTitles } from './spaceWiki'
import { comoving, landmarks } from './landmarks'
import { exoplanets } from './exoplanets'
import { indexRows, ready } from './indexes'
import credits from './hubble.json'

// Shared rows, parsed once for both languages. See docs/solar.md for units, cuts and attribution.
export type Star = [hip: number, name: string, con: string, ra: number, dec: number, pc: number, mag: number,
  absolute: number, spectral: string, bv: number | null, pmRA: number, pmDec: number, hd: number, hr: number, bayer: string]
export type Minor = [mpc: number, name: string, orbitClass: string, axis: number, e: number, inclination: number,
  period: number, diameter: number | null, absolute: number | null, albedo: number | null, spin: number | null,
  node: number, perihelion: number, anomaly: number]
export type Deep = [catalogue: string, messier: number, ly: number | null, type: string, con: string, ra: number, dec: number,
  major: number | null, minor: number | null, pa: number | null, morphology: string, v: number | null, b: number | null, z: number | null]

export const hubble: Record<number, string> = credits
export const hyg = 'https://github.com/astronexus/HYG-Database/blob/main/hyg/README.md'
export const openNGC = 'https://github.com/mattiaverga/OpenNGC'
const figures = [new Intl.NumberFormat('ru', { maximumSignificantDigits: 4 }), new Intl.NumberFormat('en', { maximumSignificantDigits: 4 })]

const messierNames: Record<number, string[]> = {
  1: ['Крабовидная туманность', 'Crab Nebula'], 8: ['Лагуна', 'Lagoon Nebula'], 13: ['Скопление Геркулеса', 'Hercules Cluster'],
  16: ['Туманность Орёл', 'Eagle Nebula'], 17: ['Омега', 'Omega Nebula'], 20: ['Тройная туманность', 'Trifid Nebula'],
  24: ['Звёздное облако Стрельца', 'Sagittarius Star Cloud'], 27: ['Гантель', 'Dumbbell Nebula'],
  31: ['Галактика Андромеды', 'Andromeda Galaxy'], 33: ['Галактика Треугольника', 'Triangulum Galaxy'],
  42: ['Туманность Ориона', 'Orion Nebula'], 44: ['Ясли', 'Beehive Cluster'], 45: ['Плеяды', 'Pleiades'],
  51: ['Водоворот', 'Whirlpool Galaxy'], 57: ['Туманность Кольцо', 'Ring Nebula'], 63: ['Подсолнух', 'Sunflower Galaxy'],
  64: ['Чёрный Глаз', 'Black Eye Galaxy'], 81: ['Галактика Боде', 'Bode’s Galaxy'], 82: ['Сигара', 'Cigar Galaxy'],
  87: ['Дева A', 'Virgo A'], 101: ['Вертушка', 'Pinwheel Galaxy'], 104: ['Сомбреро', 'Sombrero Galaxy'],
}

const populations: Record<string, string[]> = {
  MBA: ['Астероид главного пояса между Марсом и Юпитером', 'A main-belt asteroid between Mars and Jupiter'],
  OMB: ['Астероид внешней части главного пояса', 'An outer main-belt asteroid'],
  IMB: ['Астероид внутренней части главного пояса', 'An inner main-belt asteroid'],
  MCA: ['Астероид на орбите, пересекающей область движения Марса', 'An asteroid crossing the orbital zone of Mars'],
  APO: ['Околоземный астероид группы Аполлона', 'A near-Earth asteroid of the Apollo group'],
  AMO: ['Околоземный астероид группы Амура', 'A near-Earth asteroid of the Amor group'],
  ATE: ['Околоземный астероид группы Атона', 'A near-Earth asteroid of the Aten group'],
  TJN: ['Троянский астероид Юпитера в резонансе 1 к 1', 'A Trojan in a 1 to 1 resonance with Jupiter'],
  CEN: ['Кентавр на орбите среди планет-гигантов', 'A centaur orbiting among the giant planets'],
  TNO: ['Малое тело за орбитой Нептуна', 'A small body orbiting beyond Neptune'],
  AST: ['Малая планета на гелиоцентрической орбите', 'A minor planet on a heliocentric orbit'],
}

// Details tied to each card's NASA image or observation.
const observations: Record<number, string[]> = {
  13: ['В бинокль M13 выглядит туманным пятном. На снимке «Хаббла» оно распадается на множество отдельных звёзд. В скоплении их больше ста тысяч.', 'In binoculars M13 appears as a hazy patch. Hubble resolves it into individual stars. The cluster holds over a hundred thousand of them.'],
  16: ['«Столпы Творения» на снимке — небольшая часть туманности IC 4703. В плотных колоннах пыли скрыты новорождённые звёзды. Вместе с рассеянным скоплением NGC 6611 туманность образует комплекс M16.', 'The Pillars of Creation pictured here occupy only part of nebula IC 4703. Dense columns of dust hide newborn stars. The nebula and the open cluster NGC 6611 together make up M16.'],
  27: ['В 1764 году Шарль Мессье увидел первую известную планетарную туманность. Название этого класса связано с тем, как круглое пятнышко выглядит в небольшой телескоп. «Хаббл» различает в оболочке Гантели отдельные узлы газа и пыли.', 'Charles Messier found the first known planetary nebula in 1764. The name comes from the round spot such objects can resemble in a small telescope. Hubble resolves individual knots of gas and dust in the Dumbbell’s shell.'],
  31: ['Млечный Путь мы видим изнутри, а у нашей крупной соседки можно проследить весь диск. Тёмные полосы на мозаике образует пыль, закрывающая свет звёзд. Вдоль внешнего края голубым светятся молодые звёзды.', 'We see the Milky Way from inside, but we can trace the disk of our large neighbor from outside. Dust blocks starlight along the dark lanes in this mosaic. Blue patches toward the outer edge reveal young populations of stars.'],
  33: ['По размеру в Местной группе эта спираль уступает Андромеде и Млечному Пути. Для мозаики центральной части «Хабблу» потребовалось 54 поля зрения. На ней различимы около 25 миллионов звёзд.', 'This spiral ranks third in the Local Group after Andromeda and the Milky Way. Hubble covered 54 fields to assemble this mosaic of its central region, resolving about 25 million stars.'],
  42: ['В ясную ночь под поясом Ориона можно разглядеть светлое пятнышко. Здесь рождаются звёзды. В центре туманности горячие звёзды Трапеции своим ультрафиолетовым излучением заставляют окружающий газ светиться.', 'On a clear night look for a hazy patch below Orion’s Belt. Stars are forming here. Ultraviolet radiation from the hot Trapezium stars at the center makes the surrounding gas glow.'],
  45: ['Яркая горстка звёзд скрывает богатство Плеяд. В скоплении больше тысячи звёзд. На снимке видна пыль около Меропы. Сама звезда за верхним правым краем кадра, а яркие лучи создаёт оптика телескопа.', 'The few bright stars that catch the eye are part of a cluster with more than a thousand members. This image shows dust near Merope, just outside the upper right corner. The bright rays come from the telescope optics.'],
  51: ['В рукавах Водоворота газ сжимается, и на фоне тёмных пылевых полос загораются молодые скопления. Такие хорошо очерченные рукава называют спиральным узором правильного типа. У края одного рукава видна галактика-компаньон.', 'As gas compresses in the Whirlpool’s arms, young clusters light up against dark dust lanes. Such sharply defined arms are known as a grand-design spiral pattern. Look for its companion galaxy at the tip of an arm.'],
  57: ['В созвездии Лиры примерно на полпути между Шелиаком и Сулафатом видна маленькая туманность. Светлое кольцо образует сброшенный умирающей звездой газ. Чтобы различить кольцо с Земли, нужен телескоп.', 'Look roughly halfway between Sheliak and Sulafat in Lyra. A dying star has shed a luminous shell of gas. A telescope reveals the ring shape that gives this planetary nebula its name.'],
  81: ['Иоганн Боде обнаружил эту спираль в 1774 году. В бинокль её можно увидеть вместе с M82. На мозаике хорошо видна разница между голубыми звёздами в рукавах и желтоватым центральным утолщением.', 'Johann Bode discovered this spiral in 1774. It shares a binocular field with M82. In this mosaic the blue stars of its arms stand out against the yellowish central bulge.'],
  87: ['У гигантской эллиптической галактики в скоплении Девы около 15 тысяч шаровых скоплений. Для сравнения, у Млечного Пути их около полутора сотен. Из окрестностей центральной чёрной дыры вырывается узкая струя плазмы.', 'This giant elliptical in Virgo has about 15,000 globular clusters compared with roughly 150 around the Milky Way. A narrow jet of plasma emerges from near its central black hole.'],
  104: ['С Земли диск Сомбреро виден почти с ребра. Поперёк светлого центрального утолщения тянется тёмное кольцо пыли. В этом кольце рождаются звёзды, а над диском и под ним распределены шаровые скопления.', 'We view the disk of the Sombrero almost edge-on. A dark dust ring cuts across the bright central bulge. Stars are forming in the ring, while globular clusters populate the space above and below the disk.'],
}

const alpha = 'https://science.nasa.gov/svs/alpha-centauri-stellar-system/'
const sirius = 'https://science.nasa.gov/missions/hubble/astronomers-use-hubble-to-weigh-dog-stars-companion/'
const starNotes: Record<number,[string,string,string]> = {
  71683: ['Более яркая из двух близких звёзд Альфы Центавра похожа на Солнце. Далеко от тесной пары обращается третий компонент, красный карлик Проксима.', 'The brighter member of Alpha Centauri’s close pair resembles the Sun. Proxima, a red dwarf, orbits much farther out as the third member.', alpha],
  71681: ['Вторая звезда пары Альфа Центавра холоднее своей соседки. В атласе обе звезды попадают на одну отметку, поскольку в каталоге они имеют общее расстояние.', 'The cooler member of the Alpha Centauri pair shares a distance estimate with its brighter neighbor. The two stars therefore occupy one position on the scale.', alpha],
  32349: ['У самой яркой звезды ночного неба есть тусклый спутник Сириус B. Разглядеть белый карлик мешает сияние главной звезды. «Хабблу» удалось получить его отдельный спектр.', 'The brightest star in the night sky has a faint companion, Sirius B. Glare from the primary makes this white dwarf difficult to see. Hubble isolated its spectrum.', sirius],
  [-118441]: ['Спутник Сириуса — горячий белый карлик. Его гравитация сдвигает спектральные линии к красному краю спектра. Измерив этот сдвиг, астрономы смогли оценить массу звезды.', 'Sirius’s companion is a hot white dwarf. Its gravity shifts spectral lines toward the red. Measuring this shift allowed astronomers to estimate its mass.', sirius],
  91262: ['Диск пыли вокруг Веги виден почти плашмя. «Хаббл» различает мелкие пылинки по рассеянному свету, а «Уэбб» регистрирует тепловое излучение более крупных частиц.', 'Vega’s disk of dust appears nearly face-on. Hubble traces tiny grains by the light they scatter, while Webb records heat radiated by larger particles.', 'https://science.nasa.gov/missions/hubble/nasas-hubble-webb-probe-surprisingly-smooth-disk-around-vega/'],
}

const structures: Record<string, string[]> = {
  GCl: ['Шаровое скопление. Гравитация связывает звёзды в плотный шар, где их концентрация возрастает к ядру.', 'A globular cluster. Gravity binds its stars into a dense sphere with stars packed most tightly around the core.'],
  OCl: ['Рассеянное скопление. Его звёзды родились из одного облака. Со временем гравитация соседей может рассеять группу.', 'An open cluster. Its stars formed from the same cloud. Gravitational encounters can gradually disperse the group.'],
  PN: ['Планетарная туманность. Горячее ядро умирающей звезды заставляет светиться сброшенную газовую оболочку.', 'A planetary nebula. The hot exposed core of a dying star lights up the shell of gas it expelled.'],
  SNR: ['Остаток сверхновой, которую наблюдали в 1054 году. В центре вращается пульсар, а нити выброшенного вещества продолжают разлетаться.', 'The remnant of a supernova seen in 1054. A pulsar spins at its center while filaments of ejected material continue to expand.'],
  '*Ass': ['Через просвет в межзвёздной пыли видна густая россыпь далёких звёзд диска Млечного Пути.', 'A gap in interstellar dust reveals a rich field of distant stars in the disk of the Milky Way.'],
  RfN: ['Отражательная туманность. Пылинки рассеивают голубой свет соседних звёзд.', 'A reflection nebula. Dust grains scatter the blue light of nearby stars.'],
  Neb: ['В этой области звездообразования излучение молодых звёзд подсвечивает газ, а холодная пыль вырисовывается на его фоне.', 'In this stellar nursery young stars light up the gas, tracing out silhouettes of cold dust.'],
  spiral: ['Спиральная галактика. В рукавах диска газ может сжиматься и давать начало молодым скоплениям.', 'A spiral galaxy. Gas can compress along the arms of the disk, giving rise to young star clusters.'],
  barred: ['Спиральная галактика с перемычкой. Вытянутая полоса звёзд может направлять газ к центру диска.', 'A barred spiral. An elongated bar of stars can channel gas toward the center of the disk.'],
  elliptical: ['Эллиптическая галактика. Звёзды движутся по орбитам с разной ориентацией, создавая плавное распределение света.', 'An elliptical galaxy. Stellar orbits point in many directions and produce a smooth distribution of light.'],
  lens: ['Линзовидная галактика. У неё есть диск и яркое центральное утолщение, но спиральные рукава почти не выражены.', 'A lenticular galaxy. Its disk surrounds a bright central bulge, with little sign of spiral structure.'],
  G: ['Галактика. Видимый контур показывает проекцию звёздной системы на небо. Слабые внешние части могут простираться дальше.', 'A galaxy. Its outline traces the projection of the stellar system on the sky. Fainter outer regions may extend farther.'],
}

export function morphology(code: string) {
  return code.startsWith('E') ? 'elliptical' : /^S(A|B|AB)?0/.test(code) ? 'lens' : code.startsWith('SB') ? 'barred' :
    code.startsWith('S') ? 'spiral' : 'G'
}

function deepBody(row: Deep, i: number): SolarObject {
  const [cat, m, ly, type, con, , , major, , , code, , , z] = row
  const au = ly ? ly * LY : comoving(z!)
  const id = m ? 'm' + m : cat.toLowerCase().replace(' ', '-')
  const kind: SolarKind = type === 'G' ? 'galaxy' : ['GCl','OCl','*Ass'].includes(type) ? 'starCluster' : 'nebula'
  const title = messierNames[m]?.[i] ?? (m ? 'M' + m : cat)
  const profile = observations[m] ?? structures[type === 'G' ? morphology(code) : type] ?? structures.Neb
  const sky = skyNames[con]?.[i]??con
  const size = major && figures[i]!.format(major / 60 * Math.PI / 180 * au / LY / (ly ? 1 : 1 + z!))
  const span = !size ? '' : i ? ' Its long axis spans roughly ' + size + ' light-years at this distance.'
    : ' При таком расстоянии видимая длинная ось соответствует примерно ' + size + ' св. лет.'
  return {
    id, title, kind, au, deep: row, marker: ly ? undefined : 'comoving', redshift: ly ? undefined : z!,
    rank: [1,13,31,33,42,45,51,81,87,104].includes(m) ? 1 : m ? 2 : 4,
    description: (profile?.[i]??'') + ' ' + (i ? 'Look toward ' + sky + ' for ' : 'В направлении созвездия ' + sky + ' объект обозначен как ') +
      (m ? 'M' + m + ' (' + cat + ')' : cat) + '.' + span,
    source: m ? 'https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-' + m + '/' : openNGC,
  }
}

// Prototype getters avoid allocating over 100,000 per-row closures at startup.
class CatalogStar implements SolarObject {
  readonly kind = 'star'
  get source() { return starNotes[this.star[0]]?.[2] ?? hyg }
  readonly id: string
  readonly title: string
  readonly rank: SolarObject['rank']
  readonly au: number
  readonly star: Star
  #i: number

  constructor(row: Star, i: number) {
    this.star = row
    this.#i = i
    const [hip, name, , , , pc, mag] = row
    this.id = hip < 0 ? 'hyg-' + -hip : 'hip-' + hip
    const local = name && !i && wikiTitles[this.id]?.[0].replace(/ \(.*\)$/, '')
    this.title = local || name || (hip>0?'HIP '+hip:'HYG '+-hip)
    this.au = pc * PC
    this.rank = name && (mag < 1.5 || pc < 2.5) ? 1 : name ? 2 : mag < 4 ? 3 : 4
  }

  get description() {
    const [, , con, , , pc, , absolute, spectral] = this.star
    const i = this.#i, n = figures[i]!, sky = skyNames[con]?.[i]??con
    const ratio = n.format(10 ** ((4.83 - absolute) * .4))
    const type = spectral.replace(/\.{2,}$/, '')
    const intro = starNotes[this.star[0]]?.[i]
    return (intro ? intro + ' ' : '') + (i ? this.title + ' lies ' + n.format(pc) + ' parsecs away toward ' + sky + '. Its spectral class is ' + type +
      '. At a standard distance of 10 parsecs its magnitude would be ' + n.format(absolute) + ', corresponding to about ' + ratio + ' times the Sun’s visual luminosity.'
      : this.title + ' находится в направлении созвездия ' + sky + ' на расстоянии ' + n.format(pc) + ' пк. Спектральный класс ' + type +
      '. С расстояния 10 пк видимая звёздная величина составила бы ' + n.format(absolute) + '. Светимость в видимом диапазоне — около ' + ratio + ' солнечной.')
  }
}

class CatalogMinor implements SolarObject {
  readonly kind = 'asteroid'
  readonly rank = 4
  readonly id: string
  readonly title: string
  readonly au: number
  readonly minor: Minor
  readonly eccentricity: number
  readonly radiusKm?: number
  readonly periodDays: number
  #i: number

  constructor(row: Minor, i: number) {
    this.#i = i
    this.minor = row
    const [no, name, , au, e, , period, diameter] = row
    this.id = 'mp-' + no
    this.title = !i && wikiTitles[this.id]?.[0] || '(' + no + ')' + (name ? ' ' + name : '')
    this.au = au
    this.eccentricity = e
    this.periodDays = period
    if (diameter) this.radiusKm = diameter / 2
  }

  get source() { return 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=' + this.minor[0] }

  get description() {
    const [, , family, au, e] = this.minor
    const i = this.#i, fmt = figures[i]!
    const min = fmt.format(au * (1 - e)), max = fmt.format(au * (1 + e))
    const ratio = fmt.format(((1 + e) / (1 - e)) ** 2)
    return (populations[family]?.[i]??family) + ' (' + family + '). ' + (i
      ? 'Over one revolution its distance from the Sun ranges from ' + min + ' to ' + max + ' AU. At perihelion it receives about ' + ratio + ' times as much sunlight per unit area as at aphelion.'
      : 'За оборот расстояние от Солнца меняется от ' + min + ' до ' + max + ' а.е. Отношение потоков солнечного света в перигелии и афелии составляет примерно ' + ratio + '.')
  }
}

export function additionalBodies(lang: Language): SolarObject[] {
  if (!ready('distances')) return []
  const starRows = indexRows<Star>('stars')
  const minorRows = indexRows<Minor>('asteroids')
  const deepRows = indexRows<Deep>('deep')
  const i = lang === 'ru' ? 0 : 1
  return [...landmarks(lang), ...exoplanets(lang), ...deepRows.map(row => deepBody(row,i)),
    ...starRows.map(row => new CatalogStar(row,i)), ...minorRows.map(row => new CatalogMinor(row,i))]
}
