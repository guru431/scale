import type { Lesson } from '../library'
import type { Language } from '../language'

export const tours = [
  [['history/galileo', 'timeToOrbit'], ['solar/ganymede', 'orbitToTime'], ['history/juice', 'juiceQuestion']],
  [['history/voyager', 'voyageQuestion'], ['history/heliopause', 'boundaryQuestion'], ['solar/voyager-1', 'probeQuestion']],
] as const

const stories=[
  ['Путь углерода','Carbon journey','solar/sun element/C micro/dna history/eukaryotes history/dna',
    'Где хранится наследственная информация клетки?','Where does a cell store genetic information?','В ДНК. Углерод входит в состав её нуклеотидов.','In DNA. Carbon is part of its nucleotides.'],
  ['Миры воды','Water worlds','micro/water history/water history/indus solar/europa',
    'Почему Европа относится к спутникам?','Why is Europa a moon?','Она обращается вокруг Юпитера.','It orbits Jupiter.'],
  ['Как увидеть далёкое','Seeing far away','micro/photon history/cambrian history/galileo solar/jupiter',
    'Что переносит свет от Юпитера?','What carries light from Jupiter?','Фотоны.','Photons.'],
  ['От камня до Луны','From stone to the Moon','micro/atom history/moon history/oldowan history/apollo11 solar/moon',
    'Что было раньше, рождение Луны или олдован?','Which came first, the Moon or Oldowan tools?','Луна сформировалась за миллиарды лет до появления людей.','The Moon formed billions of years before humans.'],
  ['Земля в космосе','Earth in space','micro/proton history/earth history/gagarin solar/earth',
    'Что означает 1 а.е. на шкале?','What does 1 AU represent on the ruler?','Примерную большую полуось орбиты Земли.','Approximately the semi-major axis of Earth’s orbit.'],
] as const

export function guided(lang:Language):Lesson[] {
  const i=lang==='ru'?0:1
  return stories.map(row=>{
    const ids=row[2].split(' ')
    return {name:row[i],steps:ids.map((target,n)=>({target,
      question:n===ids.length-1 ? row[i?4:3] : '',answer:n===ids.length-1 ? row[i?6:5] : ''}))}
  })
}
