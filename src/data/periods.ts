import type { Language } from '../language'

// Numerical boundaries in Ma from the ICS chart (2024/12).
export const chart = 'https://stratigraphy.org/ICSchart/ChronostratChart2024-12.pdf'
export const MA = 1_000_000
export const ORIGIN = 4567 * MA
export const MAP_LIMIT = 10 * MA

type Level = 'eon' | 'era' | 'period'
export type Period = {
  start: number; end: number; title: string; short: string; era: string; image: string; color: string; story: string
  level?: Level; humanity?: boolean; dates?: string
}
type Row = [start: number, ru: string, en: string, scene: string, color: string, storyRu: string, storyEn: string, titleRu?: string]

// Each level starts at its first formal division. The Hadean has no eras and the Archean has no periods.
const eons: Row[] = [
  [4567, 'Катархей', 'Hadean', 'lava', '#fa8864',
    'Пылинки в диске вокруг молодого Солнца слипались, образуя всё более крупные тела. Из них выросла Земля. Пока тяжёлые металлы опускались к центру планеты, её поверхность остывала. В крошечных кристаллах циркона сохранились следы взаимодействия пород с жидкой водой.',
    'Dust grains in the disk around the young Sun stuck together to form larger and larger bodies. One grew into Earth. As heavy metals sank toward its center, the surface cooled. Tiny zircon crystals still carry traces of reactions between rock and liquid water.'],
  [4031, 'Архей', 'Archean', 'ocean', '#ec9c74',
    'Молодые континенты росли среди океанов. В мелководных морях целые сообщества микробов образовывали слоистые постройки — строматолиты. Свободного кислорода в атмосфере почти не было.',
    'Young continents grew amid the oceans. In shallow seas, communities of microbes built layered structures called stromatolites. The atmosphere held almost no free oxygen.'],
  [2500, 'Протерозой', 'Proterozoic', 'reef', '#b69cdf',
    'Микроорганизмы уже выделяли кислород при фотосинтезе. Теперь он начал накапливаться в атмосфере. Появились клетки с ядром, затем сложные многоклеточные организмы. Планета пережила несколько гигантских оледенений.',
    'Microbes were already releasing oxygen through photosynthesis. Now it began to build up in the atmosphere. Cells with nuclei emerged, followed by complex multicellular organisms. Earth went through several immense glaciations.'],
  [538.8, 'Фанерозой', 'Phanerozoic', 'cambrian', '#70c8ac',
    'В породах этого эона часто встречаются раковины, кости и следы животных. За это время леса покрыли сушу, появились динозавры, птицы и млекопитающие. Фанерозой продолжается и сегодня.',
    'Shells, bones and animal tracks are common in rocks of this eon. Forests spread over land, and dinosaurs, birds and mammals appeared. The Phanerozoic continues today.'],
]

