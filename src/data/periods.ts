import type { Language } from '../language'

// Numerical boundaries in Ma from the ICS chart (2024/12).
export const chart = 'https://stratigraphy.org/ICSchart/ChronostratChart2024-12.pdf'
const precambrian = 'Докембрий'
const paleo = 'Палеозойская эра'
const meso = 'Мезозойская эра'
const ceno = 'Кайнозойская эра'
export const MA = 1_000_000
export const ORIGIN = 4567 * MA
export const MAP_LIMIT = 10 * MA

const intervals: [number, string, string, string, string, string][] = [
  [4567, 'Катархей', precambrian, 'lava', '#fa8864', 'Пылинки в диске вокруг молодого Солнца слипались, образуя всё более крупные тела. Из них выросла Земля. Пока тяжёлые металлы опускались к центру планеты, её поверхность остывала. В крошечных кристаллах циркона сохранились следы взаимодействия пород с жидкой водой.'],
  [4031, 'Архей', precambrian, 'ocean', '#ec9c74', 'Молодые континенты росли среди океанов. В мелководных морях целые сообщества микробов образовывали слоистые постройки — строматолиты. Свободного кислорода в атмосфере почти не было.'],
  [2500, 'Протерозой', precambrian, 'reef', '#b69cdf', 'Микроорганизмы уже выделяли кислород при фотосинтезе. Теперь он начал накапливаться в атмосфере. Появились клетки с ядром, затем сложные многоклеточные организмы. Планета пережила несколько гигантских оледенений.'],
  [538.8, 'Кембрийский период', paleo, 'cambrian', '#70c8ac', 'В морях быстро росло разнообразие животных. Одни обзавелись раковинами и панцирями, другие стали крупными подвижными хищниками. Минерализованные скелеты хорошо сохранялись, оставив богатую летопись кембрийских морей.'],
  [486.85, 'Ордовикский период', paleo, 'sea', '#4bb9ad', 'Мелководные моря покрывали большие части материков. На морском дне росли рифы, а в толще воды охотились головоногие моллюски. В конце периода на Гондване разрослись ледники и уровень моря резко упал.'],
  [443.1, 'Силурийский период', paleo, 'sea', '#84cfa2', 'После отступления льдов моря вновь затопили континентальные шельфы. В воде распространялись челюстные рыбы. На суше уже росли небольшие растения с проводящими тканями, рядом обитали членистоногие.'],
  [419.62, 'Девонский период', paleo, 'devonian', '#ecb46d', 'В океанах соседствовали панцирные и костные рыбы. На континентах выросли первые леса. У некоторых позвоночных в мелких водоёмах развились конечности с пальцами — важный шаг на пути к жизни на суше.'],
  [358.86, 'Каменноугольный период', paleo, 'forest', '#70ba9c', 'В заболоченных лесах у экватора поднимались древовидные плауны и хвощи. Отмершие растения накапливались в торфяниках и со временем превращались в уголь. Среди насекомых появились гигантские летающие хищники.'],
  [298.9, 'Пермский период', paleo, 'permian', '#ef8375', 'На огромных пространствах Пангеи вдали от берегов стало суше. В наземных экосистемах важное место заняли синапсиды, к которым относимся и мы. Финал периода отмечен самым масштабным из известных массовых вымираний.'],
  [251.902, 'Триасовый период', meso, 'triassic', '#bc99f6', 'Жизнь восстанавливалась после пермской катастрофы. На Пангее появились первые динозавры и близкие родственники млекопитающих. В небо поднялись птерозавры, а в море охотились ихтиозавры.'],
  [201.4, 'Юрский период', meso, 'jurassic', '#5be3cc', 'Пангея раскалывалась, и между будущими континентами открывалась Атлантика. В лесах из хвойных и саговников кормились многотонные зауроподы. В конце юры небольшие пернатые динозавры, в том числе археоптерикс, уже осваивали полёт.'],
  [143.1, 'Меловой период', meso, 'cretaceous', '#a8d779', 'В тёплом климате широко распространились цветковые растения. В океанах царили морские рептилии, а к концу мела на западе Северной Америки охотились тираннозавры. Удар астероида ознаменовал конец эры нептичьих динозавров.'],
  [66, 'Палеогеновый период', ceno, 'hothouse', '#eca46c', 'После вымирания на границе мела и палеогена млекопитающие и птицы заняли множество освободившихся экологических ниш. Предки китов вернулись в воду. К концу периода в Антарктиде уже рос ледяной щит.'],
  [23.04, 'Неогеновый период', ceno, 'savanna', '#e3ca79', 'С похолоданием климата и изменениями в режиме осадков расширялись открытые травянистые пространства. В Африке разошлись линии людей и шимпанзе. Среди ранних гоминин возникло прямо­хождение.'],
  [2.58, 'Четвертичный период', ceno, 'snow', '#90c6eb', 'Ледниковые эпохи чередовались с тёплыми межледниковьями. На планете сосуществовали несколько видов людей. Homo sapiens появился в Африке и расселился по миру. Нынешняя эпоха четвертичного периода — голоцен.'],
]

