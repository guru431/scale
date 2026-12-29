const startup = document.getElementById('startup')
const params = new URLSearchParams(location.search)
let savedLanguage
try { savedLanguage = localStorage.getItem('world-scale-language') } catch {}
const language = [params.get('lang'), savedLanguage, ...[params.get('launch') || '', ...navigator.languages]
  .map(tag => tag.split('-')[0].toLowerCase())].find(tag => tag === 'ru' || tag === 'en') || 'ru'
const english = language === 'en'
document.documentElement.lang = language
document.title = english ? 'World Scale' : 'Шкала мира'
document.querySelector('meta[name=apple-mobile-web-app-title]').content = document.title
if (english) {
  document.querySelector('meta[name=description]').content = "Explore the history of Earth and humanity, the inner workings of a cell and space from the Sun to the observable horizon."
  document.querySelector('link[rel=manifest]').href = '/manifest.en.webmanifest'
}
startup.querySelector('button').addEventListener('click', () => location.reload())
for (const link of startup.querySelectorAll('a')) link.search = '?lang=' + language
startup.querySelector('p').textContent = english ? 'Loading World Scale…' : 'Загружаем «Шкалу мира»…'
function failed() {
  if (!startup.isConnected) return
  startup.querySelector('p').textContent = english ? 'Could not load the atlas. Retry or open another section.' : 'Не удалось загрузить атлас. Повторите попытку или откройте другой раздел.'
  startup.querySelector('progress').hidden = true
  startup.querySelector('button').hidden = false
}
window.addEventListener('error', event => {
  if (event.target instanceof HTMLScriptElement || event.target instanceof HTMLLinkElement && event.target.rel === 'stylesheet' || event.error) failed()
}, true)
window.addEventListener('unhandledrejection', failed)
window.addEventListener('hashchange', () => { if (startup.isConnected) location.reload() })