const eras: Row[] = [
  [4031, 'Эоархей', 'Eoarchean', 'ocean', '#f09878',
    'У реки Акаста в Канаде сохранились гнейсы возрастом около четырёх миллиардов лет. Они дают редкую возможность изучить кору молодой Земли.',
    'Gneisses by the Acasta River in Canada are about four billion years old. They offer a rare glimpse of the crust of the young Earth.'],
  [3600, 'Палеоархей', 'Paleoarchean', 'ocean', '#e6b273',
    'В мелководных морях на месте Западной Австралии жили микробы. Слоистые постройки в древних породах Пилбары сохранили следы этих сообществ.',
    'Microbes lived in shallow seas in what is now Western Australia. Layered structures in the ancient rocks of the Pilbara preserve evidence of these communities.'],
  [3200, 'Мезоархей', 'Mesoarchean', 'ocean', '#fa947c',
    'Застывшая лава Пилбары сохранила направление древнего магнитного поля. По его изменениям геологи проследили, как участок земной коры перемещался уже 3,2 миллиарда лет назад.',
    'Lava in the Pilbara recorded the direction of the magnetic field as it cooled. Changes in that record reveal how a block of crust moved as early as 3.2 billion years ago.'],
  [2800, 'Неоархей', 'Neoarchean', 'ocean', '#e7ad89',
    'Участки континентальной коры соединялись в крупные массивы. Были ли они частями единого суперконтинента Кенорленд, пока неизвестно.',
    'Blocks of continental crust joined into larger landmasses. Whether they formed a single supercontinent called Kenorland remains uncertain.'],
  [2500, 'Палеопротерозой', 'Paleoproterozoic', 'reef', '#ce99d9',
    'В атмосфере стал накапливаться кислород. Ледники несколько раз наступали на сушу. Позднее сближение континентов привело к формированию суперконтинента Нуны.',
    'Oxygen began to accumulate in the atmosphere. Glaciers advanced across the land several times. Later, continents converged to form the supercontinent Nuna.'],
  [1600, 'Мезопротерозой', 'Mesoproterozoic', 'reef', '#ab9ee3',
    'В коре Нуны появились протяжённые разломы. Позднее началась сборка Родинии. В морских осадках сохранились нити водорослей со сложным строением клеток.',
    'Long fractures developed in the crust of Nuna. Later, Rodinia began to assemble. Marine sediments preserve filaments of algae with complex cells.'],
  [1000, 'Неопротерозой', 'Neoproterozoic', 'reef', '#92bce6',
    'Родиния распадалась на части. В эпохи сильных оледенений лёд достигал тропиков. Позже на морском дне распространились крупные мягкотелые организмы.',
    'Rodinia broke apart. During intense glaciations, ice reached the tropics. Large soft-bodied organisms later spread across the seafloor.'],
  [538.8, 'Палеозой', 'Paleozoic', 'devonian', '#70c8ac',
    'В морях быстро росло разнообразие животных. Растения и членистоногие освоили сушу, за ними последовали позвоночные. Эра завершилась массовым вымиранием в конце перми.',
    'Animals diversified in the seas. Plants and arthropods colonized the land, followed by vertebrates. The era ended with the mass extinction at the end of the Permian.', 'Палеозойская эра'],
  [251.902, 'Мезозой', 'Mesozoic', 'jurassic', '#bc99f6',
    'Пангея распадалась на отдельные материки. На суше жили динозавры, в морях плавали крупные рептилии. В эту эру появились птицы и цветковые растения.',
    'Pangaea split into separate continents. Dinosaurs lived on land and large reptiles swam in the seas. Birds and flowering plants appeared during this era.', 'Мезозойская эра'],
  [66, 'Кайнозой', 'Cenozoic', 'savanna', '#e3ca79',
    'Млекопитающие и птицы заняли множество освободившихся мест в экосистемах. Климат постепенно становился холоднее. В эту эру появились люди. Кайнозой продолжается и сегодня.',
    'Mammals and birds spread into many newly available habitats. The climate gradually cooled. Humans appeared late in this ongoing era.', 'Кайнозойская эра'],
]

