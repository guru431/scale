import { moonOrbits } from './moons'
import { elements } from '../orbits'
import type { Star, Minor, Deep } from './universe'

export const probeEpoch = '2026-12-29 00:00'

export type SolarKind = 'star' | 'planet' | 'dwarf' | 'moon' | 'asteroid' | 'comet' | 'region' | 'probe'
  | 'nebula' | 'starCluster' | 'galaxy' | 'group' | 'cluster' | 'filament' | 'void' | 'cosmos' | 'quasar' | 'blackHole' | 'exoplanet'

export interface SolarObject {
  id: string
  title: string
  kind: SolarKind
  /** Большая полуось или положение отметки. Для областей — начало интервала. */
  au: number
  toAu?: number
  /** Привязка локальной шкалы спутников и колец. Остальные расстояния от Солнца. */
  parent?: string
  radiusKm?: number
  periodDays?: number
  hostAxis?: number
  eccentricity?: number
  discoveryYear?: number
  horizons?: number
  circular?: string
  relative?: boolean
  star?: Star
  minor?: Minor
  deep?: Deep
  redshift?: number
  marker?: 'structure' | 'comoving'
  description: string
  source: string
  rank: 1 | 2 | 3 | 4
}

const AU_KM = 149_597_870.7
const nasa = 'https://science.nasa.gov/'
const rings = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/'
const kuiper = nasa + 'solar-system/kuiper-belt/facts/'
const voyager = nasa + 'mission/voyager/interstellar-mission/'

const majorBodies: SolarObject[] = [
  {
    id: 'sun', title: 'Солнце', kind: 'star', rank: 1, au: 0, radiusKm: 695700,
    description: 'На Солнце приходится около 99,8 % массы всей системы. В его ядре водород превращается в гелий, а с поверхности непрерывно уходит в космос поток заряженных частиц — солнечный ветер.',
    source: nasa + 'sun/facts/',
  },
  {
    id: 'mercury', title: 'Меркурий', kind: 'planet', rank: 1, au: 0.387099, radiusKm: 2439.4, periodDays: 87.969,
    description: 'За два оборота вокруг Солнца Меркурий успевает трижды повернуться вокруг своей оси. От одного восхода до другого здесь проходит 176 земных суток. В вечной тени полярных кратеров сохранился водяной лёд.',
    source: nasa + 'mercury/facts/',
  },
  {
    id: 'venus', title: 'Венера', kind: 'planet', rank: 1, au: 0.723336, radiusKm: 6051.8, periodDays: 224.701,
    description: 'Венера почти равна Земле по размеру. Под облаками серной кислоты плотная углекислая атмосфера удерживает тепло так хорошо, что на поверхности плавится свинец. Вращение вокруг оси занимает дольше местного года.',
    source: nasa + 'venus/venus-facts/',
  },
  {
    id: 'earth', title: 'Земля', kind: 'planet', rank: 1, au: 1, radiusKm: 6371, periodDays: 365.256,
    description: 'От Солнца до Земли свет идёт примерно 8 минут 19 секунд. Именно размер земной орбиты стал основой астрономической единицы. Океаны покрывают около 71 % поверхности нашей планеты.',
    source: nasa + 'earth/facts/',
  },
  {
    id: 'mars', title: 'Марс', kind: 'planet', rank: 1, au: 1.52371, radiusKm: 3389.5, periodDays: 686.98,
    description: 'Оксиды железа придают марсианской пыли рыжий цвет. Древние русла и речные дельты хранят следы жидкой воды. По склонам вулкана Олимп можно было бы подняться на высоту более 20 километров.',
    source: nasa + 'mars/facts/',
  },
  {
    id: 'jupiter', title: 'Юпитер', kind: 'planet', rank: 1, au: 5.20289, radiusKm: 69911, periodDays: 4332.82,
    description: 'Юпитер массивнее всех остальных планет вместе взятых. Гигант делает оборот вокруг оси меньше чем за десять часов. В его полосатой атмосфере уже столетиями бушует вихрь — Большое Красное Пятно.',
    source: nasa + 'jupiter/jupiter-facts/',
  },
  {
    id: 'saturn', title: 'Сатурн', kind: 'planet', rank: 1, au: 9.53668, radiusKm: 58232, periodDays: 10755.7,
    description: 'Широкие кольца Сатурна состоят из бесчисленных частиц льда с примесью пыли и камня. Каждая движется по своей орбите. У северного полюса планеты ветер очерчивает почти правильный шестиугольник.',
    source: nasa + 'saturn/facts/',
  },
  {
    id: 'uranus', title: 'Уран', kind: 'planet', rank: 1, au: 19.1892, radiusKm: 25362, periodDays: 30687.15,
    description: 'Ось вращения наклонена почти на 98°, поэтому Уран словно катится по орбите на боку. У каждого полюса полярный день сменяется ночью примерно через 42 земных года. Метан в атмосфере поглощает красный свет.',
    source: nasa + 'uranus/facts/',
  },
  {
    id: 'neptune', title: 'Нептун', kind: 'planet', rank: 1, au: 30.0699, radiusKm: 24622, periodDays: 60190,
    description: 'От Солнца до самой далёкой планеты свет добирается более четырёх часов. В разреженных верхних слоях атмосферы Нептуна ветры разгоняются до двух тысяч километров в час.',
    source: nasa + 'neptune/neptune-facts/',
  },
  {
    id: 'proxima', title: 'Проксима Центавра', kind: 'star', rank: 1, au: 268500,
    description: 'Ближайшая к Солнцу звезда за пределами нашей системы. Даже свету нужно около 4,25 года, чтобы преодолеть расстояние между нами и этим красным карликом в системе Альфы Центавра.',
    source: nasa + 'mission/voyager/voyager-1/voyager-1-what-is-a-light-day/',
  },
]

const regions: SolarObject[] = [
  {
    id: 'habitable-zone', title: 'Зона обитаемости', kind: 'region', rank: 3, au: 0.9, toAu: 1.5,
    description: 'Здесь при подходящем давлении и составе атмосферы на поверхности каменистой планеты может сохраняться жидкая вода. Границы зависят от климатической модели и меняются вместе со светимостью Солнца.',
    source: nasa + 'universe/glossary/',
  },
  {
    id: 'asteroid-belt', title: 'Пояс астероидов', kind: 'region', rank: 1, au: 2.1, toAu: 3.3,
    description: 'В главном поясе между Марсом и Юпитером движутся Церера, Веста и множество меньших тел. Под действием притяжения Юпитера в распределении орбит появились промежутки — щели Кирквуда.',
    source: 'https://www.esa.int/pt/media/small-objects-in-the-solar-system',
  },
  {
    id: 'trojans', title: 'Троянцы Юпитера', kind: 'region', rank: 3, au: 4.6, toAu: 5.5,
    description: 'Два роя астероидов следуют за Юпитером и опережают его в окрестностях точек Лагранжа L₅ и L₄. Полоса показывает диапазон больших полуосей для класса TJN в каталоге JPL. В реальности рои занимают только части орбиты.',
    source: 'https://ssd-api.jpl.nasa.gov/doc/sbdb_filter.html',
  },
  {
    id: 'kuiper-belt', title: 'Пояс Койпера', kind: 'region', rank: 1, au: 30, toAu: 50,
    description: 'За орбитой Нептуна лежит широкий пояс ледяных миров. Сохранившееся в них вещество помогает понять, как росли планеты. Аппарат «Новые горизонты» изучил здесь Плутон и Аррокот.',
    source: kuiper,
  },
  {
    id: 'scattered-disk', title: 'Рассеянный диск', kind: 'region', rank: 3, au: 50, toAu: 1000,
    description: 'Внешняя часть пояса Койпера перекрывается с популяцией тел на сильно вытянутых и наклонённых орбитах. Сближения с Нептуном могли изменить их траектории. Дальние точки некоторых орбит лежат даже за условным краем этой полосы.',
    source: kuiper,
  },
  {
    id: 'termination-shock', title: 'Граница ударной волны', kind: 'region', rank: 2, au: 84, toAu: 94,
    description: 'Здесь сверхзвуковой солнечный ветер резко замедляется. «Вояджер-1» пересёк эту подвижную границу в 2004 году на расстоянии 94 а.е., а «Вояджер-2» в другом направлении в 2007 году на 84 а.е.',
    source: voyager,
  },
  {
    id: 'heliosheath', title: 'Гелиосферная мантия', kind: 'region', rank: 3, au: 94, toAu: 121.6,
    description: 'Во внешнем слое гелиосферы поток солнечной плазмы нагревается и отклоняется под давлением межзвёздной среды. Показан участок, который прошёл «Вояджер-1» между ударной волной и гелиопаузой.',
    source: voyager,
  },
  {
    id: 'heliopause', title: 'Гелиопауза', kind: 'region', rank: 1, au: 119, toAu: 122,
    description: 'Здесь солнечная плазма уступает место межзвёздной. Полоса соединяет округлённые расстояния двух пересечений «Вояджерами» в 2012 и 2018 годах. Положение границы меняется со временем и зависит от направления.',
    source: voyager,
  },
  {
    id: 'oort-cloud', title: 'Облако Оорта', kind: 'region', rank: 1, au: 5000, toAu: 100000,
    description: 'Предполагаемая сферическая оболочка из множества ледяных тел. О её существовании судят по орбитам долгопериодических комет. Края известны лишь приблизительно. Свет может добираться до внешней части дольше полутора лет.',
    source: nasa + 'solar-system/oort-cloud/facts/',
  },
  {
    id: 'hill-sphere', title: 'Область Хилла Солнца', kind: 'region', rank: 1, au: 149000, toAu: 289000,
    description: 'На таком удалении приливные силы Галактики соперничают с притяжением Солнца. В модели Вераса и Эванса предельная поверхность похожа на вытянутый эллипсоид. Полоса показывает длины его кратчайшей и самой длинной полуосей в разных направлениях.',
    source: 'https://doi.org/10.1093/mnras/sts647',
  },
]

