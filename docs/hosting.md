# Static hosting · Статический хостинг

[English](#english) · [Русский](#русский)

## English

Use this checklist only for a deployment or rollback the owner has requested. For a local session, follow the [quick start](../README.md#quick-start).

1. Run `npm run test:full` with Chromium installed. Keep the previous working build available for rollback.
2. Serve the complete `dist/` directory at the root of an HTTPS origin, for example `https://atlas.example.org/`. The manifests, icons, images and [service worker](../src/main.tsx) use absolute paths from `/`. A dedicated subdomain works.
3. Switch the whole build together. Allow browsers to revalidate `index.html` and `sw.js` on each visit. The [build script](../scripts/offline.mjs) derives the cache name from the files and the [worker template](../scripts/worker.js).
4. Close all tabs and installed app windows using the previous version. Open the site online, check both languages and wait for **Help → Available offline**. Disconnect, reload and test both scales, the map and a bookmark. External references need a connection.

To roll back, restore the complete previous build, including its matching worker and assets. Repeat step 4, including a check in a browser that used the newer version. Keep the same origin to retain local bookmarks.

## Русский

Применяйте этот порядок только для выкладки или отката по поручению владельца. Для локальной работы достаточно [быстрого старта](../README.ru.md#быстрый-старт).

1. Установите Chromium и выполните `npm run test:full`. Сохраните доступ к предыдущей рабочей сборке для отката.
2. Раздавайте содержимое `dist/` из корня сайта по HTTPS, например `https://atlas.example.org/`. Манифесты, значки, изображения и [service worker](../src/main.tsx) используют абсолютные пути от `/`. Подойдёт отдельный поддомен.
3. Переключите сборку целиком. Разрешите браузеру проверять обновления `index.html` и `sw.js` при каждом открытии. [Скрипт сборки](../scripts/offline.mjs) вычисляет имя кеша по содержимому файлов и [шаблону service worker](../scripts/worker.js).
4. Закройте все вкладки и окна установленного приложения с прежней версией. Откройте сайт с сетью, проверьте оба языка и дождитесь отметки **Справка → Доступно без интернета**. Отключите сеть, перезагрузите страницу, проверьте обе шкалы, карту и закладку. Для перехода к внешним источникам нужна сеть.

Для отката верните предыдущую сборку целиком, включая соответствующие ей service worker и ресурсы. Повторите шаг 4 в том числе в браузере, который уже открывал новую версию. Сохраните протокол, домен и порт, чтобы остались доступны местные закладки.