const systems: Row[] = [
  [2500, 'Сидерий', 'Siderian', 'reef', '#d29acb',
    'В морях было много растворённого железа. Слои его минералов чередовались с прослоями кремнезёма. Так образовались полосчатые железистые породы.',
    'The oceans held abundant dissolved iron. Layers of iron minerals alternated with silica on the seabed, forming banded iron formations.'],
  [2300, 'Рясий', 'Rhyacian', 'reef', '#c3a9ed',
    'Продолжались гуронские оледенения. На месте нынешней Западной Австралии удар космического тела оставил кратер Яррабубба. Возраст удара удалось определить по изменённым кристаллам.',
    'The Huronian glaciations continued. An impact in what is now Western Australia formed the Yarrabubba crater. Shocked crystals helped scientists date the impact.'],
  [2050, 'Орозирий', 'Orosirian', 'reef', '#d696df',
    'При столкновении континентов росли горные цепи. Часть этих древних горных поясов помогает восстановить очертания суперконтинента Нуны.',
    'Mountain ranges rose where continents collided. Remnants of these ancient mountain belts help geologists reconstruct the supercontinent Nuna.'],
  [1800, 'Статерий', 'Statherian', 'reef', '#b7abec',
    'В мелких морях росли многоклеточные нити Qingshania. В породах на севере Китая сохранились цепочки из десятков соединённых клеток.',
    'Multicellular filaments of Qingshania grew in shallow seas. Rocks in northern China preserve chains of dozens of connected cells.'],
  [1600, 'Калимий', 'Calymmian', 'reef', '#aa99dd',
    'Большие участки континентальной коры входили в состав Нуны. По сохранившимся породам геологи выясняют, как располагались её части перед распадом.',
    'Large blocks of continental crust belonged to Nuna. Geologists use the surviving rocks to reconstruct the arrangement of these blocks before the breakup.'],
  [1400, 'Эктазий', 'Ectasian', 'reef', '#9bb9e4',
    'Магма заполняла трещины в растягивающейся коре Нуны. На юго-востоке Сибири сохранились следы этого процесса. Позже началась сборка Родинии.',
    'Magma filled fractures as the crust of Nuna stretched. Traces of this process survive in southeastern Siberia. Later, Rodinia began to assemble.'],
  [1200, 'Стений', 'Stenian', 'reef', '#ba9fe2',
    'На месте канадской Арктики в морских отложениях сохранились нити Bangiomorpha. Устройством клеток эти организмы напоминают современные красные водоросли.',
    'Marine deposits in the Canadian Arctic preserve filaments of Bangiomorpha. Their cells resemble those of modern red algae.'],
  [1000, 'Тоний', 'Tonian', 'reef', '#94b9ed',
    'К концу тония разломы рассекали Родинию. По мере расхождения континентальных блоков между ними открывались новые океанические бассейны.',
    'By the late Tonian, rifts were splitting Rodinia. New ocean basins opened as continental blocks moved apart.'],
  [720, 'Криогений', 'Cryogenian', 'ocean', '#a2ddee',
    'Во время стертского и мариноанского оледенений ледники достигали тропиков. Сколько открытой воды оставалось в океане, до сих пор неизвестно.',
    'Glaciers reached the tropics during the Sturtian and Marinoan glaciations. How much open water remained in the ocean is still uncertain.'],
  [635, 'Эдиакарий', 'Ediacaran', 'reef', '#8fcbd7',
    'На дне морей жили крупные мягкотелые организмы. В песчаниках на берегу Белого моря сохранились овальные отпечатки дикинсонии.',
    'Large soft-bodied organisms lived on the seafloor. Sandstone on the shores of the White Sea preserves oval impressions of Dickinsonia.'],
  [538.8, 'Кембрий', 'Cambrian', 'cambrian', '#70c8ac',
    'В морях быстро росло разнообразие животных. Одни обзавелись раковинами и панцирями, другие стали крупными подвижными хищниками. Минерализованные скелеты хорошо сохранялись, оставив богатую летопись кембрийских морей.',
    'Animal life diversified rapidly in the seas. Some animals grew shells or armor. Others became large, active predators. Mineralized skeletons survived especially well, leaving a rich fossil record of Cambrian seas.', 'Кембрийский период'],
  [486.85, 'Ордовик', 'Ordovician', 'sea', '#4bb9ad',
    'Мелководные моря покрывали большие части материков. На морском дне росли рифы, а в толще воды охотились головоногие моллюски. В конце периода на Гондване разрослись ледники и уровень моря резко упал.',
    'Shallow seas covered much of the continents. Reefs grew on the seafloor, and cephalopods hunted in the waters above. Near the end of the period, glaciers spread across Gondwana and sea levels fell sharply.', 'Ордовикский период'],
  [443.1, 'Силур', 'Silurian', 'sea', '#84cfa2',
    'После отступления льдов моря вновь затопили континентальные шельфы. В воде распространялись челюстные рыбы. На суше уже росли небольшие растения с проводящими тканями, рядом обитали членистоногие.',
    'As the ice retreated, seas flooded the continental shelves again. Jawed fishes spread through the water. On land, small plants with vascular tissue grew alongside early terrestrial arthropods.', 'Силурийский период'],
  [419.62, 'Девон', 'Devonian', 'devonian', '#ecb46d',
    'В океанах соседствовали панцирные и костные рыбы. На континентах выросли первые леса. У некоторых позвоночных в мелких водоёмах развились конечности с пальцами — важный шаг на пути к жизни на суше.',
    'Armored fish and bony fish shared the oceans. The first forests took root on land. In shallow waters, some vertebrates developed limbs with digits, a key step toward life on land.', 'Девонский период'],
  [358.86, 'Карбон', 'Carboniferous', 'forest', '#70ba9c',
    'В заболоченных лесах у экватора поднимались древовидные плауны и хвощи. Отмершие растения накапливались в торфяниках и со временем превращались в уголь. Среди насекомых появились гигантские летающие хищники.',
    'Tree-sized club mosses and horsetails towered over equatorial swamps. Dead plants accumulated in peat bogs and slowly turned into coal. Giant predatory insects took to the air.', 'Каменноугольный период'],
  [298.9, 'Пермь', 'Permian', 'permian', '#ef8375',
    'На огромных пространствах Пангеи вдали от берегов стало суше. В наземных экосистемах важное место заняли синапсиды, к которым относимся и мы. Финал периода отмечен самым масштабным из известных массовых вымираний.',
    'The vast interior of Pangaea grew drier. Synapsids, the group that includes us, played a major role in ecosystems on land. The period ended with the largest known mass extinction.', 'Пермский период'],
  [251.902, 'Триас', 'Triassic', 'triassic', '#bc99f6',
    'Жизнь восстанавливалась после пермской катастрофы. На Пангее появились первые динозавры и близкие родственники млекопитающих. В небо поднялись птерозавры, а в море охотились ихтиозавры.',
    'Life recovered from the end-Permian catastrophe. The first dinosaurs and close relatives of mammals appeared on Pangaea. Pterosaurs took to the skies while ichthyosaurs hunted at sea.', 'Триасовый период'],
  [201.4, 'Юра', 'Jurassic', 'jurassic', '#5be3cc',
    'Пангея раскалывалась, и между будущими континентами открывалась Атлантика. В лесах из хвойных и саговников кормились многотонные зауроподы. В конце юры небольшие пернатые динозавры, в том числе археоптерикс, уже осваивали полёт.',
    'As Pangaea broke apart, the Atlantic began to open between the emerging continents. Enormous sauropods browsed in forests of conifers and cycads. By the Late Jurassic, small feathered dinosaurs such as Archaeopteryx were taking flight.', 'Юрский период'],
  [143.1, 'Мел', 'Cretaceous', 'cretaceous', '#a8d779',
    'В тёплом климате широко распространились цветковые растения. В океанах царили морские рептилии, а к концу мела на западе Северной Америки охотились тираннозавры. Удар астероида ознаменовал конец эры нептичьих динозавров.',
    'Flowering plants spread in the warm climate. Marine reptiles dominated the oceans. By the end of the period, tyrannosaurs hunted in western North America. An asteroid impact brought the age of non-avian dinosaurs to a close.', 'Меловой период'],
  [66, 'Палеоген', 'Paleogene', 'hothouse', '#eca46c',
    'После вымирания на границе мела и палеогена млекопитающие и птицы заняли множество освободившихся экологических ниш. Предки китов вернулись в воду. К концу периода в Антарктиде уже рос ледяной щит.',
    'After the extinction at the Cretaceous–Paleogene boundary, mammals and birds filled many vacant ecological niches. The ancestors of whales returned to the water. By the end of the period an ice sheet was growing in Antarctica.', 'Палеогеновый период'],
  [23.04, 'Неоген', 'Neogene', 'savanna', '#e3ca79',
    'С похолоданием климата и изменениями в режиме осадков расширялись открытые травянистые пространства. В Африке разошлись линии людей и шимпанзе. Среди ранних гоминин возникло прямо­хождение.',
    'As the climate cooled and rainfall patterns shifted, open grasslands expanded. The human and chimpanzee lineages diverged in Africa. Early hominins began to walk upright.', 'Неогеновый период'],
  [2.58, 'Четвертичный', 'Quaternary', 'snow', '#90c6eb',
    'Ледниковые эпохи чередовались с тёплыми межледниковьями. На планете сосуществовали несколько видов людей. Homo sapiens появился в Африке и расселился по миру. Нынешняя эпоха четвертичного периода — голоцен.',
    'Glacial periods alternated with warmer intervals. Several human species shared the planet. Homo sapiens emerged in Africa and spread around the world. The Holocene is the current epoch of the Quaternary.', 'Четвертичный период'],
]