const planetaryRings: SolarObject[] = [
  {
    id: 'jupiter-rings', title: 'Кольца Юпитера', kind: 'region', parent: 'jupiter', rank: 2,
    au: 89400 / AU_KM, toAu: 280000 / AU_KM,
    description: 'Внутреннее гало и узкое главное кольцо окружены тонкой пылевой вуалью. Удары метеороидов о малые луны Амальтею и Фиву пополняют её частицами.',
    source: rings + 'jupringfact.html',
  },
  {
    id: 'saturn-ring-d', title: 'Кольцо D', kind: 'region', parent: 'saturn', rank: 3,
    au: 66900 / AU_KM, toAu: 74510 / AU_KM,
    description: 'Самое близкое к облакам Сатурна кольцо очень разрежено. Между ним и атмосферой в конце миссии прошёл аппарат «Кассини».',
    source: rings + 'satringfact.html',
  },
  {
    id: 'saturn-ring-c', title: 'Кольцо C', kind: 'region', parent: 'saturn', rank: 3,
    au: 74658 / AU_KM, toAu: 91975 / AU_KM,
    description: 'Полупрозрачную внутреннюю полосу основных колец называют креповым кольцом. Внутри видны тонкие кольца и узкие щели, в том числе щель Максвелла.',
    source: rings + 'satringfact.html',
  },
  {
    id: 'saturn-ring-b', title: 'Кольцо B', kind: 'region', parent: 'saturn', rank: 1,
    au: 91975 / AU_KM, toAu: 117507 / AU_KM,
    description: 'Самая яркая и плотная часть главных колец Сатурна. На её внешней границе частицы совершают примерно два оборота за один оборот Мимаса.',
    source: rings + 'satringfact.html',
  },
  {
    id: 'cassini-division', title: 'Деление Кассини', kind: 'region', parent: 'saturn', rank: 2,
    au: 117507 / AU_KM, toAu: 122340 / AU_KM,
    description: 'Тёмный промежуток между кольцами B и A шириной около 4 800 километров. При ближайшем рассмотрении в нём обнаруживаются собственные кольца и щели.',
    source: rings + 'satringfact.html',
  },
  {
    id: 'saturn-ring-a', title: 'Кольцо A', kind: 'region', parent: 'saturn', rank: 2,
    au: 122340 / AU_KM, toAu: 136780 / AU_KM,
    description: 'Внешнее из трёх главных колец. Внутри него Пан и Дафнис расчищают себе дорогу среди льдин, поддерживая щели Энке и Килера.',
    source: rings + 'satringfact.html',
  },
  {
    id: 'saturn-ring-f', title: 'Кольцо F', kind: 'region', parent: 'saturn', rank: 2,
    au: 139826 / AU_KM, toAu: 140612 / AU_KM,
    description: 'На внешней границе главной системы колец тянется неровная ледяная нить. При каждом сближении Прометея с кольцом его притяжение вытягивает из нити новые пряди.',
    source: 'https://pds-rings.seti.org/saturn/saturn_rings_table.html',
  },
  {
    id: 'saturn-ring-g', title: 'Кольцо G', kind: 'region', parent: 'saturn', rank: 3,
    au: 166000 / AU_KM, toAu: 173000 / AU_KM,
    description: 'В яркой дуге этого тусклого пылевого кольца движется крошечный спутник Эгеон. Удары микрометеороидов выбивают из местных тел новую пыль.',
    source: rings + 'satringfact.html',
  },
  {
    id: 'saturn-ring-e', title: 'Кольцо E', kind: 'region', parent: 'saturn', rank: 2,
    au: 180000 / AU_KM, toAu: 480000 / AU_KM,
    description: 'Огромная разреженная полоса пересекает орбиты нескольких спутников. Её питают струи мельчайших льдинок, бьющие из разломов у южного полюса Энцелада. Края размыты.',
    source: rings + 'satringfact.html',
  },
  {
    id: 'phoebe-ring', title: 'Кольцо Фебы', kind: 'region', parent: 'saturn', rank: 3,
    au: 6033000 / AU_KM, toAu: 16289100 / AU_KM,
    description: 'Гигантское кольцо заметили в инфракрасном свете. Его едва различимую пыль, вероятно, выбивают удары мелких тел о поверхность далёкой Фебы.',
    source: 'https://www.nature.com/articles/nature14476',
  },
  {
    id: 'uranus-rings', title: 'Кольца Урана', kind: 'region', parent: 'uranus', rank: 2,
    au: 41837 / AU_KM, toAu: 97700 / AU_KM,
    description: 'Показан промежуток от узкого кольца 6 до центра внешнего пылевого кольца μ. Яркое кольцо ε находится между двумя малыми лунами — Корделией и Офелией.',
    source: rings + 'uranringfact.html',
  },
  {
    id: 'neptune-rings', title: 'Кольца Нептуна', kind: 'region', parent: 'neptune', rank: 2,
    au: 41900 / AU_KM, toAu: 62933 / AU_KM,
    description: 'Показано расстояние от кольца Галле до кольца Адамса. В последнем частицы собираются в отдельные яркие дуги. Рядом с ними по орбите движется Галатея.',
    source: rings + 'nepringfact.html',
  },
  {
    id: 'chariklo-rings', title: 'Кольца Харикло', kind: 'region', parent: 'chariklo', rank: 2,
    au: 391 / AU_KM, toAu: 405 / AU_KM,
    description: 'При прохождении Харикло перед далёкой звездой её блеск дважды ослаб до покрытия и ещё дважды после. Так обнаружили два узких кольца. Отмечены их средние радиусы.',
    source: 'https://arxiv.org/abs/1409.7259',
  },
  {
    id: 'haumea-ring', title: 'Кольцо Хаумеа', kind: 'region', parent: 'haumea', rank: 2,
    au: 2252 / AU_KM, toAu: 2322 / AU_KM,
    description: 'За один оборот частиц тонкого кольца Хаумеа примерно трижды поворачивается вокруг оси. Кольцо шириной около 70 километров лежит в плоскости экватора карликовой планеты.',
    source: 'https://www.nature.com/articles/nature24051',
  },
  {
    id: 'quaoar-rings', title: 'Кольца Квавара', kind: 'region', parent: 'quaoar', rank: 2,
    au: 2520 / AU_KM, toAu: 4057 / AU_KM,
    description: 'Показаны средние радиусы двух колец. Внешнее кольцо удивило астрономов своим удалением от Квавара. На таком расстоянии от небольшого мира частицы могли бы собраться в спутник.',
    source: 'https://arxiv.org/abs/2304.09237',
  },
]

