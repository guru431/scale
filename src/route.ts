import type { Section } from './catalog'
import type { Scope } from './data/indexes'

export function sectionFromHash(hash = location.hash): Section {
  if (hash === '#humanity') return 'humanity'
  if (hash === '#depth') return 'depth'
  if (hash === '#micro' || hash.startsWith('#micro/')) return 'micro'
  return hash === '#distances' ? 'distances' : 'history'
}

export function linkScope({hash,searchParams}: URL): Scope {
  const section = sectionFromHash(hash)
  let time = section==='history' || section==='humanity', space = section==='distances'
  for (const id of [searchParams.get('item'), searchParams.get('compare')]) {
    if (id?.startsWith('history/')) time=true
    if (id?.startsWith('solar/')) space=true
  }
  try {
    const study=decodeView(searchParams)?.study
    if(study?.key==='lightSphere') return 'all'
    if(study?.key==='starRuler' || study?.key==='bridge') space=true
    if(study?.key==='parallel' || study?.key==='techTree') return space ? 'all' : 'humanity'
    if(study?.key==='lifeTree') time=true
  } catch { /* Invalid links fall back to their section. */ }
  return time && space ? 'all' : space ? 'distances' : time ? section==='history' ? 'history':'humanity' : section
}

// A global search may share a Humanity-only record over an Earth view.
export function needsHumanity(url:URL, loaded:ReadonlyMap<string,unknown>) {
  return ['item','compare'].some(param=>{
    const key=url.searchParams.get(param)
    return key?.startsWith('history/') && !loaded.has(key.slice(8))
  })
}

export function pageURL(href:string, section:Section, id?:string) {
  const url = new URL(href)
  for (const k of ['item','view','v','compare','share']) url.searchParams.delete(k)
  url.hash = section === 'micro' && id && id !== 'cell' ? 'micro/' + id : section
  return url
}

export function transition(nested:boolean,overlay:boolean,leavingScene:boolean,changed:boolean) {
  if (leavingScene) return 'capture'
  if (overlay || nested && changed) return 'replace'
  return changed ? 'push' : 'stay'
}

import type { Snapshot } from './library'
const fields=['section','target','focus','span','filters','region','day','parent','km','spread','model','study','table','reference','lat','lon']
export function encodeView(view:Snapshot) {
  return JSON.stringify(Object.fromEntries(Object.entries(view).map(([k,v])=>[fields.indexOf(k),v])))
}
export function decodeView(params:URLSearchParams):Snapshot {
  const raw=JSON.parse(params.get('view')??'null')
  if(params.get('v')!=='2' || !raw) return raw
  return Object.fromEntries(Object.entries(raw).map(([k,v])=>[fields[Number(k)],v])) as Snapshot
}
