import type { Language } from '../language'
import { DAY_MS, YEAR, historyDomain } from '../scale'
import { MA, type Period } from './periods'
import type { HistoryEvent } from './history'

export const humanDomain = { ...historyDomain, min: -25.2 * MA }
export const startHumanity = { focus: -18 * MA, span: -humanDomain.min }

// The divisions are navigation aids. Calendar boundaries stay fixed as the present moves.
export function humanPeriods(today: number, lang: Language): Period[] {
  const age = (year: number) => (today - Date.UTC(year, 0, 1)) / DAY_MS / YEAR
  const ru = lang === 'ru'
  const rows: [number, string, string, string, string, string, string, string?][] = [
    [25.2 * MA, 'Ранние человекообразные', 'Early apes', 'apes', '#8ad4a0',
      'В Восточной Африке сохранились зубы и кости одних из древнейших человекообразных обезьян. Позднее их родственники освоили леса Европы и Азии. Различия в зубах и суставах помогают понять, чем питались эти приматы и как они передвигались.',
      'Teeth and bones from East Africa record some of the earliest known apes. Their relatives later spread through forests in Europe and Asia. Differences in teeth and joints offer clues to what these primates ate and how they moved.'],
    [7 * MA, 'Ранние гоминины', 'Early hominins', 'savanna', '#e2c47a',
      'В Африке жили несколько видов гоминин. У одних строение таза и ног указывает на ходьбу на двух ногах, другие сохраняли приспособления к жизни на деревьях. В Лаэтоли следы в вулканическом пепле сохранили целую цепочку шагов.',
      'Several hominin species lived in Africa. Some had hips and legs suited to walking upright, while others retained features useful for climbing. At Laetoli, volcanic ash preserved a trail of footprints.'],
    [2.8 * MA, 'Первые люди', 'Early humans', 'human', '#f3a979',
      'Находки из долины Аваша связывают с ранними представителями рода Homo. Позднее люди вышли за пределы Африки. Каменные рубила, следы огня и обработанное дерево позволяют проследить, как менялись их навыки.',
      'Fossils from the Awash Valley have been attributed to early members of the genus Homo. Humans later dispersed beyond Africa. Handaxes, traces of fire and shaped wood reveal how their skills changed.'],
    [300_000, 'Homo sapiens', 'Homo sapiens', 'human', '#e8a4c4',
      'Наш вид появился в Африке и расселился по другим материкам. Некоторое время люди современного типа жили одновременно с неандертальцами и денисовцами. Встречи этих групп оставили след в ДНК современных людей.',
      'Our species emerged in Africa and spread to other continents. Modern humans lived alongside Neanderthals and Denisovans for a time. Traces of encounters between these groups survive in our DNA.'],
    [12_000, 'Первые земледельцы', 'Early farmers', 'fields', '#bcda8c',
      'В разных частях света люди независимо друг от друга начали выращивать растения и разводить животных. В постоянных поселениях появились хранилища урожая. Охота и собирательство продолжали кормить многие общины.',
      'Communities in different regions independently began to cultivate crops and raise animals. Permanent settlements made room for grain stores. Many communities continued to rely on hunting and gathering.'],
    [5_500, 'Древний мир', 'Ancient world', 'ancient', '#f9c578',
      'Города росли в долинах рек и на торговых путях. В Междуречье на глиняных табличках записывали количество зерна и скота. В разных частях света возникали свои системы письма, законы и формы правления.',
      'Cities grew along rivers and trade routes. In Mesopotamia, clay tablets recorded quantities of grain and livestock. Writing systems, laws and forms of government developed in different parts of the world.',
      ru ? 'Около 3500 г. до н. э. — 500 г.' : 'c. 3500 BCE – 500 CE'],
    [age(500), 'Средние века', 'Middle Ages', 'silk-road', '#c4a0ee',
      'Караванные дороги Евразии и морские пути Индийского океана связывали города на тысячах километров. Вместе с товарами путешествовали идеи и технологии. В Америке росли города майя и государства Анд.',
      'Caravan routes across Eurasia and shipping lanes across the Indian Ocean connected distant cities. Ideas and technologies travelled with goods. Maya cities and Andean states grew in the Americas.', '500 – 1500'],
    [age(1500), 'Раннее Новое время', 'Early modern era', 'sail', '#80cfdb',
      'Океанские плавания связали континенты постоянными маршрутами. Обмен растениями и животными изменил питание миллионов людей. Завоевания, эпидемии и работорговля перестроили общества по обе стороны Атлантики.',
      'Regular ocean routes connected continents. The exchange of plants and animals transformed diets. Conquest, epidemics and the slave trade reshaped societies on both sides of the Atlantic.', '1500 – 1800'],
    [age(1800), 'Индустриальная эпоха', 'Industrial age', 'industry', '#ffad75',
      'Паровые машины приводили в движение заводы, поезда и суда. Железные дороги меняли географию городов, а телеграф позволил новостям опережать путешественников. Рабочие объединялись, добиваясь изменения условий труда.',
      'Steam engines powered factories, trains and ships. Railways reshaped cities and the telegraph carried news faster than people could travel. Workers organised to improve working conditions.', '1800 – 1914'],
    [age(1914), 'Мировые войны', 'World wars', 'tram', '#e29999',
      'Две мировые войны изменили границы государств и судьбы миллионов семей. Между войнами в повседневную жизнь вошли радио и звуковое кино. В 1945 году была создана Организация Объединённых Наций.',
      'Two world wars redrew borders and changed millions of families’ lives. Between the wars, radio and sound films became part of daily life. The United Nations was founded in 1945.', '1914 – 1946'],
    [age(1946), 'Послевоенный мир', 'Postwar world', 'earth', '#87baf8',
      'В Азии и Африке десятки стран получили независимость. Соперничество сверхдержав вышло в космос. За первым искусственным спутником Земли последовали полёт Юрия Гагарина и высадка людей на Луне.',
      'Dozens of countries across Asia and Africa gained independence. Rivalry between superpowers extended into space. The first artificial satellite was followed by Yuri Gagarin’s flight and the Moon landings.', '1946 – 1991'],
    [age(1991), 'Цифровая эпоха', 'Digital age', 'skyline', '#67decc',
      'Всемирная паутина изменила способы общения и обмена знаниями. Учёные прочли последовательность генома человека, а на орбите начала работу Международная космическая станция.',
      'The World Wide Web changed how people communicate and share knowledge. Researchers sequenced the human genome and the International Space Station began operations in orbit.',
      ru ? '1991 г. — сегодня' : '1991 – present'],
  ]
  return rows.map(([start, titleRU, titleEN, image, color, storyRU, storyEN, dates], i) => {
    const title = ru ? titleRU : titleEN
    return { start, end: rows[i + 1]?.[0] ?? 0, title, short: title, image, color, dates, humanity: true,
      story: ru ? storyRU : storyEN, era: ru ? 'История человечества' : 'Human history' }
  })
}