const probes: SolarObject[] = [
  {
    id: 'new-horizons', horizons: -98, title: 'Новые горизонты', kind: 'probe', rank: 2, au: 66.41,
    description: 'В 2015 году зонд впервые показал вблизи ледяные горы Плутона. Спустя три с половиной года он сфотографировал Аррокот в поясе Койпера. Расчётное расстояние на 29 декабря 2026 года.',
    source: nasa + 'mission/new-horizons/',
  },
  {
    id: 'pioneer-11', horizons: -24, title: 'Пионер-11', kind: 'probe', rank: 3, au: 118.52,
    description: 'Первый аппарат, пролетевший рядом с Сатурном. Его снимки открыли тонкое кольцо F за краем главных колец. Связь прервалась в 1995 году. Расчётное расстояние на 29 декабря 2026 года.',
    source: nasa + 'mission/pioneer-11/',
  },
  {
    id: 'pioneer-10', horizons: -23, title: 'Пионер-10', kind: 'probe', rank: 3, au: 142.54,
    description: 'В 1973 году этот аппарат первым достиг Юпитера. На его борту осталась металлическая пластинка с изображением людей и картой ближайших пульсаров. Расчётное расстояние на 29 декабря 2026 года.',
    source: nasa + 'mission/pioneer-10/',
  },
  {
    id: 'voyager-2', horizons: -32, title: 'Вояджер-2', kind: 'probe', rank: 2, au: 144.86,
    description: 'Единственный аппарат, посетивший все четыре планеты-гиганта. В 2018 году он пересёк гелиопаузу и начал измерять свойства межзвёздной плазмы. Расчётное расстояние на 29 декабря 2026 года.',
    source: voyager,
  },
  {
    id: 'voyager-1', horizons: -31, title: 'Вояджер-1', kind: 'probe', rank: 1, au: 172.78,
    description: 'Самый далёкий рукотворный объект. В 2012 году он первым пересёк гелиопаузу. На показанном расстоянии сигналу от Солнца до зонда нужны почти сутки. Расчёт на 29 декабря 2026 года.',
    source: voyager,
  },
]

