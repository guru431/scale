# Static hosting · Статический хостинг

[English](#english) · [Русский](#русский)

## English

Use this checklist only for a deployment or rollback the owner has requested. For a local session, follow the [quick start](../README.md#quick-start).

1. Run `npm run test:full` with Chromium installed. Keep the previous working build available for rollback.
2. Serve the complete `dist/` directory at the root of an HTTPS origin, for example `https://atlas.example.org/`. The manifests, icons, images and [service worker registration](../src/offline.tsx) use absolute paths from `/`. A dedicated subdomain works. Serve HTML as `text/html`, JavaScript as `text/javascript` or `application/javascript`, and CSS as `text/css`. The worker checks content types and SHA-256 digests before reuse. A download with no data for 20 seconds is retried through **Retry**.
3. Switch the whole build together. Allow browsers to revalidate `index.html` and `sw.js` on each visit. The [build script](../scripts/offline.mjs) derives the cache name from the files and the [worker template](../scripts/worker.js).
4. Record the target `scale-…` printed by the build. In an existing profile, open the site online. Check **View → Offline**. On a new installation, select **Download for offline use**. Wait for verification to finish. If a worker is waiting, choose **Update now** or close all tabs and installed app windows for this origin, including background clients, and reopen online. Both the HTML version and active cache name must equal the recorded target. A ready message alone can describe the old build. Verify both languages, then disconnect, reload and recheck both identifiers, both scales, the map and a bookmark. External references need a connection.

The worker requires HTTP 200 with a body. For each extension use a MIME type from the table.

| EXT | Content-Type |
| --- | --- |
| .html | text/html |
| .css | text/css |
| .js | text/javascript, application/javascript |
| .json | application/json |
| .webmanifest | application/manifest+json, application/json |
| .png | image/png |
| .jpg | image/jpeg |
| .webp | image/webp |
| .svg | image/svg+xml |
| .woff2 | font/woff2 |
| .txt | text/plain |

To roll back, restore the complete previous build, including its matching worker and assets. Repeat step 4, including a check in a browser that used the newer version. Keep the same origin to retain local bookmarks.

## Русский

Применяйте этот порядок только для выкладки или отката по поручению владельца. Для локальной работы достаточно [быстрого старта](../README.ru.md#быстрый-старт).

1. Установите Chromium и выполните `npm run test:full`. Сохраните доступ к предыдущей рабочей сборке для отката.
2. Раздавайте содержимое `dist/` из корня сайта по HTTPS, например `https://atlas.example.org/`. Манифесты, значки, изображения и [регистрация service worker](../src/offline.tsx) используют абсолютные пути от `/`. Подойдёт отдельный поддомен. Выдавайте HTML как `text/html`, JavaScript как `text/javascript` или `application/javascript`, CSS как `text/css`. Перед повторным использованием worker проверит типы и контрольные суммы SHA-256. Если файл не передаёт данные 20 секунд, доступна команда **Повторить**.
3. Переключите сборку целиком. Разрешите браузеру проверять обновления `index.html` и `sw.js` при каждом открытии. [Скрипт сборки](../scripts/offline.mjs) вычисляет имя кеша по содержимому файлов и [шаблону service worker](../scripts/worker.js).
4. Запишите целевую метку `scale-…` из вывода сборки. В прежнем профиле откройте сайт с сетью и откройте **Вид → Без сети**. При первой установке нажмите **Скачать для работы без сети**. Дождитесь окончания проверки. Если worker в состоянии `waiting`, нажмите **Обновить сейчас** или закройте все вкладки и окна приложения этого адреса, включая фоновые клиенты, затем откройте сайт с сетью. Сверьте обе метки, HTML и активного кеша, с целевой. Отметка готовности может относиться к старой версии. Проверьте оба языка. Отключите сеть, перезагрузите страницу, снова сверьте метки, проверьте обе шкалы, карту и закладку. Для перехода к внешним источникам нужна сеть.

Для установки нужен ответ HTTP 200 с телом файла. Выберите для каждого расширения один из типов из таблицы.

| Расширение | Content-Type |
| --- | --- |
| .html | text/html |
| .css | text/css |
| .js | text/javascript, application/javascript |
| .json | application/json |
| .webmanifest | application/manifest+json, application/json |
| .png | image/png |
| .jpg | image/jpeg |
| .webp | image/webp |
| .svg | image/svg+xml |
| .woff2 | font/woff2 |
| .txt | text/plain |

Для отката верните предыдущую сборку целиком, включая соответствующие ей service worker и ресурсы. Повторите шаг 4 в том числе в браузере, который уже открывал новую версию. Сохраните протокол, домен и порт, чтобы остались доступны местные закладки.

### HTTP headers · Заголовки HTTP

Apply one variant to all responses on the atlas origin. Check the browser console after enabling [CSP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/style-src). The atlas uses local scripts, local stylesheets, local QR codes and optional Wikimedia thumbnails.

Выберите вариант для своего сервера. Примените его ко всем ответам атласа. Проверьте консоль браузера, работу поиска и загрузку миниатюр с Викисклада. Проверьте также запуск по HTTPS после отключения сети.

[Nginx](https://nginx.org/en/docs/http/ngx_http_headers_module.html) · server

```nginx
add_header Content-Security-Policy "default-src 'self'; base-uri 'none'; script-src 'self'; style-src 'self'; worker-src 'self'; object-src 'none'; frame-ancestors 'none'; img-src 'self' data: https://upload.wikimedia.org; form-action 'self'" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "no-referrer" always;
add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;
```

[Caddy](https://caddyserver.com/docs/caddyfile/directives/header) · Caddyfile

```caddyfile
header {
  Content-Security-Policy "default-src 'self'; base-uri 'none'; script-src 'self'; style-src 'self'; worker-src 'self'; object-src 'none'; frame-ancestors 'none'; img-src 'self' data: https://upload.wikimedia.org; form-action 'self'"
  X-Content-Type-Options "nosniff"
  Referrer-Policy "no-referrer"
  Permissions-Policy "camera=(), microphone=(), geolocation=()"
}
```

[Cloudflare Pages](https://developers.cloudflare.com/pages/configuration/headers/) · _headers

```text
/*
  Content-Security-Policy: default-src 'self'; base-uri 'none'; script-src 'self'; style-src 'self'; worker-src 'self'; object-src 'none'; frame-ancestors 'none'; img-src 'self' data: https://upload.wikimedia.org; form-action 'self'
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=()
```