export const periods = intervals.map(([start, title, era, image, color, story], i) => ({
  start: start * MA, end: (intervals[i + 1]?.[0] ?? 0) * MA, title, era, image, color, story,
  short: ['Катархей', 'Архей', 'Протерозой', 'Кембрий', 'Ордовик', 'Силур', 'Девон', 'Карбон', 'Пермь', 'Триас', 'Юра', 'Мел', 'Палеоген', 'Неоген', 'Четвертичный'][i]!,
}))
export type Period = typeof periods[number] & { humanity?: boolean; dates?: string }

const english: Record<string, [string, string]> = {
  Катархей: ['Hadean', 'Dust grains in the disk around the young Sun stuck together to form larger and larger bodies. One grew into Earth. As heavy metals sank toward its center, the surface cooled. Tiny zircon crystals still carry traces of reactions between rock and liquid water.'],
  Архей: ['Archean', 'Young continents grew amid the oceans. In shallow seas, communities of microbes built layered structures called stromatolites. The atmosphere held almost no free oxygen.'],
  Протерозой: ['Proterozoic', 'Microbes were already releasing oxygen through photosynthesis. Now it began to build up in the atmosphere. Cells with nuclei emerged, followed by complex multicellular organisms. Earth went through several immense glaciations.'],
  Кембрий: ['Cambrian', 'Animal life diversified rapidly in the seas. Some animals grew shells or armor. Others became large, active predators. Mineralized skeletons survived especially well, leaving a rich fossil record of Cambrian seas.'],
  Ордовик: ['Ordovician', 'Shallow seas covered much of the continents. Reefs grew on the seafloor, and cephalopods hunted in the waters above. Near the end of the period, glaciers spread across Gondwana and sea levels fell sharply.'],
  Силур: ['Silurian', 'As the ice retreated, seas flooded the continental shelves again. Jawed fishes spread through the water. On land, small plants with vascular tissue grew alongside early terrestrial arthropods.'],
  Девон: ['Devonian', 'Armored fish and bony fish shared the oceans. The first forests took root on land. In shallow waters, some vertebrates developed limbs with digits, a key step toward life on land.'],
  Карбон: ['Carboniferous', 'Tree-sized club mosses and horsetails towered over equatorial swamps. Dead plants accumulated in peat bogs and slowly turned into coal. Giant predatory insects took to the air.'],
  Пермь: ['Permian', 'The vast interior of Pangaea grew drier. Synapsids, the group that includes us, played a major role in ecosystems on land. The period ended with the largest known mass extinction.'],
  Триас: ['Triassic', 'Life recovered from the end-Permian catastrophe. The first dinosaurs and close relatives of mammals appeared on Pangaea. Pterosaurs took to the skies while ichthyosaurs hunted at sea.'],
  Юра: ['Jurassic', 'As Pangaea broke apart, the Atlantic began to open between the emerging continents. Enormous sauropods browsed in forests of conifers and cycads. By the Late Jurassic, small feathered dinosaurs such as Archaeopteryx were taking flight.'],
  Мел: ['Cretaceous', 'Flowering plants spread in the warm climate. Marine reptiles dominated the oceans. By the end of the period, tyrannosaurs hunted in western North America. An asteroid impact brought the age of non-avian dinosaurs to a close.'],
  Палеоген: ['Paleogene', 'After the extinction at the Cretaceous–Paleogene boundary, mammals and birds filled many vacant ecological niches. The ancestors of whales returned to the water. By the end of the period an ice sheet was growing in Antarctica.'],
  Неоген: ['Neogene', 'As the climate cooled and rainfall patterns shifted, open grasslands expanded. The human and chimpanzee lineages diverged in Africa. Early hominins began to walk upright.'],
  Четвертичный: ['Quaternary', 'Glacial periods alternated with warmer intervals. Several human species shared the planet. Homo sapiens emerged in Africa and spread around the world. The Holocene is the current epoch of the Quaternary.'],
}
const eras: Record<string, string> = {
  [precambrian]: 'Precambrian', [paleo]: 'Paleozoic Era', [meso]: 'Mesozoic Era', [ceno]: 'Cenozoic Era',
}
const englishPeriods: Period[] = periods.map(p => {
  const [short, story] = english[p.short]!
  return { ...p, short, story, era: eras[p.era]!, title: short + (p.era === precambrian ? ' Eon' : ' Period') }
})

export function periodsFor(lang: Language) {
  return lang === 'en' ? englishPeriods : periods
}

export function periodFor(age: number, lang: Language = 'ru') {
  const list = periodsFor(lang)
  return list.find(p => age > p.end) ?? list[list.length - 1]!
}
export function sceneFor(age: number) {
  if (age > 4540 * MA) return 'disk'
  if (age <= 11_700) return 'earth'
  if (age <= 310_000 && age >= 45_000) return 'human'
  return periodFor(age).image
}