const sbdb = 'https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr='
// Rounded JPL SBDB eccentricities for Ceres, Pluto, Haumea, Makemake and Eris
// https://ssd-api.jpl.nasa.gov/doc/sbdb.html (1, 134340, 136108, 136472, 136199)
const minorBodies: SolarObject[] = [
  {
    id: 'ceres', eccentricity: 0.0797, title: 'Церера', kind: 'dwarf', rank: 2,
    au: 2.76555, radiusKm: 469.7, periodDays: 1679.85,
    description: 'Церера — крупнейшее тело в главном поясе астероидов и единственная карликовая планета внутри орбиты Нептуна. Белые пятна в кратере Оккатор оказались отложениями солей.',
    source: nasa + 'dwarf-planets/ceres/',
  },
  {
    id: 'pluto', eccentricity: 0.252, title: 'Плутон', kind: 'dwarf', rank: 1,
    au: 39.5886, radiusKm: 1188.3, periodDays: 90981.7,
    description: 'В центре светлого «сердца» Плутона медленно течёт ледник из азота. За три оборота Нептуна Плутон обходит Солнце дважды. Этот ритм помогает двум мирам избегать тесных сближений.',
    source: nasa + 'dwarf-planets/pluto/facts/',
  },
  {
    id: 'haumea', eccentricity: 0.194, title: 'Хаумеа', kind: 'dwarf', rank: 2,
    au: 43.0603, radiusKm: 798, periodDays: 103208,
    description: 'Из-за быстрого вращения Хаумеа напоминает вытянутый мяч. Сутки длятся чуть меньше четырёх часов. Вокруг неё движутся две луны и узкое кольцо.',
    source: nasa + 'dwarf-planets/haumea/',
  },
  {
    id: 'makemake', eccentricity: 0.159, title: 'Макемаке', kind: 'dwarf', rank: 2,
    au: 45.5709, radiusKm: 714, periodDays: 112365,
    description: 'На холодной поверхности этой яркой карликовой планеты есть замёрзший метан. В блеске Макемаке долго скрывался крошечный тёмный спутник MK 2.',
    source: nasa + 'dwarf-planets/makemake/',
  },
  {
    id: 'eris', eccentricity: 0.438, title: 'Эрида', kind: 'dwarf', rank: 2,
    au: 67.9339, radiusKm: 1163, periodDays: 204517,
    description: 'Эрида немного меньше Плутона, хотя превосходит его по массе. Открытие столь крупного мира помогло начать дискуссию, после которой в 2006 году появилась категория карликовых планет.',
    source: nasa + 'dwarf-planets/eris/',
  },
  {
    id: '2021-ph27', title: '2021 PH27', kind: 'asteroid', rank: 4, au: 0.461763, periodDays: 114.611,
    description: 'В перигелии этот астероид подходит к Солнцу примерно на 20 миллионов километров. Он успевает сделать свыше трёх оборотов вокруг звезды за один земной год.',
    source: sbdb + '2021%20PH27',
  },
  {
    id: 'aylochaxnim', title: '2020 AV2', kind: 'asteroid', rank: 4, au: 0.555291, periodDays: 151.14,
    description: 'Астероид (594913) ’Ayló’chaxnim стал первым известным телом такого рода, чья орбита целиком лежит внутри орбиты Венеры. С Земли его удаётся увидеть лишь в сумерках.',
    source: sbdb + '594913',
  },
  {
    id: 'apophis', title: 'Апофис', kind: 'asteroid', rank: 3,
    au: 0.922359, radiusKm: 0.17, periodDays: 323.555,
    description: 'Околоземный астероид на вытянутой орбите. В среднем он ближе к Солнцу, чем Земля, но в самой далёкой точке уходит за её орбиту.',
    source: sbdb + '99942',
  },
  {
    id: 'aten', title: 'Атон', kind: 'asteroid', rank: 4,
    au: 0.966967, radiusKm: 0.55, periodDays: 347.309,
    description: 'По имени этого тела называют целую группу астероидов. Их большие полуоси меньше одной астрономической единицы, а в дальней точке они достигают окрестностей орбиты Земли.',
    source: sbdb + '2062',
  },
  {
    id: 'icarus', title: 'Икар', kind: 'asteroid', rank: 4,
    au: 1.07799, radiusKm: 0.5, periodDays: 408.811,
    description: 'Во время каждого оборота вокруг Солнца Икар подходит к нему ближе Меркурия, а затем удаляется почти на две астрономические единицы.',
    source: sbdb + '1566',
  },
  {
    id: 'bennu', title: 'Бенну', kind: 'asteroid', rank: 3,
    au: 1.12639, radiusKm: 0.2422, periodDays: 436.649,
    description: 'В 2020 году зонд OSIRIS-REx на несколько секунд коснулся рыхлой поверхности Бенну и собрал образцы грунта. В 2023 году капсула с ними вернулась на Землю.',
    source: sbdb + '101955',
  },
  {
    id: 'ryugu', title: 'Рюгу', kind: 'asteroid', rank: 3,
    au: 1.19092, radiusKm: 0.448, periodDays: 474.703,
    description: 'Рыхлый астероид похож на волчок. Аппарат «Хаябуса-2» собрал образцы в двух местах, включая окрестности искусственно созданного кратера.',
    source: sbdb + '162173',
  },
  {
    id: 'phaethon', title: 'Фаэтон', kind: 'asteroid', rank: 3,
    au: 1.27146, radiusKm: 3.125, periodDays: 523.667,
    description: 'Фаэтон подходит к Солнцу ближе Меркурия. Частицы, движущиеся вдоль его орбиты, каждый декабрь вспыхивают в земной атмосфере метеорами потока Геминид.',
    source: sbdb + '3200',
  },
  {
    id: 'itokawa', title: 'Итокава', kind: 'asteroid', rank: 3,
    au: 1.32405, radiusKm: 0.165, periodDays: 556.488,
    description: 'Японский зонд «Хаябуса» нашёл на поверхности вытянутого астероида валуны и гладкие участки мелкого щебня. В 2010 году на Землю впервые доставили частицы астероида.',
    source: sbdb + '25143',
  },
  {
    id: 'eros', title: 'Эрос', kind: 'asteroid', rank: 3,
    au: 1.45824, radiusKm: 8.42, periodDays: 643.196,
    description: 'Первый астероид, на орбиту вокруг которого вышел космический аппарат. В конце миссии NEAR Shoemaker совершил посадку на его каменистую поверхность.',
    source: sbdb + '433',
  },
  {
    id: 'apollo', title: 'Аполлон', kind: 'asteroid', rank: 4,
    au: 1.47072, radiusKm: 0.75, periodDays: 651.465,
    description: 'Родоначальник класса аполлонов. Большая полуось их орбит превышает земную, а в перигелии они подходят к Солнцу ближе, чем Земля в афелии.',
    source: sbdb + '1862',
  },
  {
    id: 'didymos', title: 'Дидим', kind: 'asteroid', rank: 3,
    au: 1.64271, radiusKm: 0.39, periodDays: 769.024,
    description: 'Вокруг Дидима всего в километре от его центра движется маленький спутник Диморф. В этой двойной системе впервые проверили способ изменить орбиту астероида ударом космического аппарата.',
    source: sbdb + '65803',
  },
  {
    id: 'flora', title: 'Флора', kind: 'asteroid', rank: 4,
    au: 2.20156, radiusKm: 73.75, periodDays: 1193.15,
    description: 'Внутренняя часть главного пояса. Имя Флоры носит обширное семейство малых тел на сходных орбитах.',
    source: sbdb + '8',
  },
  {
    id: 'gaspra', title: 'Гаспра', kind: 'asteroid', rank: 4,
    au: 2.20998, radiusKm: 6.1, periodDays: 1200,
    description: 'В 1991 году «Галилео» пролетел мимо Гаспры по дороге к Юпитеру. Впервые удалось увидеть астероид крупным планом.',
    source: sbdb + '951',
  },
  {
    id: 'vesta', title: 'Веста', kind: 'asteroid', rank: 2,
    au: 2.36137, radiusKm: 261.4, periodDays: 1325.39,
    description: 'На южном полюсе Весты удар оставил огромную впадину Реясильвия. Часть выброшенных с Весты пород добралась до Земли в виде метеоритов.',
    source: sbdb + '4',
  },
  {
    id: 'iris', title: 'Ирида', kind: 'asteroid', rank: 4,
    au: 2.38575, radiusKm: 99.92, periodDays: 1345.97,
    description: 'Один из первых десяти открытых астероидов. Ирида обращается по внутренней части главного пояса и временами хорошо видна в бинокль.',
    source: sbdb + '7',
  },
  {
    id: 'metis-9', title: 'Метида (9)', kind: 'asteroid', rank: 4,
    au: 2.38657, radiusKm: 95, periodDays: 1346.66,
    description: 'Такое же имя носит одна из ближайших к Юпитеру лун. Сам астероид движется во внутренней части главного пояса, примерно вдвое ближе к Солнцу, чем Юпитер.',
    source: sbdb + '9',
  },
  {
    id: 'hebe', title: 'Геба', kind: 'asteroid', rank: 4,
    au: 2.42566, radiusKm: 92.59, periodDays: 1379.89,
    description: 'На пути вокруг Солнца Геба то заходит за внутреннюю границу главного пояса, то удаляется почти на три астрономические единицы.',
    source: sbdb + '6',
  },
  {
    id: 'toutatis', title: 'Таутатис', kind: 'asteroid', rank: 4,
    au: 2.54305, radiusKm: 2.7, periodDays: 1481.26,
    description: 'Вытянутая форма и сложное вращение делают этот астероид похожим на кувыркающуюся гантель. В 2012 году его сфотографировал китайский зонд «Чанъэ-2».',
    source: sbdb + '4179',
  },
  {
    id: 'astraea', title: 'Астрея', kind: 'asteroid', rank: 4,
    au: 2.57681, radiusKm: 53.35, periodDays: 1510.85,
    description: 'Открытие Астреи в 1845 году завершило почти сорокалетний перерыв после обнаружения первых четырёх тел главного пояса.',
    source: sbdb + '5',
  },
  {
    id: 'eunomia', title: 'Эвномия', kind: 'asteroid', rank: 4,
    au: 2.64196, radiusKm: 115.8, periodDays: 1568.51,
    description: 'Крупный астероид в средней части главного пояса. Множество меньших тел со схожими орбитами составляют семейство Эвномии.',
    source: sbdb + '15',
  },
  {
    id: 'mathilde', title: 'Матильда', kind: 'asteroid', rank: 4,
    au: 2.6469, radiusKm: 26.4, periodDays: 1572.91,
    description: 'В 1997 году аппарат NEAR обнаружил на поверхности Матильды сразу несколько кратеров, диаметр которых сопоставим с размером самого астероида.',
    source: sbdb + '253',
  },
  {
    id: 'juno', title: 'Юнона', kind: 'asteroid', rank: 3,
    au: 2.67099, radiusKm: 123.3, periodDays: 1594.43,
    description: 'Третий по порядку открытия астероид. За один оборот Юнона успевает побывать и у внутренней границы главного пояса, и у его внешнего края.',
    source: sbdb + '3',
  },
  {
    id: 'bamberga', title: 'Бамберга', kind: 'asteroid', rank: 4,
    au: 2.68256, radiusKm: 110.3, periodDays: 1604.81,
    description: 'Путь Бамберги сильно вытянут. В ближней точке её расстояние от Солнца примерно вдвое меньше, чем в дальней.',
    source: sbdb + '324',
  },
  {
    id: 'eugenia', title: 'Евгения', kind: 'asteroid', rank: 4,
    au: 2.72328, radiusKm: 101.2, periodDays: 1641.49,
    description: 'У этой малой планеты есть две луны. Внешняя носит имя Маленький Принц. Внутреннюю, почти вдвое более близкую, обозначают S/2004 (45) 1.',
    source: sbdb + '45',
  },
  {
    id: 'pallas', title: 'Паллада', kind: 'asteroid', rank: 2,
    au: 2.76956, radiusKm: 256.5, periodDays: 1683.5,
    description: 'Открытая в 1802 году Паллада сравнима по размеру с Вестой. Её орбита наклонена примерно на 35° к плоскости движения Земли.',
    source: sbdb + '2',
  },
  {
    id: 'herculina', title: 'Геркулина', kind: 'asteroid', rank: 4,
    au: 2.76956, radiusKm: 83.9, periodDays: 1683.51,
    description: 'Большая полуось орбиты этой малой планеты почти совпадает с большой полуосью Паллады. Поэтому и оборот вокруг Солнца у них занимает почти одинаковое время.',
    source: sbdb + '532',
  },
  {
    id: 'kleopatra', title: 'Клеопатра', kind: 'asteroid', rank: 3,
    au: 2.79527, radiusKm: 61, periodDays: 1707,
    description: 'Вытянутая Клеопатра с двумя утолщениями на концах напоминает кость. Вокруг неё обращаются две небольшие луны.',
    source: sbdb + '216',
  },
  {
    id: 'ida', title: 'Ида', kind: 'asteroid', rank: 3,
    au: 2.86335, radiusKm: 16, periodDays: 1769.74,
    description: 'На снимках Иды, сделанных аппаратом «Галилео» в 1993 году, астрономы заметили Дактиль. Так впервые удалось увидеть собственный спутник астероида.',
    source: sbdb + '243',
  },
  {
    id: 'psyche', title: 'Психея', kind: 'asteroid', rank: 3,
    au: 2.92572, radiusKm: 111, periodDays: 1827.88,
    description: 'Радарные наблюдения указывают на большое количество металла. Миссия NASA Psyche должна помочь понять, как образовался этот необычный мир.',
    source: sbdb + '16',
  },
  {
    id: 'europa-52', title: 'Европа (52)', kind: 'asteroid', rank: 4,
    au: 3.09414, radiusKm: 152, periodDays: 1987.96,
    description: 'Один из крупнейших астероидов внешней части главного пояса. Номер 52 отличает его от одноимённого ледяного спутника Юпитера.',
    source: sbdb + '52',
  },
  {
    id: 'antiope', title: 'Антиопа', kind: 'asteroid', rank: 4,
    au: 3.14066, radiusKm: 57.99, periodDays: 2032.96,
    description: 'Здесь на одной отметке скрываются два почти одинаковых по размеру тела. Они обращаются вокруг общего центра масс менее чем за земные сутки.',
    source: sbdb + '90',
  },
  {
    id: 'themis', title: 'Фемида', kind: 'asteroid', rank: 4,
    au: 3.144, radiusKm: 99, periodDays: 2036.21,
    description: 'Орбита Фемиды проходит во внешней области главного пояса. В спектре отражённого света учёные нашли признаки водяного льда.',
    source: sbdb + '24',
  },
  {
    id: 'hygiea', title: 'Гигея', kind: 'asteroid', rank: 3,
    au: 3.15097, radiusKm: 203.6, periodDays: 2042.99,
    description: 'Четвёртое по размеру тело главного пояса после Цереры, Весты и Паллады. Наблюдения на Очень Большом Телескопе показали его удивительно округлую форму.',
    source: sbdb + '10',
  },
  {
    id: 'davida', title: 'Давида', kind: 'asteroid', rank: 4,
    au: 3.16179, radiusKm: 135.2, periodDays: 2053.52,
    description: 'Крупный астероид во внешней части главного пояса. Его большая полуось почти совпадает с большой полуосью Евфросины.',
    source: sbdb + '511',
  },
  {
    id: 'euphrosyne', title: 'Евфросина', kind: 'asteroid', rank: 4,
    au: 3.1619, radiusKm: 133.5, periodDays: 2053.62,
    description: 'На вытянутой орбите Евфросина удаляется от Солнца почти на четыре астрономические единицы. Вокруг неё движется небольшая луна.',
    source: sbdb + '31',
  },
  {
    id: 'cybele', title: 'Кибела', kind: 'asteroid', rank: 4,
    au: 3.40715, radiusKm: 118.6, periodDays: 2297.13,
    description: 'Кибела дала имя группе астероидов у внешнего края главного пояса. На пути от Солнца эта группа располагается сразу за орбитами большинства его обитателей.',
    source: sbdb + '65',
  },
  {
    id: 'sylvia', title: 'Сильвия', kind: 'asteroid', rank: 3,
    au: 3.49093, radiusKm: 126.5, periodDays: 2382.38,
    description: 'У Сильвии два спутника, названных в честь легендарных братьев Ромула и Рема. Внутренний Рем обходит Сильвию меньше чем за полтора земных дня.',
    source: sbdb + '87',
  },
  {
    id: 'camilla', title: 'Камилла', kind: 'asteroid', rank: 4,
    au: 3.49673, radiusKm: 105.2, periodDays: 2388.31,
    description: 'Среднее расстояние Камиллы от Солнца близко к расстоянию Сильвии. У обеих малых планет есть по два известных спутника.',
    source: sbdb + '107',
  },
  {
    id: 'patroclus', title: 'Патрокл', kind: 'asteroid', rank: 3,
    au: 5.20598, radiusKm: 70.18, periodDays: 4338.62,
    description: 'Два крупных тела, Патрокл и Менетий, движутся вокруг общего центра масс в группе троянских астероидов, следующей за Юпитером.',
    source: sbdb + '617',
  },
  {
    id: 'achilles', title: 'Ахиллес', kind: 'asteroid', rank: 3,
    au: 5.21591, radiusKm: 65.05, periodDays: 4351.04,
    description: 'Первый открытый троянец Юпитера. Ахиллес движется около точки Лагранжа L₄, опережая планету примерно на шестую долю оборота.',
    source: sbdb + '588',
  },
  {
    id: 'hektor', title: 'Гектор', kind: 'asteroid', rank: 3,
    au: 5.27699, radiusKm: 112.5, periodDays: 4427.69,
    description: 'Один из самых крупных троянских астероидов Юпитера. У Гектора есть маленький спутник Скамандрий.',
    source: sbdb + '624',
  },
  {
    id: 'agamemnon', title: 'Агамемнон', kind: 'asteroid', rank: 4,
    au: 5.28673, radiusKm: 65.52, periodDays: 4439.96,
    description: 'Как и Ахиллес, этот крупный астероид движется в переднем облаке троянцев Юпитера. Их орбиты удерживает сложный баланс притяжения планеты и Солнца.',
    source: sbdb + '911',
  },
  {
    id: 'echeclus', title: 'Эхекл', kind: 'asteroid', rank: 4,
    au: 10.7571, radiusKm: 29.5, periodDays: 12886.7,
    description: 'Этот кентавр время от времени проявляет кометную активность. Его второе обозначение — 174P/Эхекл.',
    source: sbdb + '60558',
  },
  {
    id: 'chiron', title: 'Хирон', kind: 'asteroid', rank: 3,
    au: 13.6843, radiusKm: 83, periodDays: 18489.7,
    description: 'Хирон обращается среди планет-гигантов. Временами вокруг него появляется облако газа и пыли, поэтому он входит и в каталог комет под обозначением 95P.',
    source: sbdb + '2060',
  },
  {
    id: 'chariklo', title: 'Харикло', kind: 'asteroid', rank: 3,
    au: 15.7344, radiusKm: 124, periodDays: 22796.7,
    description: 'Кентавр между орбитами Сатурна и Урана. В 2013 году наблюдения покрытия звезды позволили впервые обнаружить кольца у малой планеты.',
    source: sbdb + '10199',
  },
  {
    id: 'pholus', title: 'Фол', kind: 'asteroid', rank: 4,
    au: 20.2897, radiusKm: 95, periodDays: 33381.8,
    description: 'В ближайшей к Солнцу точке Фол оказывается ближе Сатурна, а в самой дальней точке своей орбиты уходит за Нептун.',
    source: sbdb + '5145',
  },
  {
    id: 'huya', title: 'Гуйя', kind: 'asteroid', rank: 4,
    au: 39.2511, periodDays: 89820.5,
    description: 'Малое тело из семейства плутино. За время двух его оборотов вокруг Солнца Нептун успевает совершить примерно три.',
    source: sbdb + '38628',
  },
  {
    id: 'ixion', title: 'Иксион', kind: 'asteroid', rank: 4,
    au: 39.3465, periodDays: 90148.2,
    description: 'Ледяное тело пояса Койпера движется в том же орбитальном резонансе с Нептуном, что и Плутон. Два оборота Иксиона занимают почти три нептунианских года.',
    source: sbdb + '28978',
  },
  {
    id: 'orcus', title: 'Орк', kind: 'asteroid', rank: 3,
    au: 39.3769, periodDays: 90252.7,
    description: 'Орк и его спутник Вант движутся по орбите, связанной с Нептуном резонансом 3:2. Орк, как и Плутон, совершает два оборота за три оборота Нептуна.',
    source: sbdb + '90482',
  },
  {
    id: 'salacia', title: 'Салация', kind: 'asteroid', rank: 4,
    au: 42.0552, periodDays: 99615.8,
    description: 'Крупное тело пояса Койпера. Наблюдая за движением его спутника Актеи, астрономы смогли определить общую массу двойной системы.',
    source: sbdb + '120347',
  },
  {
    id: 'quaoar', title: 'Квавар', kind: 'asteroid', rank: 3,
    au: 43.1562, radiusKm: 543, periodDays: 103553,
    description: 'На расстоянии более шести миллиардов километров от Солнца вокруг Квавара обращается спутник Вейвот. Наблюдения покрытий звёзд также обнаружили у этого мира кольца.',
    source: sbdb + '50000',
  },
  {
    id: 'arrokoth', title: 'Аррокот', kind: 'asteroid', rank: 3,
    au: 44.0526, periodDays: 106796,
    description: 'На снимках «Новых горизонтов» видны две соприкасающиеся округлые доли. Их форма указывает на то, что эти части соединились при очень медленном столкновении.',
    source: sbdb + '486958',
  },
  {
    id: 'varda', title: 'Варда', kind: 'asteroid', rank: 4,
    au: 45.5538, periodDays: 112301,
    description: 'Вместе со спутником Ильмарэ Варда обходит Солнце чуть более чем за три столетия. Оба тела названы в честь персонажей легенд Джона Толкина.',
    source: sbdb + '174567',
  },
  {
    id: 'gonggong', title: 'Гунгун', kind: 'asteroid', rank: 3,
    au: 66.8667, periodDays: 199716,
    description: 'Крупный транснептуновый объект с заметным красноватым оттенком. В дальней точке орбиты он удаляется от Солнца примерно в три раза дальше, чем в ближней.',
    source: sbdb + '225088',
  },
  {
    id: '2023-kq14', title: '2023 KQ14', kind: 'asteroid', rank: 3, au: 247.559, periodDays: 1422710,
    description: 'Этот далёкий объект получил у исследователей прозвище «Аммонит». Его нашли на снимках телескопа «Субару», а затем проследили его путь по более ранним архивным кадрам.',
    source: 'https://www.cfca.nao.ac.jp/en/pr/20250715',
  },
  {
    id: '2012-vp113', title: '2012 VP113', kind: 'asteroid', rank: 3, au: 267.521, periodDays: 1598220,
    description: 'Даже в перигелии это тело остаётся более чем в 80 а.е. от Солнца. В дальнем конце вытянутой орбиты оно уходит за 450 а.е.',
    source: sbdb + '2012%20VP113',
  },
  {
    id: 'sedna', eccentricity: 0.86, title: 'Седна', kind: 'asteroid', rank: 2,
    au: 543.72, radiusKm: 498, periodDays: 4630850,
    description: 'Даже в ближайшей к Солнцу точке Седна остаётся дальше 76 а.е. В противоположном конце вытянутой орбиты она уходит примерно на тысячу а.е. Параметры столь протяжённой орбиты ещё уточняются.',
    source: sbdb + '90377',
  },
  {
    id: '2017-of201', title: '2017 OF201', kind: 'asteroid', rank: 3, au: 823.637, periodDays: 8633810,
    description: 'Вблизи Солнца это тело можно встретить в поясе Койпера. Но большую часть долгого оборота оно проводит далеко за поясом. Расчётная дальняя точка орбиты лежит примерно в 1 600 а.е. от Солнца.',
    source: sbdb + '2017%20OF201',
  },
  {
    id: 'leleakuhonua', title: 'Лелеакухонуа', kind: 'asteroid', rank: 3,
    au: 1344.91, periodDays: 18015100,
    description: 'Объект 2015 TG387 проходит вблизи Солнца лишь раз за десятки тысяч лет. Даже тогда до нашей звезды остаётся около 65 а.е. Показана приближённая орбита.',
    source: sbdb + '541132',
  },
  {
    id: 'hale-bopp', eccentricity: 0.995, title: 'Комета Хейла — Боппа', kind: 'comet', rank: 2, au: 177.433, periodDays: 863280,
    description: 'В 1997 году эту комету можно было увидеть без телескопа. У Солнца она проходит внутри земной орбиты, а вдали от него уходит за 350 а.е. Притяжение планет меняет продолжительность её многовекового пути.',
    source: sbdb + 'C%2F1995%20O1',
  },
  {
    id: 'encke', eccentricity: 0.847, title: 'Комета Энке', kind: 'comet', rank: 3,
    au: 2.21821, radiusKm: 2.4, periodDays: 1206.71,
    description: 'У этой кометы очень короткий период. Пока Юпитер завершит один оборот вокруг Солнца, комета успеет вернуться к Солнцу по меньшей мере трижды.',
    source: sbdb + '2P',
  },
  {
    id: 'tempel-1', eccentricity: 0.51, title: 'Темпеля 1', kind: 'comet', rank: 4,
    au: 3.14605, radiusKm: 3, periodDays: 2038.2,
    description: 'В 2005 году ударный модуль миссии Deep Impact врезался в ядро кометы. По выброшенному веществу астрономы изучили состав его приповерхностных слоёв.',
    source: sbdb + '9P',
  },
  {
    id: 'wild-2', eccentricity: 0.537, title: 'Вильда 2', kind: 'comet', rank: 4,
    au: 3.44975, radiusKm: 2, periodDays: 2340.34,
    description: 'В 2004 году станция Stardust пролетела сквозь пылевое облако этой кометы. Вернувшуюся капсулу с частицами кометного вещества нашли в пустыне в штате Юта.',
    source: sbdb + '81P',
  },
  {
    id: '67p', eccentricity: 0.641, title: 'Чурюмова — Герасименко', kind: 'comet', rank: 2,
    au: 3.46225, radiusKm: 1.7, periodDays: 2353.08,
    description: 'Зонд «Розетта» изучал это двулопастное ядро больше двух лет. В 2014 году на его поверхность опустился посадочный аппарат «Филы».',
    source: sbdb + '67P',
  },
  {
    id: 'borrelly', eccentricity: 0.638, title: 'Боррелли', kind: 'comet', rank: 4,
    au: 3.60696, radiusKm: 2.4, periodDays: 2502.13,
    description: 'В сентябре 2001 года аппарат Deep Space 1 пролетел мимо кометы и снял вытянутое тёмное ядро с яркими струями газа и пыли.',
    source: sbdb + '19P',
  },
  {
    id: 'tempel-tuttle', eccentricity: 0.906, title: 'Темпеля — Туттля', kind: 'comet', rank: 3,
    au: 10.3383, radiusKm: 1.8, periodDays: 12141.6,
    description: 'Земля ежегодно проходит через след этой кометы. В ноябре частицы из её пылевого потока вспыхивают метеорами Леонид.',
    source: sbdb + '55P',
  },
  {
    id: 'halley', eccentricity: 0.968, title: 'Комета Галлея', kind: 'comet', rank: 2,
    au: 17.9286, radiusKm: 5.5, periodDays: 27728,
    description: 'Комета движется навстречу планетам. На каждом витке она ныряет внутрь орбиты Венеры и снова уходит за Нептун. Её последний перигелий пришёлся на 1986 год.',
    source: sbdb + '1P',
  },
  {
    id: 'swift-tuttle', eccentricity: 0.963, title: 'Свифта — Туттля', kind: 'comet', rank: 3,
    au: 26.0921, radiusKm: 13, periodDays: 48681.2,
    description: 'Источник августовского метеорного потока Персеид. Пыль, которую оставляет комета, каждый год попадает в земную атмосферу, хотя само ядро возвращается лишь раз в столетие с лишним.',
    source: sbdb + '109P',
  },
]

