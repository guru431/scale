import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { readFileSync, readdirSync } from 'node:fs'

// Keep large readings out of the search and gallery bundles.
function galleryIndex() {
  const flags:Record<string,number> = {}
  for (const section of ['history','humanity']) {
    for (const lang of ['ru','en','media']) {
      if (section==='humanity' && lang==='media') continue
      const path = 'public/'+section+'/'+lang
      for (const file of readdirSync(path)) {
        const block:Record<string,string[]> = JSON.parse(readFileSync(path+'/'+file,'utf8'))
        for (const [id,row] of Object.entries(block)) {
          if (lang==='media' || row[0].length>=300) flags[id]=(flags[id]??0) | (lang==='media' ? 4 : lang==='ru' ? 1 : 2)
        }
      }
    }
  }
  // Store Wikidata numbers in groups, without repeating a string key and flag per row.
  const grouped:number[][] = Array.from({length:8},()=>[])
  const local:Record<string,number> = {}
  for (const [id,bits] of Object.entries(flags)) {
    if (/^Q\d+$/.test(id)) grouped[bits].push(Number(id.slice(1)))
    else local[id]=bits
  }
  return `const flags=${JSON.stringify(local)}
    JSON.parse('${JSON.stringify(grouped)}').forEach((ids,bits)=>{for(const n of ids) flags['Q'+n]=bits})
    export default flags`
}

export default defineConfig({
  plugins: [react(), {
    name:'gallery-index',
    resolveId(id) { if (id==='virtual:gallery') return '\0virtual:gallery' },
    load(id) { if (id==='\0virtual:gallery') return galleryIndex() },
  }],
  build: {
    rolldownOptions: {
      output: {
        // Keep the large snapshots separately cacheable, also on simultaneous cold starts.
        codeSplitting: { groups: [
          { name: 'events', test: /[\\/](history|early\.en|late\.en)\.ts$/, priority: 2 },
          { name: 'catalog', test: /src[\\/]data[\\/]/ },
        ] },
      },
    },
  },
  test: { include: ['src/**/*.test.ts'], testTimeout: 30_000 },
})