export function humanMilestones(lang: Language): HistoryEvent[] {
  const ru = lang === 'ru'
  const fossils: [string, string, string, number, number | undefined, string, string, string][] = [
    ['Q40400', 'Афропитек', 'Afropithecus', 17_500_000, 17_000_000, '12657518',
      'В Кении сохранились зубы Afropithecus turkanensis. По срезам эмали исследователи изучают, как росли коренные зубы ранних человекообразных.',
      'Teeth of Afropithecus turkanensis survive in Kenya. Sections of their enamel reveal how molars grew in early apes.'],
    ['Q5237039', 'Nacholapithecus', 'Nacholapithecus', 15_000_000, undefined, '14698685',
      'В Нахоле на севере Кении сохранился почти полный скелет самца нахолапитека. Длинные передние конечности помогали ему лазать по деревьям.',
      'An unusually complete male skeleton comes from Nachola in northern Kenya. Long forelimbs helped this ape climb trees.'],
    ['Q2553860', 'Грифопитек', 'Griphopithecus', 15_000_000, undefined, '9924132',
      'В Пашаларе на территории Турции сохранились зубы грифопитека. Микроскопические следы износа на эмали дают представление о его пище.',
      'Teeth of Griphopithecus survive at Paşalar in Türkiye. Microscopic wear marks on the enamel offer clues to its diet.'],
    ['Q73803131', 'Danuvius guggenmosi', 'Danuvius guggenmosi', 11_620_000, undefined, '31695194',
      'Кости конечностей из Баварии позволяют судить о том, как данувий держался на ветвях. Выводы о его способности ходить на двух ногах остаются предметом споров.',
      'Limb bones from Bavaria give clues to how Danuvius moved along branches. Whether it could walk on two legs remains debated.'],
    ['Q132950', 'Сивапитеки', 'Sivapithecus', 11_000_000, 9_000_000, '2234091',
      'Вблизи Чинджи в Пакистане найдены плечевые кости сивапитеков. Черты лица сближают этих обезьян с орангутанами, а строение рук указывает на различия в передвижении.',
      'Upper arm bones of Sivapithecus have been found near Chinji, Pakistan. Its face resembles an orangutan’s, but its arms suggest differences in locomotion.'],
    ['Q134742', 'Накалипитек', 'Nakalipithecus', 9_900_000, 9_800_000, '18024593',
      'Фрагмент челюсти и зубы из Накали в Кении свидетельствуют о том, что в конце миоцена в Восточной Африке жили крупные человекообразные.',
      'A partial jaw and teeth from Nakali, Kenya, document the presence of large apes in East Africa during the late Miocene.'],
    ['Q14516253', 'Уранопитек', 'Ouranopithecus', 9_600_000, 8_700_000, '18024593',
      'В Греции жил крупный уранопитек. Строение его зубов сравнивают с находками того же времени из Африки.',
      'A large ape lived in what is now Greece. Researchers compare its teeth with African finds of a similar age.'],
    ['Q762810', 'Таунгский ребёнок', 'Taung Child', 2_800_000, undefined, 'https://humanorigins.si.edu/evidence/human-fossils/fossils/taung-child',
      'Череп детёныша африканского австралопитека из Южной Африки сохранил естественный слепок внутренней полости. По нему изучают развитие мозга.',
      'A young Australopithecus africanus from South Africa left a natural cast of the inside of its skull. The cast offers clues to brain development.'],
    ['Q1418632', 'Мальчик из Турканы', 'Turkana Boy', 1_600_000, undefined, 'https://humanorigins.si.edu/evidence/human-fossils/fossils/knm-wt-15000',
      'У озера Туркана в Кении сохранился скелет неполовозрелого Homo erectus. По пропорциям рук и ног можно восстановить особенности телосложения ранних людей.',
      'The skeleton of a young Homo erectus survived near Lake Turkana in Kenya. Its arms and legs reveal the body proportions of early humans.'],
    ['Q5021780', 'Homo luzonensis', 'Homo luzonensis', 67_000, undefined, 'https://humanorigins.si.edu/research/whats-hot-human-origins/homo-luzonensis-welcome-family',
      'В пещере Кальяо на филиппинском острове Лусон сохранились кости и зубы представителей ещё одного вида людей.',
      'Bones and teeth from Callao Cave on the Philippine island of Luzon reveal another human species.'],
    ['Q2431198', 'Тяньюаньский человек', 'Tianyuan man', 40_000, undefined, 'https://www.nature.com/articles/s41586-024-08420-x',
      'Геном человека из пещеры Тяньюань позволяет сравнить ранние популяции Homo sapiens в Восточной Азии и Европе.',
      'The genome of a person from Tianyuan Cave helps researchers compare early populations of Homo sapiens in East Asia and Europe.'],
  ]
  const finds = fossils.map<HistoryEvent>(([id, titleRU, titleEN, age, endAge, ref, introRU, introEN]) => ({
    id, age, endAge, uncertain: !!endAge, title: ru ? titleRU : titleEN, wiki: [titleRU, titleEN],
    description: ru ? introRU : introEN, rank: 2, category: 'human', topic: 'hominins', humanOnly: true,
    image: id,
    source: ref.startsWith('https:') ? ref : 'https://pubmed.ncbi.nlm.nih.gov/' + ref + '/',
  }))
  const milestones: [string, HistoryEvent['topic'], [string, string], Partial<HistoryEvent>, string, string, string][] = [
    ['Q39671', 'buildings', ['Стоунхендж', 'Stonehenge'], {year: 3000, era: 'BCE', approximate: true},
      'https://www.english-heritage.org.uk/visit/places/stonehenge/history-and-stories/building-stonehenge',
      'Первый Стоунхендж', 'The first Stonehenge'],
    ['Q93304', 'society', ['Законы Хаммурапи', 'Code of Hammurabi'], {year: 1792, endYear: 1750, era: 'BCE', uncertain: true},
      'https://collections.louvre.fr/ark:/53355/cl010174436', 'Стела с законами Хаммурапи', 'The stele of Hammurabi'],
    ['Q12519', 'society', ['Великая хартия вольностей', 'Magna Carta'], {year: 1215, month: 6},
      'https://www.parliament.uk/magnacarta/', 'Великая хартия вольностей', 'Magna Carta'],
    ['Q48584', 'prehistory', ['Розеттский камень', 'Rosetta Stone'], {year: 1799, month: 7},
      'https://www.britishmuseum.org/sites/default/files/2022-10/Hieroglyphs_unlocking_ancient_Egypt_large_print_guide_The_British_Museum.pdf',
      'Находка Розеттского камня', 'Discovery of the Rosetta Stone'],
    ['Q1065', 'diplomacy', ['Организация Объединённых Наций', 'United Nations'], {date: '1945-10-24'},
      'https://www.un.org/en/about-us/un-charter', 'Вступление в силу Устава ООН', 'UN Charter enters into force'],
    ['Q7813', 'society', ['Всеобщая декларация прав человека', 'Universal Declaration of Human Rights'], {date: '1948-12-10'},
      'https://www.un.org/en/about-us/universal-declaration-of-human-rights', 'Принятие Всеобщей декларации прав человека', 'Adoption of the Universal Declaration of Human Rights'],
    ['Q458', 'diplomacy', ['Европейский союз', 'European Union'], {date: '1993-11-01'},
      'https://www.europarl.europa.eu/about-parliament/en/in-the-past/the-parliament-and-the-treaties/maastricht-treaty', 'Создание Европейского союза', 'Foundation of the European Union'],
    ['Q7159', 'diplomacy', ['Африканский союз', 'African Union'], {year: 2002, month: 7},
      'https://au.int/en/overview', 'Начало работы Африканского союза', 'Launch of the African Union'],
    ['Q114496074', 'society', ['День восьми миллиардов', 'Day of Eight Billion'], {date: '2022-11-15'},
      'https://www.un.org/development/desa/pd/events/day-eight-billion', 'День восьми миллиардов по оценке ООН', 'UN Day of Eight Billion'],
    ['Q11188', 'society', ['Население Земли', 'World population'], {rank: 1},
      'https://population.un.org/wpp/', 'Человечество сегодня', 'Humanity today'],
  ]
  return finds.concat(milestones.map<HistoryEvent>(([id, topic, wiki, when, source, titleRU, titleEN]) => ({
    id, topic, title: ru ? titleRU : titleEN, wiki, age: 0, rank: 2, category: 'human', humanOnly: true, source, ...when,
    image: id,
  })))
}