function geology(lang: Language) {
  const ru = lang === 'ru'
  const suffix = { eon: ' Eon', era: ' Era', period: ' Period' }
  function series(rows: Row[], level: Level, parents: Period[] = []): Period[] {
    return rows.map(([age, name, english, image, color, storyRu, storyEn, titleRu], i) => {
      const start = age * MA
      const parent = parents.find(p => start > p.end)
      const era = parent?.title ?? (i === rows.length - 1 ? (ru ? 'История Земли' : 'Earth history') : (ru ? 'Докембрий' : 'Precambrian'))
      return {
        start, end: (rows[i + 1]?.[0] ?? 0) * MA, level, image, color, era,
        short: ru ? name : english, title: ru ? titleRu ?? name : english + suffix[level],
        story: ru ? storyRu : storyEn,
      }
    })
  }
  const overview = series(eons, 'eon')
  const divisions = series(eras, 'era', overview)
  const periods = series(systems, 'period', divisions)
  // Older to younger, with the enclosing interval first at a shared boundary.
  const menu = [...overview, ...divisions, ...periods].sort((a, b) => b.start - a.start || a.end - b.end)
  return { overview, menu }
}

export const charts = { ru: geology('ru'), en: geology('en') }

export function periodsFor(lang: Language, span = 0): Period[] {
  let edge = ORIGIN
  return charts[lang].menu.filter((p, i, rows) => {
    if (p.start > edge) return false
    // Keep an enclosing unit when it occupies less than half the view, including a jump to that unit.
    if (rows[i + 1]?.start === p.start && span < (p.start - p.end) * 2.3) return false
    edge = p.end
    return true
  })
}
export const periods = periodsFor('ru')
const englishPeriods = periodsFor('en')

export function periodFor(age: number, lang: Language = 'ru') {
  const list = lang === 'en' ? englishPeriods : periods
  return list.find(p => age > p.end) ?? list[list.length - 1]!
}
export function sceneFor(age: number) {
  if (age > 4540 * MA) return 'disk'
  if (age <= 11_700) return 'earth'
  if (age <= 310_000 && age >= 45_000) return 'human'
  return periodFor(age).image
}
