import { test, expect } from '@playwright/test'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import type { AddressInfo } from 'node:net'

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-29T12:00:00Z'))
})

test('localized installed start, shortcuts, cache loss and recovery', async ({ context, page }) => {
  await page.goto('/?lang=en')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  const manifest = await page.evaluate(async () => (await fetch('/manifest.en.webmanifest')).json())
  await context.setOffline(true)
  for (const url of [manifest.start_url, ...manifest.shortcuts.map((s: {url: string}) => s.url), '/index.html?lang=en#distances']) {
    await page.goto(url)
    await expect(page.locator('h1')).toHaveText(url.endsWith('#distances') ? 'Solar System' : 'Jurassic Period')
  }
  await page.getByText('RU', {exact:true}).click()
  await page.goto(manifest.start_url)
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru')
  await page.evaluate(async () => {
    const cache = await caches.open((await caches.keys())[0])
    await cache.delete('/licenses.txt')
  })
  await page.locator('.menu').click()
  await page.getByText('Без сети', {exact:false}).first().click()
  await expect(page.locator('.offline')).toContainText('Офлайн-режим недоступен')
  await context.setOffline(false)
  await expect(page.locator('.offline')).toContainText('Доступно без интернета')
  expect(await page.evaluate(async () => !!(await caches.match('/licenses.txt')))).toBe(true)
})

for (const ext of ['css','js']) test('map ' + ext + ' failure leaves the atlas usable and retries in place', async ({browser}) => {
  const page = await browser.newPage({serviceWorkers: 'block', locale: 'ru-RU'})
  await page.clock.setFixedTime(new Date('2026-12-29T12:00:00Z'))
  const route = '**/RegionMap-*.' + ext
  await page.route(route, r => r.abort())
  await page.goto('/?lang=ru')
  await page.getByRole('button', {name:'Сегодня', exact:true}).click()
  await page.locator('.map').click()
  await expect(page.getByRole('status')).toContainText('Не удалось загрузить карту')
  await expect(page.locator('.focus-value')).toHaveText('Сегодня')
  await page.unroute(route)
  await page.getByText('Повторить').click()
  await expect(page.locator('.region-map-surface')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.focus-value')).toHaveText('Сегодня')
  await page.close()
})

test('failed installation, retry and A → B → A with existing clients', async ({ context, page }) => {
  const html = readFileSync('dist/index.html','utf8')
  const worker = readFileSync('dist/sw.js','utf8')
  const a = html.match(/scale-[0-9a-f]{16}/)![0], b = 'scale-bbbbbbbbbbbbbbbb'
  const hash = (s: string) => createHash('sha256').update(s).digest('hex')
  const types: Record<string,string> = { js: 'application/javascript', css: 'text/css', html: 'text/html', webp: 'image/webp',
    woff2: 'font/woff2', svg: 'image/svg+xml', webmanifest: 'application/manifest+json', png: 'image/png' }
  let version = a, fail = true
  const server = createServer((req, res) => {
    const path = new URL(req.url!, 'http://localhost').pathname
    const name = path === '/' ? '/index.html' : path
    if (!/^\/[\w./-]+$/.test(name) || name.includes('..') || (fail && name === '/licenses.txt')) { res.writeHead(503).end(); return }
    const document = html.replace(a, version)
    res.setHeader('content-type', types[name.split('.').pop()!] || 'text/plain')
    res.setHeader('cache-control', 'no-store')
    try {
      res.end(name === '/sw.js' ? worker.replace(a, version).replace(hash(html),hash(document)) :
        name === '/index.html' ? document : readFileSync('dist' + name))
    } catch { res.writeHead(404).end() }
  })
  await new Promise<void>(resolve => server.listen(0,'127.0.0.1', resolve))
  const url = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/?lang=en'
  try {
    await page.goto(url)
    await page.locator('.menu').click()
    await page.locator('.view-dialog .row').filter({ hasText: 'Offline' }).click()
    await expect(page.locator('.offline')).toContainText('Offline mode unavailable')
    fail = false
    await page.getByText('Retry').click()
    await expect(page.locator('.offline')).toContainText('Available offline', {timeout: 10000})
    let client = page
    for (const target of [b, a]) {
      version = target
      await client.evaluate(async () => { await (await navigator.serviceWorker.ready).update() })
      await client.waitForFunction(async () => !!(await navigator.serviceWorker.ready).waiting)
      await expect(client.locator('meta[name=build]')).not.toHaveAttribute('content', version)
      await client.close()
      // Chromium may keep the old controller until the closed client is released.
      await expect.poll(async () => {
        for (const sw of context.serviceWorkers()) {
          const names = await sw.evaluate(() => caches.keys()).catch(() => [])
          if (names.length === 1 && names[0] === target) return true
        }
        return false
      }).toBe(true)
      client = await context.newPage()
      await client.clock.setFixedTime(new Date('2026-12-29T12:00:00Z'))
      await client.goto(url)
      await expect(client.locator('meta[name=build]')).toHaveAttribute('content', version)
      await client.locator('.menu').click()
      await client.locator('.view-dialog .row').filter({hasText:'Offline'}).click()
      await expect(client.locator('.offline')).toContainText('Available offline')
      await expect(client.locator('.offline')).toContainText('Cache · ' + version)
      await context.setOffline(true)
      await client.reload()
      await expect(client.locator('h1')).toHaveText('Jurassic Period')
      await expect(client.locator('meta[name=build]')).toHaveAttribute('content', version)
      await context.setOffline(false)
    }
  } finally { server.close(); server.closeAllConnections() }
})