const moonFacts: Record<string, string> = {
  moon: 'Ближайший небесный сосед Земли. Луна вращается вокруг своей оси за то же время, что и вокруг Земли, и поэтому всегда повёрнута к нам примерно одной стороной. Свет преодолевает это расстояние за 1,3 секунды.',
  phobos: 'Фобос обходит Марс быстрее, чем планета вращается вокруг оси. С марсианской поверхности он восходит на западе. Его орбита медленно сжимается под действием приливных сил.',
  deimos: 'Внешняя и меньшая из двух лун Марса. Слой мелких обломков сглаживает края кратеров, поэтому Деймос выглядит более ровным, чем соседний Фобос.',
  metis: 'Ближайшая к Юпитеру известная луна движется у внешней границы главного кольца вместе с Адрастеей. Удары метеороидов выбивают из обеих лун пыль.',
  adrastea: 'Маленький спутник движется вдоль внешнего края главного кольца Юпитера. Даже самые мелкие частицы могут покинуть его поверхность при ударе метеороида.',
  amalthea: 'Красноватая Амальтея движется внутри орбиты Ио. На один виток ей нужно всего около двенадцати часов. Вокруг неё тянется тонкое пылевое кольцо.',
  thebe: 'Самая внешняя из четырёх небольших лун внутри орбиты Ио. С поверхностью Фивы связывают происхождение внешней части пылевых колец Юпитера.',
  io: 'На Ио действуют сотни вулканов. Притяжение Юпитера при участии Европы и Ганимеда заставляет недра спутника постоянно деформироваться и разогреваться.',
  europa: 'Трещины рассекают ледяную кору Европы на гигантские плиты. Измерения магнитного поля указывают, что подо льдом скрывается глобальный океан солёной воды.',
  ganymede: 'Самый большой спутник Солнечной системы превосходит по диаметру Меркурий. У Ганимеда есть собственное магнитное поле. За один его виток Европа делает два, а Ио — четыре.',
  callisto: 'Поверхность Каллисто покрыта следами древних ударов. От центра ударной структуры Вальхалла концентрические кольца расходятся на тысячи километров.',
  pan: 'В щели Энке внутри кольца A движется маленький Пан. Вдоль его экватора вырос высокий гребень, вероятно, из частиц кольца.',
  daphnis: 'Дафнис поддерживает щель Килера. Пролетая мимо льдинок на её краях, спутник поднимает из них целые волны.',
  prometheus: 'Орбита Прометея проходит с внутренней стороны кольца F. При сближении эта луна вытягивает из кольца тонкие струи ледяных частиц.',
  pandora: 'Снаружи от кольца F движется покрытая кратерами Пандора. Вместе с Прометеем её часто называют одним из спутников-пастухов кольца.',
  janus: 'Янус и Эпиметей движутся почти на одинаковом расстоянии от Сатурна. При сближении раз в четыре года они меняются местами — внутренний спутник переходит на внешнюю орбиту.',
  epimetheus: 'Орбита Эпиметея почти совпадает с орбитой Януса. При каждом сближении притяжение одного спутника ускоряет другого, и примерно раз в четыре года они меняются орбитами.',
  mimas: 'Кратер Гершель занимает около трети диаметра Мимаса. От некоторых участков его дна до вершины центральной горы нужно было бы подняться на несколько километров.',
  enceladus: 'Из трещин в ледяном панцире у южного полюса бьют струи пара и льда. «Кассини» пролетел сквозь эти струи, взяв пробу вещества из подлёдного океана.',
  tethys: 'На одной стороне Тефии виден огромный кратер Одиссей, на другой — система каньонов Итака. По той же орбите летят две маленькие луны, Телесто и Калипсо.',
  telesto: 'Телесто обгоняет Тефию примерно на шестую долю оборота. Луна колеблется около устойчивой точки Лагранжа L₄ системы Сатурн — Тефия.',
  calypso: 'Калипсо делит орбиту с Тефией и Телесто. Она следует за Тефией в окрестности точки Лагранжа L₅, отставая приблизительно на 60°.',
  dione: 'Светлые полосы на поверхности Дионы оказались ледяными обрывами вдоль разломов коры. На каждый её оборот вокруг Сатурна приходятся два оборота Энцелада.',
  rhea: 'Вторая по размеру луна Сатурна. Вблизи её покрытой кратерами поверхности «Кассини» обнаружил следы кислорода и углекислого газа.',
  titan: 'У Титана плотная азотная атмосфера и собственный круговорот жидкости. Метан образует облака, выпадает дождём, по руслам рек стекает в озёра и моря.',
  hyperion: 'Пористый Гиперион напоминает губку. Он кувыркается в пространстве, и направление его оси вращения трудно предсказать на долгий срок.',
  iapetus: 'Одно полушарие Япета почти чёрное, другое покрыто ярким льдом. Вдоль экватора протянулась горная гряда, придающая луне форму грецкого ореха.',
  phoebe: 'Феба обходит Сатурн против направления движения его крупных спутников. Пыль, которую выбивают с неё мелкие тела, вероятно, образует гигантское внешнее кольцо.',
  miranda: 'На Миранде соседствуют древние кратеры, каньоны и причудливые овальные участки с параллельными бороздами. Их называют коронами.',
  ariel: 'Гладкие равнины и широкие долины делают Ариэль одной из геологически самых молодых на вид крупных лун Урана.',
  umbriel: 'Самая тёмная из пяти больших лун Урана. На снимках «Вояджера-2» резко выделяется светлое кольцо диаметром около 140 километров.',
  titania: 'Крупнейшая луна Урана. На снимках «Вояджера-2» видны длинные системы разломов. Они могли появиться при расширении ледяной коры.',
  oberon: 'Самая далёкая из пяти больших лун Урана. Её тёмная поверхность усеяна кратерами. На дне некоторых из них лежит особенно тёмное вещество.',
  triton: 'Тритон обходит Нептун против направления его вращения. Возможно, планета захватила этот мир из пояса Койпера. «Вояджер-2» увидел над его ледяной поверхностью тёмные струи гейзеров.',
  proteus: 'Вторая по размеру луна Нептуна. В очертаниях Протея заметны углы, а на тёмной поверхности сохранились многочисленные ударные кратеры.',
  nereid: 'Орбита Нереиды необычайно вытянута. За один оборот расстояние до Нептуна меняется в несколько раз. Путь занимает почти земной год.',
  charon: 'Харон настолько велик по сравнению с Плутоном, что общий центр масс двух тел лежит за пределами Плутона. Оба постоянно обращены друг к другу одной и той же стороной.',
  styx: 'Меньше чем за месяц Стикс обходит общую орбитальную систему Плутона и Харона. Это ближайшая к ним из четырёх малых лун.',
  nix: 'На снимках телескопа «Хаббл» Никта выглядела слабой точкой. По изменениям блеска удалось понять, что спутник вращается хаотически.',
  kerberos: 'Снимки станции «Новые горизонты» показали, что у маленького Кербера две соединённые доли и яркая поверхность.',
  hydra: 'Самая далёкая из известных лун Плутона. Её орбита охватывает и Плутон, и Харон. За один оборот Гидры Харон успевает сделать примерно шесть.',
}

