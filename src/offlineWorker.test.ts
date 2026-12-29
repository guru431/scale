import {it,expect,vi} from 'vitest'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {createHash} from 'node:crypto'

type Handler=(event:{waitUntil:(p:Promise<void>)=>void;data?:string;ports?:{postMessage:(data:unknown)=>void}[]})=>void
const script=readFileSync('scripts/worker.js','utf8')
function harness() {
  const handlers:Record<string,Handler>={}
  const messages:{state:string;reason?:string}[]=[]
  const file='/licenses.txt'
  const cache= new Map<string,Response>()
  const put=vi.fn(async(k:string,r:Response)=>{cache.set(k,r)})
  const fetch=vi.fn(async()=>new Response('valid',{headers:{'content-type':'text/plain'}}))
  const self={location:{href:'https://example.test/sw.js'},addEventListener:(key:string,h:Handler)=>{handlers[key]=h},
    clients:{matchAll:async()=>[{postMessage:(data:typeof messages[number])=>messages.push(data)}]}}
  const api={open:async()=>({put,match:async(k:string)=>cache.get(k)?.clone(),delete:async(k:string)=>cache.delete(k)}),keys:async()=>[]}
  const hash=createHash('sha256').update('valid').digest('hex')
  runInNewContext(script,{hashes:{[file]:hash},cacheName:'scale-1234567890abcdef',sizes:{[file]:5},self,
    URL,Response,Blob,Headers,AbortController,crypto,caches:api,fetch,setTimeout,clearTimeout})
  async function send(event:string,data?:string) {
    let promise:Promise<void>|undefined
    const reply=vi.fn()
    handlers[event]!({waitUntil:p=>{promise=p},data,ports:[{postMessage:reply}]})
    await promise
    return reply.mock.calls[0]?.[0]
  }
  return {send,cache,put,fetch,messages,file}
}

it('reports storage quota without activating partial files',async()=>{
  const {send,put,messages}=harness()
  put.mockRejectedValueOnce(new DOMException('Full','QuotaExceededError'))
  await expect(send('install')).rejects.toThrow()
  expect(messages.at(-1)).toMatchObject({state:'error',reason:'quota'})
})

it('rejects empty success responses, retries once and merges simultaneous repairs after a late Pause',async()=>{
  const {send,cache,file,fetch}=harness()
  fetch.mockResolvedValueOnce(new Response(null,{status:204}))
  await send('install')
  expect(fetch).toHaveBeenCalledTimes(2)
  await send('message','pause')
  cache.delete(file)
  const replies=await Promise.all([send('message','check'),send('message','repair'),send('message','repair')])
  for(const reply of replies) expect(reply).toMatchObject({state:'ready',count:1,remaining:0})
  expect(fetch).toHaveBeenCalledTimes(3)
})
