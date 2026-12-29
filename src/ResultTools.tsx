import { useMemo, useState } from 'react'
import { useLocale } from './locale'
import type { Library } from './library'
import type { Hit } from './search'
import { catalogueCsv, type Context } from './csv'
import { requestWorker } from './searchClient'
export { catalogueCsv }

export function ResultTools({ hits, context, library, checked, toggle, today }: {
  hits: Hit[]; context?: Context; library: Library; checked: string[]; toggle: (open:boolean) => void; today: number
}) {
  const { t, lang } = useLocale()
  const [selected, setDest] = useState(library.name)
  const [saved, confirm] = useState(false)
  const dest = library.collections.has(selected) ? selected : library.name
  const present = new Set(library.collections.get(dest))
  const duplicates = checked.filter(k => present.has(k)).length
  const count = useMemo(() => hits.reduce((n,h) => n + Number(!!h.item),0),[hits])
  async function download() {
    const link = document.createElement('a')
    const notes=library.lessons?.notes
    const csv = hits.length<1000 ? catalogueCsv(hits,lang,today,context,notes) :
      await requestWorker({kind:'csv',notes,keys:hits.filter(h=>h.item).map(h=>h.key),lang,today,context})
        .then(result=>result.csv,()=>catalogueCsv(hits,lang,today,context,notes))
    link.href = URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
    link.download = 'world-scale-' + lang + '.csv'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href),1000)
  }
  return <details className="result-tools" onToggle={e => toggle(e.currentTarget.open)}>
    <summary>{t.multiTools}</summary>
    <div className="quick">
      <button disabled={!count} onClick={download}>CSV · {t.allRows} · {count}</button>
      <select aria-label={t.destination} value={dest} onChange={e => { setDest(e.target.value); confirm(false) }}>
        {[...library.collections].map(([key,ids]) => <option key={key} value={key} disabled={!ids}>{key || t.defaultCollection}</option>)}
      </select>
      <button disabled={!library.collections.get(dest) || checked.length === duplicates} onClick={async () => {
        confirm(await library.merge(checked,false,true,dest))
      }}>{t.saveSelected} · {checked.length}</button>
    </div>
    <small role="status">{t.checkedOnly} · {checked.length} · {t.newCount} {checked.length-duplicates} · {t.duplicates} {duplicates}
      {saved && checked.length > 0 && duplicates === checked.length && ' · '+t.localSaved}</small>
  </details>
}
