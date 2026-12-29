import { useEffect, useMemo, useState } from 'react'
import { catalogReady, keyFor, type Item } from './catalog'
import type { Context } from './csv'
import type { Language } from './language'
import { search, type Hit } from './search'

export type Job = {lang:Language;today:number} & (
  {kind:'csv';notes?:Record<string,string>;keys:string[];context?:Context} |
  {kind:'query';keys?:string[];value:string;bands:boolean;human:boolean}
)
let worker:Worker | undefined, previous:Item[] | undefined, id=0
const waiting = new Map<number,{done:(result:{rows:Hit[];csv:string})=>void;fail:()=>void;kind:Job['kind']}>()

export function requestWorker(job:Job,source?:Item[]) {
  return new Promise<{rows:Hit[];csv:string}>((done,fail)=>{
    if (!worker) {
      worker=new Worker(new URL('./search.worker.ts',import.meta.url),{type:'module'})
      worker.onmessage=({data})=>{
        const entry=waiting.get(data.id)
        waiting.delete(data.id)
        if (data.error) entry?.fail()
        else entry?.done(data)
      }
      worker.onerror=()=>{
        for (const entry of waiting.values()) entry.fail()
        waiting.clear()
        worker?.terminate()
        worker=previous=undefined
      }
    }
    if (job.kind==='query') {
      for (const [seq,entry] of waiting) if(entry.kind==='query') waiting.delete(seq)
      if (source!==previous) job.keys=source?.map(keyFor)
      previous=source
    }
    waiting.set(++id,{done,fail,kind:job.kind})
    worker.postMessage({...job,id})
  })
}

export function useSearch(source:Item[],value:string,lang:Language,bands:boolean,human:boolean,today:number) {
  const [result,set]=useState<{query:object; hits:Hit[]}>()
  const query=useMemo(()=>({source,value,lang,bands,human,today}),[source,value,lang,bands,human,today])
  const asyncSearch=!!value && source.length>3000 && catalogReady('all')
  const byKey=useMemo(()=>source.length>3000 ? new Map(source.map(item=>[keyFor(item),item])) : undefined,[source])
  const local=()=>search(source,value,lang,bands,human?today:undefined,today)
  useEffect(()=>{
    if(!asyncSearch) return
    let alive=true
    requestWorker({kind:'query',value,lang,bands,human,today},source).then(({rows})=>{
      if(!alive) return
      for(const hit of rows) hit.item=byKey?.get(hit.key)
      set({query,hits:rows})
    },()=>{ if(alive) set({query,hits:local()}) })
    return ()=>{alive=false}
  },[query,asyncSearch])
  const simple=useMemo(()=>asyncSearch ? [] : local(),[query,asyncSearch])
  return {hits:asyncSearch && result?.query===query ? result.hits : simple,pending:asyncSearch && result?.query!==query}
}
