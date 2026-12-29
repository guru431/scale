import { useRecord } from './edition'
import { ArrowUpRight } from 'lucide-react'
import { article } from './data/edition'
import { wikiURL } from './data/micro'
import type { HistoryEvent } from './data/history'
import type { Language } from './language'
import { useLocale } from './locale'

type Extract = [text: string, revision?: number, translatedFrom?: Language]

export function WikiLinks({ titles }: { titles: readonly [string, string] }) {
  const { t, lang } = useLocale()
  return <span className="wiki-pair">{t.wikiLink}
    {([lang, lang === 'ru' ? 'en' : 'ru'] as const).map(code => {
      const title = titles[code === 'ru' ? 0 : 1]
      return <a key={code} href={wikiURL(title, code)} hrefLang={code} title={title} target="_blank" rel="noreferrer">
        {code.toUpperCase()}<ArrowUpRight />
      </a>
    })}
  </span>
}

export function Reading({ event }: { event: HistoryEvent }) {
  const { t, lang } = useLocale()
  const { record: reading, retry } = useRecord<Extract>(lang, event)
  const link = article(event, lang)
  return <>
    <a className="wiki-link" href={link} hrefLang={lang} target="_blank" rel="noreferrer">
      {t.wikiLink} <ArrowUpRight />
    </a>
    {event.description && <p>{event.description}</p>}
    {event.datingSource && <a href={event.datingSource} target="_blank" rel="noreferrer">{t.source} · {t.calendar} <ArrowUpRight /></a>}
    {reading === undefined && <p role="status">{t.readingArticle}</p>}
    {reading === null && <p role="alert">{t.readIssue} <button className="text-button" onClick={retry}>{t.retry}</button></p>}
    {reading && <section className="reading-text">
      {event.description && <h3>{event.wiki[lang === 'ru' ? 0 : 1]}</h3>}
      {reading[0].split('\n').map((paragraph, i) => <p key={i}>{paragraph}</p>)}
      {reading[1] ? <small>
        <a href={article(event, reading[2] ?? lang) + '?oldid=' + reading[1]} target="_blank" rel="noreferrer">{reading[2] ? t.wikiTranslation : t.wikiLead}</a>
        {' · '}<a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>
      </small> : <small><a href={event.source} target="_blank" rel="noreferrer">{t.factsSource}</a> · CC0</small>}
    </section>}
  </>
}
