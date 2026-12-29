import { createRoot } from 'react-dom/client'
import '@fontsource-variable/onest'
import './styles.css'
import './panels.css'
import './solar.css'
import './responsive.css'
import './space/space.css'
import { Suspense } from 'react'
import { Boundary } from './Boundary'
import { linkScope, needsHumanity } from './route'
import { App } from './App'
import { catalogs,loadCatalog } from './catalog'

async function start() {
  const url = new URL(location.href)
  const scope=linkScope(url)
  await loadCatalog(scope)
  if (scope==='history' && needsHumanity(url,catalogs.ru.eventById)) await loadCatalog('humanity')
  createRoot(document.getElementById('root')!).render(<Boundary><Suspense fallback={<progress/>}><App /></Suspense></Boundary>)
}
void start()
