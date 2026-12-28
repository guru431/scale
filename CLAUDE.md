# Шкала мира · World Scale

Двуязычный атлас (ru/en) на React, TypeScript и Vite. Для локальной работы нужны Node 24+ и npm.
После `npm ci` запускай `npm run dev`. PWA проверяй на production-сборке через `npm run preview`.

tests:
- targeted — `npm test -- <file>`
- fast — `npm test` (Vitest, 30 с на тест, без сети)
- full — `npm run test:full` (включает сборку и проверку в Chromium через Playwright)

Данные находятся в src/data, карта в src/map, локальные иллюстрации в public.
Тексты интерфейса находятся в src/language.ts. Обновляй обе языковые версии и сохраняй идентификаторы закладок.
Для дат и расстояний проверяй источники и сохраняй ссылки рядом с данными.
Оригиналы карт планет распространяются по CC BY 4.0, подробности в README.
