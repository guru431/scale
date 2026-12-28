import { createContext, useContext } from 'react'
import { catalogs } from './catalog'
import type { Language } from './language'

export const LanguageContext = createContext<Language>('ru')

export function useLocale() {
  return catalogs[useContext(LanguageContext)]
}
