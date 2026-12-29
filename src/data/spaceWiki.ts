import type { Language } from '../language'
import type { SolarObject } from './solar'
import { spaceNames } from './indexes'
import constellations from './constellations.json'

export let wikiTitles = spaceNames()
export function refreshNames() { wikiTitles = spaceNames() }
export const skyNames: Record<string, string[]> = constellations

export function wikiURL(title: string, lang: Language) {
  return 'https://' + lang + '.wikipedia.org/wiki/' + encodeURIComponent(title.replaceAll(' ', '_')).replaceAll('%2F', '/')
}

export function hasDirectArticle({id}: SolarObject, lang: Language) {
  return !!wikiTitles[id]?.[lang === 'ru' ? 0 : 1] &&
    (lang !== 'ru' || !['2021-ph27','2023-kq14','2017-of201'].includes(id))
}

// The title dumps include redirects. A missing page must not become a guessed URL.
export function spaceWiki(body: SolarObject, lang: Language) {
  const i = lang === 'ru' ? 0 : 1
  const { id, parent, star, minor, deep } = body
  const direct = wikiTitles[id]?.[i]
  let title = direct
  let label: 'wikiLink' | 'wikiGroup' | 'wikiStars' = 'wikiLink'
  let term = ''
  if (!hasDirectArticle(body, lang)) {
    label = 'wikiGroup'
    if (star) {
      label = 'wikiStars'
      title = (i ? 'List of stars in ' : 'Список звёзд созвездия ') + skyNames[star[2]]?.[i]
      term = star[12] ? 'HD ' + star[12] : body.title
    } else if (minor) {
      const size = i ? 1000 : 100
      title = wikiTitles['list' + (Math.floor((minor[0] - 1) / size) * size + 1)]?.[i]
      term = String(minor[0])
    } else if (deep) {
      const n = Number(deep[0].split(' ')[1])
      title = wikiTitles['ngclist' + (Math.floor((n - 1) / 1000) * 1000 + 1)]?.[i]
      term = deep[0]
    } else if (parent) {
      title = (wikiTitles[parent + (body.kind === 'moon' ? '-moons' : '-rings')] ?? wikiTitles[parent])?.[i]
      term = body.title
    } else term = body.title
  }
  const fragment = term ? '#:~:text=' + encodeURIComponent(star?.[12] ? String(star[12]) : term) : ''
  const search = term && 'https://' + lang + '.wikipedia.org/wiki/Special:Search?search=' + encodeURIComponent(term)
  return { href: title ? wikiURL(title, lang) + fragment : search, label, search, term }
}
