import type { Language } from '../language'
import { LY, PC } from '../scale'
import type { SolarKind, SolarObject } from './solar'
import { wikiTitles, wikiURL } from './spaceWiki'

// Line-of-sight comoving distance in a flat matter + Λ model, Planck 2018.
// Midpoint integration. The high-z landmarks use a finer mesh than nearby NGC galaxies.
export function comoving(z: number) {
  const count = z < .11 ? 16 : 1024
  let sum = 0
  for (let i = 0; i < count; i++) {
    const scale = 1 + (i + .5) * z / count
    sum += 1 / Math.sqrt(.315 * scale ** 3 + .685)
  }
  return sum * z / count * 299792.458 / 67.4 * 1e6 * PC
}

// Same flat model. Time in Julian years, distances in AU.
export function cosmology(z:number) {
  const hubbleYears=299792.458/67.4*1e6*PC/LY
  const ageAt=(scale:number)=>hubbleYears*2/(3*Math.sqrt(.685))*Math.asinh(Math.sqrt(.685/.315)*scale**1.5)
  const age=ageAt(1/(1+z)), angular=comoving(z)/(1+z)
  return {lookback:ageAt(1)-age,age,angular,kpc:angular/PC/1000*Math.PI/648000}
}

const center = 'https://science.nasa.gov/svs/milky-way-center-in-multiple-wavelengths/'
const records: [id: string, kind: SolarKind, distance: number | { z: number }, ru: string, en: string, source?: string][] = [
  ['milky-way', 'galaxy', 26000,
    'Широкая полоса на ночном небе — диск нашей Галактики, видимый изнутри. Солнце находится в рукаве Ориона. За один оборот вокруг центра оно проходит через меняющийся узор спиральных рукавов примерно за 240 млн лет. Отметка указывает на центр диска.',
    'The band across the night sky is our own galaxy’s disk seen from within. The Sun lies in the Orion Spur. It takes about 240 million years to complete a circuit around the center, moving through a changing pattern of arms. The marker points to the center of the disk.', center],
  ['sagittarius-a', 'blackHole', 26000,
    'За плотными полосами пыли скрывается компактный радиоисточник. В инфракрасном диапазоне видно, как звёзды описывают вокруг него вытянутые орбиты. По их движению измерили массу центральной чёрной дыры — около четырёх миллионов масс Солнца.',
    'A compact radio source lies behind thick lanes of dust. Infrared observations reveal individual stars following elongated orbits around it. Those orbits weigh the central black hole at about four million solar masses.'],
  ['lmc', 'galaxy', 163000,
    'У спутницы Млечного Пути яркая перемычка смещена относительно центра диска. В туманности Тарантул рождаются целые скопления массивных звёзд. В 1987 году в этой же галактике вспыхнула сверхновая SN 1987A.',
    'This satellite of the Milky Way has a prominent bar offset from the middle of its disk. The Tarantula Nebula produces whole clusters of massive stars. In 1987 a supernova, SN 1987A, lit up the same galaxy.'],
  ['smc', 'galaxy', 200000,
    'Между двумя Магеллановыми Облаками тянется мост из газа и молодых звёзд. В Малом Облаке Генриетта Ливитт обнаружила связь между периодом пульсаций цефеид и их блеском. Так появился способ измерять расстояния до других галактик.',
    'A bridge of gas and young stars stretches between the Magellanic Clouds. In the smaller cloud Henrietta Leavitt found that brighter Cepheid variables pulsed more slowly. This relation became a way to measure distances to other galaxies.'],
  ['local-group', 'group', 1.46e6,
    'Мы внутри этой группы. Два главных семейства карликовых галактик окружают Млечный Путь и Андромеду. Третья крупная спираль — галактика Треугольника. Отметка показывает оценку положения общего центра масс между двумя крупнейшими участницами.',
    'We live inside this group. Two large families of dwarf galaxies gather around the Milky Way and Andromeda. Triangulum is the third large spiral. The marker gives an estimate of the barycenter between the two largest members.'],
  ['m81-group', 'group', 12e6,
    'Спиральная M81 и вытянутая M82 выглядят раздельными в видимом свете. Радиокарты нейтрального водорода показывают газовые мосты между соседями — следы их сближений. Ориентир группы — её яркая галактика M81.',
    'Spiral M81 and elongated M82 appear separate in visible light. Radio maps of neutral hydrogen reveal bridges of gas left behind by past encounters. The bright galaxy M81 serves as the distance reference for this group.'],
  ['virgo-cluster', 'cluster', 53.8e6,
    'В направлении Девы видны сотни галактик в нескольких подгруппах. В одной из них выделяется гигантская эллиптическая M87. Когда спиральная галактика быстро движется сквозь горячий газ скопления, встречный поток способен выметать её собственный газ.',
    'Hundreds of galaxies in several subgroups appear in the direction of Virgo. Giant elliptical M87 dominates one of them. A spiral plunging through the hot gas of the cluster can lose its own gas to the pressure of the oncoming flow.'],
  ['fornax-cluster', 'cluster', 62e6,
    'В центре сравнительно компактного скопления Печи находится эллиптическая галактика NGC 1399. Вокруг неё много шаровых скоплений. Звёздные потоки в пространстве между галактиками помогают восстановить историю их сближений.',
    'Elliptical galaxy NGC 1399 lies near the center of the relatively compact Fornax Cluster. Many globular clusters surround it. Streams of stars between galaxies help trace the history of close encounters.'],
  ['perseus-cluster', 'cluster', 240e6,
    'В рентгеновском свете между галактиками Персея светится горячая плазма. Струи из ядра NGC 1275 выдувают в ней полости. Вокруг них расходятся волны давления, переносящие энергию во внешние слои газа.',
    'Hot plasma fills the space between the galaxies of Perseus and shines in X-rays. Jets from the nucleus of NGC 1275 inflate cavities. Pressure waves carry energy outward through the surrounding gas.'],
  ['coma-cluster', 'cluster', 321e6,
    'В густом ядре скопления Волос Вероники преобладают эллиптические и линзовидные галактики. Ещё в 1930-х годах Фриц Цвикки заметил, что по скоростям галактик масса скопления должна быть гораздо больше видимой.',
    'Elliptical and lenticular galaxies crowd the core of Coma. In the 1930s Fritz Zwicky used their speeds to show that much more mass was needed to hold the cluster together than visible matter could supply.'],
  ['laniakea', 'cluster', 250e6,
    'Чтобы очертить Ланиакею, исследователи вычли из скоростей галактик общее расширение Вселенной. Остались потоки к общим центрам притяжения. Местная группа лежит на окраине этой области. Отметка даёт ориентировочное расстояние к её внутренней части.',
    'To trace Laniakea, astronomers subtracted the expansion of the Universe from galaxy velocities. The remaining motions reveal flows toward shared gravitational attractors. The Local Group lies near the edge. The marker indicates an approximate distance toward the interior.'],
  ['perseus-pisces', 'filament', 250e6,
    'Цепочка скоплений от Персея к Рыбам занимает более 40° северного неба. Отдельные скопления похожи на узлы вдоль нити. На карте красных смещений рядом с ними заметны обширные области с гораздо меньшей плотностью галактик.',
    'This chain of clusters spans more than 40 degrees of the northern sky from Perseus toward Pisces. Individual clusters form knots along the filament. Redshift maps show large adjacent regions with far fewer galaxies.'],
  ['shapley', 'cluster', 652e6,
    'В направлении Центавра сразу несколько богатых скоплений расположены близко друг к другу. Концентрация Шепли влияет на движение галактик далеко за пределами своего ядра. Изучать это влияние помогают отклонения скоростей от общего расширения Вселенной.',
    'Several rich clusters lie close together toward Centaurus. The Shapley concentration affects the motions of galaxies well beyond its core. Astronomers trace its influence using departures from the smooth expansion of the Universe.'],
  ['bootes-void', 'void', 700e6,
    'В 1981 году обзор красных смещений обнаружил в направлении Волопаса огромный пробел в распределении галактик. Внутри нашли редкие изолированные галактики. Их можно сравнить с соседями в плотных скоплениях. Отметка соответствует примерному центру войда.',
    'In 1981 a redshift survey revealed a vast gap in the galaxy distribution toward Boötes. A few isolated galaxies have since been found inside, offering a comparison with galaxies in crowded clusters. The marker indicates the approximate center of the void.'],
  ['sloan-wall', 'filament', 1e9,
    'Карта Слоановского обзора неба показала целую цепь сверхскоплений длиной около 1,37 млрд световых лет. При взгляде вдоль широкой стороны она напоминает стену. Отметка передаёт удалённость структуры. Её длина измеряется поперёк луча зрения.',
    'The Sloan Digital Sky Survey mapped a chain of superclusters about 1.37 billion light-years long. Seen broadside, it resembles a wall. The marker gives its distance from us. Its length extends across the line of sight.'],
  ['3c273', 'quasar', {z: .158339},
    'В 1963 году Мартен Шмидт узнал в необычном спектре этого радиоисточника смещённые линии водорода. Из-за огромного расстояния похожая на звезду точка должна была светить ярче целой галактики. Эту энергию выделяет вещество, падающее к чёрной дыре.',
    'In 1963 Maarten Schmidt recognized shifted hydrogen lines in the puzzling spectrum of this radio source. At such a distance a starlike point had to outshine a whole galaxy. Matter falling toward a black hole supplies that energy.'],
  ['abell-2744', 'cluster', {z: .308},
    'Скопление Пандоры возникло при столкновении нескольких скоплений. Торможение горячего газа и движение галактик оставили разные следы. Гравитация этой системы искривляет и усиливает свет гораздо более далёких галактик.',
    'Pandora’s Cluster formed as several clusters collided. The hot gas slowed, leaving a different pattern from that of the galaxies. The gravity of this system distorts and magnifies images of much more distant galaxies.'],
  ['einstein-cross', 'quasar', {z: 1.695},
    'Четыре яркие точки вокруг ядра близкой галактики — изображения одного квазара. Лучи света огибают галактику разными путями. Проходящие перед ними звёзды дополнительно меняют яркость каждой точки. Отметка относится к квазару.',
    'Four bright points around the nucleus of a foreground galaxy are images of one quasar. Light reaches us along different paths around the galaxy. Individual foreground stars further change each image’s brightness. The marker refers to the background quasar.'],
  ['earendel', 'star', {z: 6.2},
    'Массивное скопление на пути света растянуло изображение далёкой галактики в дугу. Рядом с линией максимального усиления выделяется Эарендел. Угловое разрешение и модель линзы ограничивают возможность отличить отдельную звезду от тесной группы.',
    'A foreground cluster stretched the image of a distant galaxy into an arc. Earendel stands out near a line of extreme magnification. Angular resolution and the model of the lens limit how well we can distinguish an individual star from a compact group.', 'https://arxiv.org/abs/2209.14866'],
  ['ulas', 'quasar', {z: 7.085},
    'Свет квазара прошёл через межгалактический водород в эпоху реионизации. По поглощению в спектре можно судить о доле нейтрального газа в то время. Излучение, испущенное в ультрафиолете, дошло до Земли в инфракрасном диапазоне.',
    'The quasar’s light crossed intergalactic hydrogen during reionization. Absorption in its spectrum probes how much gas was still neutral at the time. Radiation emitted in the ultraviolet reaches Earth in the infrared.'],
  ['gn-z11', 'galaxy', {z: 10.603},
    'Эту галактику обнаружили на глубоких снимках «Хаббла» в Большой Медведице. Спектрограф «Уэбба» разделил её свет на линии отдельных элементов. По нескольким линиям удалось уточнить красное смещение и исследовать необычно сильное излучение азота.',
    'Hubble deep images revealed this galaxy in Ursa Major. Webb’s spectrograph separated its light into emission lines of individual elements. Several lines together refined the redshift and revealed unusually strong nitrogen emission.', 'https://arxiv.org/abs/2302.07256'],
  ['jades', 'galaxy', {z: 14.1793},
    'Свет этой галактики отправился к нам примерно через 300 млн лет после Большого взрыва. Радиотелескопы ALMA обнаружили линию дважды ионизованного кислорода. Уже тогда первые поколения звёзд успели обогатить межзвёздный газ тяжёлыми элементами.',
    'The light we see left this galaxy roughly 300 million years after the Big Bang. ALMA detected an emission line from doubly ionized oxygen. Even then, earlier generations of stars had enriched the interstellar gas with heavy elements.', 'https://arxiv.org/abs/2409.20549'],
  ['cmb', 'cosmos', 45.7e9,
    'Примерно через 380 тысяч лет после Большого взрыва плазма остыла, и свет начал свободно распространяться. Сегодня мы принимаем его со всех направлений в виде микроволн. Отметка показывает современную удалённость области последнего рассеяния.',
    'About 380,000 years after the Big Bang, the plasma cooled enough for light to travel freely. We now receive it from all directions as microwaves. The marker gives the present distance to the surface of last scattering.', 'https://en.wikipedia.org/wiki/Observable_universe'],
  ['horizon', 'cosmos', 46.5e9,
    'Это оценка радиуса наблюдаемой Вселенной сегодня. Пока древний свет шёл к нам, пространство расширялось. Поэтому радиус в световых годах превосходит возраст Вселенной в годах. У наблюдателя в другой галактике будет свой горизонт. Физической стены здесь нет.',
    'This is the estimated present radius of the observable Universe. Space expanded while ancient light traveled toward us, so the radius in light-years exceeds the age of the Universe in years. An observer in another galaxy has a different horizon. There is no physical wall here.'],
]

export function landmarks(lang: Language): SolarObject[] {
  return records.map(([id, kind, measure, ru, en, source]) => ({
    id, kind, rank: 1, title: (wikiTitles[id]?.[lang === 'ru' ? 0 : 1]||id).replace(/ \(.*\)$/, ''),
    description: lang === 'ru' ? ru : en,
    au: typeof measure === 'number' ? measure * LY : comoving(measure.z),
    redshift: typeof measure === 'number' ? undefined : measure.z,
    marker: typeof measure !== 'number' || kind === 'cosmos' ? 'comoving' : 'structure',
    source: source ?? (wikiTitles[id]?.[1] ? wikiURL(wikiTitles[id]![1], 'en') : 'https://en.wikipedia.org/wiki/Special:Search?search='+encodeURIComponent(id)),
  }))
}