const moonPriorities = new Set([
  'moon', 'phobos', 'deimos', 'io', 'europa', 'ganymede', 'callisto', 'mimas', 'enceladus',
  'tethys', 'dione', 'rhea', 'titan', 'iapetus', 'miranda', 'ariel', 'umbriel', 'titania',
  'oberon', 'triton', 'proteus', 'nereid', 'charon',
])

const moonParents: Record<string, string> = {
  earth: 'Земли', mars: 'Марса', jupiter: 'Юпитера', saturn: 'Сатурна',
  uranus: 'Урана', neptune: 'Нептуна', pluto: 'Плутона',
}

const km = new Intl.NumberFormat('ru-RU', { maximumSignificantDigits: 4 })

// IAU announcement of 26 March 2026. Numbers refer to MPEC 2026-Fxx.
const circulars: Record<string, string> = {
  's-2011-j4':'09', 's-2018-j5':'10', 's-2024-j1':'11', 's-2011-j5':'12',
  's-2020-s45':'14', 's-2020-s46':'14', 's-2020-s47':'14', 's-2020-s48':'14',
  's-2023-s51':'14', 's-2023-s52':'14', 's-2023-s53':'14', 's-2023-s54':'14',
  's-2023-s55':'14', 's-2023-s56':'14', 's-2023-s57':'14',
}

