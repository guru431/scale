import { createRoot } from 'react-dom/client'
import '@fontsource-variable/onest'
import './styles.css'
import './panels.css'
import './solar.css'
import './responsive.css'
import './space/space.css'
import { App, sectionFromHash } from './App'
import { loadCatalog } from './catalog'

async function start() {
  const link = new URLSearchParams(location.search)
  await loadCatalog(link.has('item') ? 'all' : sectionFromHash())
  createRoot(document.getElementById('root')!).render(<App />)
}
void start()
