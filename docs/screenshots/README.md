# World Scale screenshots · Снимки «Шкалы мира»

[English](#english) · [Русский](#русский) · [capture.mjs](capture.mjs)

## English

These PNGs come from the local production build. [The English page](../../README.md#gallery) uses `en/` and [the Russian page](../../README.ru.md#галерея) uses this directory. The script replaces all 34 files. Check for local changes first.

Use Node.js 24.x or ≥26 and npm in the repository root. Start a preview in one terminal. Skip the Chromium installation if the browser is already available.

```sh
npm ci
npm exec -- playwright install chromium --only-shell
npm run build
npm run preview
```

With the preview at `http://127.0.0.1:4173/`, run the following in a second terminal at the repository root. The [Windows installation option](../../README.md#checks) works too.

```sh
node docs/screenshots/capture.mjs
```

The script uses fresh Chromium contexts, the bundled atlas and fictional browsing sessions. It creates two sample bookmarks through the interface. It fixes the clock at 12:00 UTC on 29 December 2026 in the Europe/Moscow time zone, starts the download in **View → Offline**, waits for verification, disconnects and reloads before capture. No personal profile or external account is needed.

## Русский

Снимки сделаны на локальной сборке для размещения. [Русская страница](../../README.ru.md#галерея) использует PNG из этого каталога, [английская](../../README.md#gallery) — из `en/`. Скрипт заменит все 34 файла. Сначала проверьте, нет ли в них чужих правок.

Из корня проекта с Node.js 24.x или ≥26 и npm выполните [команды выше](#english). Если Chromium уже установлен, пропустите его установку. Для Windows есть [вариант с локальным браузером](../../README.ru.md#проверки). Оставьте `npm run preview` на `http://127.0.0.1:4173/` и запустите `node docs/screenshots/capture.mjs` во втором терминале из того же каталога.

Скрипт открывает встроенный каталог в чистых сеансах Chromium и создаёт две тестовые закладки через интерфейс. Время зафиксировано на 29 декабря 2026 года, 12:00 UTC, часовой пояс браузера — Europe/Moscow. Перед съёмкой скрипт запускает загрузку через **Вид → Без сети**, дожидается проверки, отключает сеть и перезагружает страницу. Личные профили и внешние аккаунты не используются.

## Frames · Кадры

| PNG | English | Русский |
| --- | --- | --- |
| `history.png` | Open `/?lang=en` at the Jurassic Period. | Откройте `/?lang=ru` на юрском периоде. |
| `humanity.png` | Select Humanity, take the shot and return to Earth. | Выберите «Человек», сделайте снимок и вернитесь к разделу «Земля». |
| `map.png` | Today → Worldwide → Europe, before applying. | Сегодня → Вся Земля → Европа, до применения фильтра. |
| `playback.png` | Time on the map → third event in the area. | Время на карте → третье событие в области. |
| `distances.png` | Apply, match the list total to the region count, then open Space. | Примените фильтр, сверьте итог в списке со счётчиком на карте и откройте «Космос». |
| `oort.png` | Select Oort Cloud in the bottom bar. | Выберите «Облако Оорта» внизу. |
| `galaxy.png` | Open 3D and select Milky Way. | Откройте 3D и выберите «Млечный Путь». |
| `web.png` | Select Cosmic web in the bottom bar. | Выберите «Космическая паутина» внизу. |
| `jupiter.png` | Follow the [Ganymede example](../../README.md#quick-start), close the card and choose Inner orbits. | Пройдите [пример с Ганимедом](../../README.ru.md#быстрый-старт), закройте карточку и выберите «Ближние орбиты». |
| `micro.png` | Open Cell at the animal cell. | Откройте раздел «Клетка» на рисунке животной клетки. |
| `zoom.png` | Cell to proton → Nucleosome. | От клетки до протона → Нуклеосома. |
| `parallel.png` | Humanity → View → States and rulers. | Человек → Вид → Государства и правители. |
| `light.png` | Humanity → View → Light travel. | Человек → Вид → Путешествие света. |
| `ruler.png` | Space → View → 3D ruler. | Космос → Вид → Линейка 3D. |
| `gallery.png` | Space → View → Gallery → Galaxies → Hubble images → RU and EN articles. | Космос → Вид → Галерея → Галактики → Снимки «Хаббла» → Статьи RU и EN. |
| `phone.png` | Open Earth in a fresh phone session. | Откройте раздел «Земля» в новом сеансе телефона. |
| `bookmarks.png` | Save Jupiter’s moons and Ganymede, reload and open Bookmarks. | Сохраните «Спутники Юпитера» и Ганимед, перезагрузите страницу и откройте «Закладки». |

Desktop uses 1440 × 900 pixels. The touch viewport is 390 × 844 CSS pixels at 2× density, producing 780 × 1688 PNGs. Open each original and both rendered galleries. Check the language, labels, margins and image credits. Exclude private information, credentials and internal addresses. Stop the preview with `Ctrl+C`.

На компьютере размер кадра — 1440 × 900. Сенсорное окно телефона — 390 × 844 CSS-пикселя с плотностью 2×, размер PNG — 780 × 1688. Откройте каждый оригинал и обе галереи в режиме просмотра. Проверьте язык, подписи, края экрана и авторство изображений. Исключите личные данные, секреты и внутренние адреса. Остановите предпросмотр сочетанием `Ctrl+C`.