const planetaryMoons = moonOrbits.map<SolarObject>(
  ([parent, id, title, axis, periodDays, e, year, radiusKm]) => {
    const center = parent === 'pluto' ? 'центра масс системы Плутон — Харон' : 'центра ' + moonParents[parent]
    const extremes = e > 0
      ? `В модели эллиптической орбиты расстояние до ${center} меняется примерно от ${km.format(axis * (1 - e))} до ${km.format(axis * (1 + e))} км.`
      : `Орбита близка к круговой и проходит примерно в ${km.format(axis)} км от ${center}.`
    return {
      circular: circulars[id], relative: id === 'charon',
      id, title, kind: 'moon', parent, au: axis / AU_KM, periodDays, radiusKm, eccentricity: e, discoveryYear: year || undefined,
      description: moonFacts[id] ?? `В каталоге JPL для этого спутника ${moonParents[parent]} указан ${year} год. ${extremes}`,
      rank: moonPriorities.has(id) ? 2 : title.startsWith('S/') ? 4 : 3,
      source: 'https://ssd.jpl.nasa.gov/sats/elem/',
    }
  },
)

const additionalMoons: SolarObject[] = [
  {
    id: 's-2009-s1', title: 'S/2009 S 1', kind: 'moon', parent: 'saturn', rank: 4, au: 116914 / AU_KM,
    description: 'На снимке «Кассини» крошечное тело отбрасывает на кольцо B тень длиной 36 километров. Отметка соответствует расстоянию до центра Сатурна в момент съёмки. Точная орбита по одному снимку неизвестна.',
    source: 'https://doi.org/10.1088/0004-6256/140/6/1747',
  },
  {
    id: 'dimorphos', relative: true, title: 'Диморф', kind: 'moon', parent: 'didymos', rank: 2,
    au: 1.152 / AU_KM, periodDays: 0.47365,
    description: 'В сентябре 2022 года зонд DART врезался в Диморф. Период обращения спутника вокруг Дидима сократился примерно на 33 минуты, а среднее расстояние между ними уменьшилось на 37 метров. Показана орбита после удара.',
    source: 'https://www.nasa.gov/missions/dart/nasa-study-asteroids-orbit-shape-changed-after-dart-impact/',
  },
  {
    id: 'dysnomia', title: 'Дисномия', kind: 'moon', parent: 'eris', rank: 2,
    au: 37273 / AU_KM, periodDays: 15.7859,
    description: 'Наблюдая за движением этой луны вокруг Эриды с помощью телескопа «Хаббл», астрономы смогли взвесить всю систему. Её масса примерно на четверть больше массы Плутона.',
    source: 'https://arxiv.org/abs/2009.13733',
  },
  {
    id: 'namaka', title: 'Намака', kind: 'moon', parent: 'haumea', rank: 2,
    au: 25657 / AU_KM, periodDays: 18.2783,
    description: 'Внутренняя и меньшая из двух лун Хаумеа. Движение Намаки заметно меняется под влиянием соседней Хииаки.',
    source: 'https://www.johnstonsarchive.net/astro/astmoons/am-136108.html',
  },
  {
    id: 'hiiaka', title: 'Хииака', kind: 'moon', parent: 'haumea', rank: 2,
    au: 49880 / AU_KM, periodDays: 49.462,
    description: 'Внешняя луна Хаумеа движется почти в одной плоскости с её кольцом. Хииака примерно вдвое дальше от планеты, чем Намака.',
    source: 'https://www.johnstonsarchive.net/astro/astmoons/am-136108.html',
  },
  {
    id: 'mk2', title: 'MK 2', kind: 'moon', parent: 'makemake', rank: 2, au: 21000 / AU_KM,
    description: 'Спутник S/2015 (136472) 1 обнаружили на снимках «Хаббла». Показана проекция расстояния при открытии. Для круговой орбиты это нижняя оценка радиуса, а период должен превышать 12 суток.',
    source: 'https://ntrs.nasa.gov/citations/20170005894',
  },
  {
    id: 'weywot', title: 'Вейвот', kind: 'moon', parent: 'quaoar', rank: 2,
    au: 13289 / AU_KM, periodDays: 12.4311,
    description: 'Вейвот движется втрое дальше от Квавара, чем внешнее кольцо. Примерно за один оборот спутника частицы этого кольца успевают совершить шесть оборотов.',
    source: 'https://oulurepo.oulu.fi/bitstream/handle/10024/45904/nbnfi-fe20230929137815.pdf?isAllowed=y&sequence=1#page=10',
  },
  {
    id: 'vanth', relative: true, title: 'Вант', kind: 'moon', parent: 'orcus', rank: 2,
    au: 8980 / AU_KM, periodDays: 9.5393,
    description: 'Спутник Орка летит по почти круговой орбите. Удалось измерить её размер, наблюдая с Земли крошечное смещение Ванта относительно Орка.',
    source: 'https://web.gps.caltech.edu/~mbrown/papers/ps/orcus.pdf',
  },
  {
    id: 'xiangliu', title: 'Сянлю', kind: 'moon', parent: 'gonggong', rank: 2,
    au: 24021 / AU_KM, periodDays: 25.22073,
    description: 'Орбита спутника Гунгуна заметно вытянута. Для схемы взят один из допустимых вариантов орбиты с прямым движением спутника.',
    source: 'https://doi.org/10.3847/1538-3881/ac1f91',
  },
  {
    id: 'romulus', title: 'Ромул', kind: 'moon', parent: 'sylvia', rank: 2,
    au: 1357 / AU_KM, periodDays: 3.654,
    description: 'Внешний спутник астероида Сильвия. Среднее расстояние до центра Сильвии почти вдвое больше, чем у внутреннего спутника Рема.',
    source: 'https://ssd.jpl.nasa.gov/sb/sats.html',
  },
  {
    id: 'remus', title: 'Рем', kind: 'moon', parent: 'sylvia', rank: 2,
    au: 706 / AU_KM, periodDays: 1.373,
    description: 'Внутренний спутник Сильвии. Пока Ромул обходит Сильвию один раз, Рем успевает сделать больше двух оборотов.',
    source: 'https://ssd.jpl.nasa.gov/sb/sats.html',
  },
  {
    id: 'petit-prince', title: 'Маленький Принц', kind: 'moon', parent: 'eugenia', rank: 2,
    au: 1164.51 / AU_KM,
    description: 'Более далёкая из двух известных лун Евгении. Спутник обнаружили в 1998 году при наблюдениях с Земли.',
    source: 'https://ssd.jpl.nasa.gov/sb/sats.html',
  },
  {
    id: 's-2004-45-1', title: 'S/2004 (45) 1', kind: 'moon', parent: 'eugenia', rank: 3,
    au: 610.8 / AU_KM,
    description: 'Внутренняя луна астероида Евгения. Её орбита помещается внутри орбиты Маленького Принца с большим запасом.',
    source: 'https://ssd.jpl.nasa.gov/sb/sats.html',
  },
  {
    id: 'euphrosyne-moon', title: 'Спутник Евфросины', kind: 'moon', parent: 'euphrosyne', rank: 3,
    au: 672 / AU_KM, periodDays: 1.209,
    description: 'На снимках Очень Большого Телескопа в Чили в 2019 году рядом с астероидом заметили слабую точку. Определив её орбиту, исследователи смогли оценить массу Евфросины.',
    source: 'https://www.johnstonsarchive.net/astro/astmoons/am-00031.html',
  },
  {
    id: 'antiope-b', relative: true, title: 'S/2000 (90) 1', kind: 'moon', parent: 'antiope', rank: 2,
    au: 171 / AU_KM, periodDays: 0.6877,
    description: 'Второй компонент двойной Антиопы почти равен первому по размеру. Отметка показывает расстояние между их центрами. Оба тела постоянно повёрнуты друг к другу одной стороной.',
    source: 'https://www.johnstonsarchive.net/astro/astmoons/am-00090.html',
  },
  {
    id: 's-2001-107-1', title: 'S/2001 (107) 1', kind: 'moon', parent: 'camilla', rank: 2,
    au: 1247.8 / AU_KM, periodDays: 3.71234,
    description: 'Большая из двух лун Камиллы движется почти по кругу над экватором астероида. Для уточнения её орбиты исследователи сопоставили наблюдения за 15 лет.',
    source: 'https://arxiv.org/abs/1803.02722',
  },
  {
    id: 's-2016-107-1', title: 'S/2016 (107) 1', kind: 'moon', parent: 'camilla', rank: 3,
    au: 643.8 / AU_KM, periodDays: 1.376,
    description: 'Внутренний спутник Камиллы движется по слегка наклонённой орбите. Показаны параметры предварительной модели по 11 измерениям его положения.',
    source: 'https://arxiv.org/abs/1803.02722',
  },
  {
    id: 'alexhelios', title: 'Алексгелиос', kind: 'moon', parent: 'kleopatra', rank: 2,
    au: 655 / AU_KM, periodDays: 2.746,
    description: 'Внешняя луна Клеопатры совершает примерно два оборота за то время, пока внутренняя успевает сделать три.',
    source: 'https://arxiv.org/abs/2105.09134',
  },
  {
    id: 'cleoselene', title: 'Клеоселена', kind: 'moon', parent: 'kleopatra', rank: 2,
    au: 499 / AU_KM, periodDays: 1.822,
    description: 'Внутренняя луна Клеопатры. Из-за необычной формы астероида расчёт орбиты требует учитывать распределение массы вдоль его вытянутого тела.',
    source: 'https://arxiv.org/abs/2105.09134',
  },
  {
    id: 'dactyl', title: 'Дактиль', kind: 'moon', parent: 'ida', rank: 2,
    au: 108 / AU_KM, periodDays: 1.54,
    description: 'Эту крошечную луну обнаружили на снимках Иды, сделанных аппаратом «Галилео». Из-за короткой дуги наблюдений её орбита известна лишь приблизительно. Приведён один из расчётных вариантов.',
    source: 'https://www.johnstonsarchive.net/astro/astmoons/am-00243.html',
  },
  {
    id: 'menoetius', relative: true, title: 'Менетий', kind: 'moon', parent: 'patroclus', rank: 2,
    au: 695 / AU_KM, periodDays: 4.28276,
    description: 'Менетий сопоставим по размеру с Патроклом. Они обращаются вокруг общего центра масс, всегда показывая друг другу одно полушарие. Показана большая полуось их относительной орбиты.',
    source: 'https://www.johnstonsarchive.net/astro/astmoons/am-00617.html',
  },
  {
    id: 'skamandrios', title: 'Скамандрий', kind: 'moon', parent: 'hektor', rank: 2,
    au: 623.5 / AU_KM, periodDays: 2.9651,
    description: 'Эта луна троянского астероида движется по сильно наклонённой и заметно вытянутой орбите. Показана модель по наблюдениям телескопа Кека.',
    source: 'https://arxiv.org/abs/1402.7336',
  },
  {
    id: 'apollo-moon', title: 'Спутник Аполлона', kind: 'moon', parent: 'apollo', rank: 3,
    au: 3.75 / AU_KM, periodDays: 1.14,
    description: 'Крошечная луна околоземного астероида, обнаруженная радаром в 2005 году. Между центрами двух тел всего несколько километров.',
    source: 'https://www.johnstonsarchive.net/astro/astmoons/am-01862.html',
  },
  {
    id: 'actaea', title: 'Актея', kind: 'moon', parent: 'salacia', rank: 2,
    au: 5724 / AU_KM, periodDays: 5.493882,
    description: 'Спутник Салации обходит её примерно за пять с половиной земных суток. От тела к телу луч света добирается меньше чем за две сотых секунды.',
    source: 'https://www.johnstonsarchive.net/astro/astmoons/am-120347.html',
  },
  {
    id: 'ilmare', relative: true, title: 'Ильмарэ', kind: 'moon', parent: 'varda', rank: 2,
    au: 4800 / AU_KM, periodDays: 5.7508,
    description: 'Ильмарэ движется примерно в восемьдесят раз ближе к Варде, чем Луна к Земле. Один оборот занимает меньше недели.',
    source: 'https://www.johnstonsarchive.net/astro/astmoons/am-174567.html',
  },
  {
    id: 'huya-moon', title: 'Спутник Гуйи', kind: 'moon', parent: 'huya', rank: 3,
    au: 1898 / AU_KM, periodDays: 3.46293,
    description: 'Для уточнения орбиты спутника астрономы объединили данные о покрытиях звёзд с наблюдениями «Хаббла» и телескопа Кека.',
    source: 'https://doi.org/10.3847/PSJ/adabc1',
  },
]

export const bodies: SolarObject[] = [
  ...majorBodies.map(b => b.kind === 'planet' ? { ...b, eccentricity: elements[b.id]![0] } : b),
  ...regions, ...minorBodies, ...probes,
  ...planetaryMoons, ...additionalMoons, ...planetaryRings,
]
