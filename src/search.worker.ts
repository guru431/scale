import { catalogs, loadCatalog, type Item } from './catalog'
import { catalogueCsv } from './csv'
import { search, type Hit } from './search'
import type { Job } from './searchClient'

let latest = 0
let source:Item[] = []
let keys:string[]=[]
let sourceVersion=0
let pending:Promise<void> | undefined
self.onmessage = async ({data}:{data:Job & {id:number}})=>{
  const {id,lang,today}=data
  if (data.kind==='query') {
    latest=id
    if (data.keys) { keys=data.keys; sourceVersion++ }
  }
  try {
    await (pending ??= loadCatalog('all').catch(e=>{pending=undefined;throw e}))
    const {eventById,byId,microById}=catalogs[lang]
    const resolve=(key:string)=>key.startsWith('history/') ? eventById.get(key.slice(8)) :
      key.startsWith('solar/') ? byId.get(key.slice(6)) : microById.get(key.slice(6))
    if (data.kind==='csv') {
      const rows=data.keys.map(key=>({key,item:resolve(key)} as Hit))
      const csv=catalogueCsv(rows,lang,today,data.context,data.notes)
      self.postMessage({id,csv})
      return
    }
    if (latest!==id) return
    if (sourceVersion) {
      source=keys.map(k=>resolve(k)!)
      sourceVersion=0
    }
    const rows: Hit[]=[]
    for(let i=0;i<source.length;i+=4096) {
      const part=search(source.slice(i,i+4096),data.value,lang,!i && data.bands,!i && data.human ? today : undefined,today)
      for(const row of part) { delete row.item; rows.push(row) }
      if (i%16384===0) await new Promise(done=>setTimeout(done,0))
      if (latest!==id) return
    }
    self.postMessage({id,rows:rows.sort((a,b)=>a.rank-b.rank)})
  } catch { self.postMessage({id,error:true}) }
}
