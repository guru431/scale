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
      for (const file of readdirSync(path).sort()) {
        const block:Record<string,string[]> = JSON.parse(readFileSync(path+'/'+file,'utf8'))
        for (const [id,row] of Object.entries(block)) {
          if (lang==='media' || row[0]!.length>=300) flags[id]=(flags[id]??0) | (lang==='media' ? 4 : lang==='ru' ? 1 : 2)
        }
      }
    }
  }
  return JSON.stringify(flags)
}

export default defineConfig(({command,mode})=>({
  plugins: [react(), {
    name:'gallery-index',
    resolveId(id) { if (id==='virtual:gallery') return '\0virtual:gallery' },
    configureServer(server) {
      server.middlewares.use('/gallery.json', (_,res) => {
        res.setHeader('Content-Type','application/json')
        res.end(galleryIndex())
      })
    },
    load(id) {
      if (id!=='\0virtual:gallery') return
      if (mode==='test') return 'export default '+JSON.stringify(galleryIndex())
      if (command==='serve') return 'export default "/gallery.json"'
      const ref = this.emitFile({ type:'asset', name:'gallery.json', source:galleryIndex() })
      return 'export default import.meta.ROLLUP_FILE_URL_'+ref
    },
  }],
  build: {
    assetsInlineLimit: 0,
    rolldownOptions: {
      output: {
        // Keep the large snapshots separately cacheable, also on simultaneous cold starts.
        codeSplitting: { groups: [
          { name: 'events', test: /[\\/](history|early\.en|late\.en)\.ts$/, priority: 2 },
          { name: 'solar-data', test: /src[\\/]data[\\/](solar(\.en)?|moons)\.ts$/, priority: 2, includeDependenciesRecursively: false },
          // Keep data used only by lazy views in their own chunks.
          { name: 'catalog', test: /src[\\/]data[\\/]/, tags: ['$initial'] },
        ] },
      },
    },
  },
  test: { include: ['src/**/*.test.ts'], testTimeout: 30_000 },
}))
