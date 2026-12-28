import { createRoot } from 'react-dom/client'
import '@fontsource-variable/onest'
import './styles.css'
import './panels.css'
import './solar.css'
import './responsive.css'
import { App } from './App'
import { initialLanguage, words } from './language'

createRoot(document.getElementById('root')!).render(<App />)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/sw.js').catch(error => console.error(words[initialLanguage()].offlineError, error))
}
