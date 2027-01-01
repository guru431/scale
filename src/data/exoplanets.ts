import type { Language } from '../language'
import { PC } from '../scale'
import type { SolarObject } from './solar'
import { wikiTitles } from './spaceWiki'

// NASA Exoplanet Archive, Planetary Systems Composite Parameters (2026-12-31).
// sy_dist locates the system on our distance scale. pl_orbsmax describes the local orbit only.
const systems: [id: string, name: string, pc: number, days: number, axisAu: number, ru: string, en: string][] = [
  ['proxima-b', 'Proxima Cen b', 1.30119, 11.18465, 0.04848,
    'Ближайшая к Солнцу звезда Проксима Центавра — красный карлик. Движение звезды под действием притяжения планеты позволило обнаружить этот мир.',
    'Proxima Centauri, the nearest star to the Sun, is a red dwarf. The planet was detected from the motion its gravity induces in the star.'],
  ['trappist-1e', 'TRAPPIST-1 e', 12.42988881, 6.101013, 0.02925,
    'Четвёртая планета в компактной системе из семи планет. Во время прохождения перед звездой она закрывает часть её света. По глубине такого провала оценивают размер планеты.',
    'The fourth world in a compact system of seven planets. During transit it blocks some starlight. The depth of the dip helps reveal the size of the planet.'],
  ['51-peg-b', '51 Peg b', 15.4614, 4.2307966, 0.052,
    'Первую подтверждённую планету у звезды, похожей на Солнце, обнаружили в 1995 году. Этот горячий юпитер облетает свою звезду за несколько дней.',
    'The first confirmed planet around a Sun-like star was discovered in 1995. This hot Jupiter circles its star in just a few days.'],
  ['kepler-186f', 'Kepler-186 f', 177.594, 129.9441, 0.432,
    'Мир размером с Землю в системе красного карлика. Количество получаемого света допускает существование жидкой воды при подходящей атмосфере. Наличие воды не установлено.',
    'An Earth-sized world orbiting a red dwarf. The amount of light it receives could allow liquid water with a suitable atmosphere. Water has not been confirmed.'],
  ['hd209458b', 'HD 209458 b', 48.3016, 3.52474859, 0.04707,
    'Горячий газовый гигант проходит перед звездой. Сравнение спектров во время прохождения и вне его позволяет исследовать газовую оболочку планеты.',
    'This hot gas giant crosses its star. Comparing spectra during and outside a transit reveals properties of its atmosphere.'],
  ['k2-18b', 'K2-18 b', 38.0266, 32.939623, 0.1429,
    'Планета крупнее Земли и меньше Нептуна. Свет звезды, прошедший через её атмосферу, даёт сведения о составе газов. Условия на поверхности пока неизвестны.',
    'This planet is larger than Earth and smaller than Neptune. Starlight passing through its atmosphere carries information about the gases there. Surface conditions remain uncertain.'],
  ['tess-d', 'TOI-700 d', 31.1265, 37.423457, 0.1642,
    'Космическая обсерватория TESS нашла планету у небольшой холодной звезды. Регулярные ослабления света позволяют измерить длительность её года.',
    'TESS found this planet orbiting a small cool star. Repeating dips in starlight reveal how long its year lasts.'],
  ['kepler-22b', 'Kepler-22 b', 194.642, 289.863876, 0.812,
    'Космический телескоп «Кеплер» обнаружил эту планету по прохождениям перед звездой. Её орбита расположена в обитаемой зоне. Для оценки климата нужно знать и свойства атмосферы.',
    'Kepler detected this planet as it passed in front of its star. Its orbit lies in the habitable zone. Climate also depends on the atmosphere.'],
  ['kepler-16b', 'Kepler-16 b', 75.0852, 228.776, 0.7048,
    'Эта планета обращается сразу вокруг двух звёзд. Время её прохождений зависит от движения обеих звёзд вокруг общего центра масс.',
    'This world orbits two stars. Its transit times depend on the motion of both stars about their common centre of mass.'],
  ['55cnc-e', '55 Cnc e', 12.5855, 0.7365474, 0.01544,
    'В этой системе год планеты короче земных суток. Из-за близости к звезде её дневная сторона очень сильно нагрета.',
    'A year on this planet lasts less than an Earth day. Its proximity to the star makes its dayside extremely hot.'],
]

export function exoplanets(lang: Language): SolarObject[] {
  return systems.map(([id, name, pc, periodDays, hostAxis, ru, en]) => ({
    id, kind: 'exoplanet', rank: 2, au: pc * PC, periodDays, hostAxis,
    title: wikiTitles[id]![lang === 'ru' ? 0 : 1], description: lang === 'ru' ? ru : en,
    source: 'https://exoplanetarchive.ipac.caltech.edu/overview/' + encodeURIComponent(name),
  }))
}
