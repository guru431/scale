import { test, expect } from '@playwright/test'
import { install } from './install'
import { createServer } from 'node:http'
import { readFileSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import type { AddressInfo } from 'node:net'

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-29T12:00:00Z'))
})

test('pausing keeps verified files without activating a partial copy', async ({page}) => {
  await page.goto('/?lang=en#micro')
  await page.locator('.menu').click()
  await page.locator('.view-dialog .row').filter({hasText:'Offline'}).click()
  const other = await page.context().newPage()
  await other.clock.setFixedTime(new Date('2026-12-29T12:00:00Z'))
  await other.goto('/?lang=en#micro')
  await other.locator('.menu').click()
  await other.locator('.view-dialog .row').filter({hasText:'Offline'}).click()
  await page.locator('.offline select').selectOption('core')
  await page.locator('.download-offline').click()
  await page.waitForFunction(()=>Number(document.querySelector('progress')?.value)>10)
  await page.getByText('Pause download').click()
  await expect(page.locator('.offline strong')).toHaveText('Download paused')
  await expect(page.locator('.download-offline')).toBeEnabled()
  await expect(other.locator('.offline strong')).toHaveText('Download paused')
  const staged = await page.evaluate(async () => {
    const cache = await caches.open(document.querySelector<HTMLMetaElement>('meta[name=build]')!.content)
    return {count:(await cache.keys()).length,partial:!!await cache.match('/.incomplete'),active:!!navigator.serviceWorker.controller}
  })
  expect(staged.count).toBeGreaterThan(10)
  expect(staged).toMatchObject({partial:true,active:false})
  const downloaded:string[] = []
  page.context().on('request',req=>downloaded.push(req.url()))
  await page.locator('.download-offline').click()
  await expect(page.locator('.offline strong')).toHaveText('Available offline',{timeout:45000})
  await expect(other.locator('.offline strong')).toHaveText('Available offline',{timeout:15000})
  expect(downloaded.filter(url=>url.includes('/index.html'))).toEqual([])
})

test('localized installed start and shortcuts', async ({ context, page }) => {
  await page.goto('/?lang=en')
  await install(page)
  const manifest = await page.evaluate(async () => (await fetch('/manifest.en.webmanifest')).json())
  await context.setOffline(true)
  for (const url of [manifest.start_url, ...manifest.shortcuts.map((s: {url: string}) => s.url), '/index.html?lang=en#distances']) {
    await page.goto(url)
    await expect(page.locator('h1')).toHaveText(url.endsWith('#micro') ? 'Animal cell' : url.endsWith('#distances') ? 'Solar System' :
      url.endsWith('#humanity') ? 'Early apes' : url.endsWith('#depth') ? 'Earth in cross section' : 'Jurassic Period')
    if (url.endsWith('#depth')) {
      await page.reload()
      await expect(page.locator('.earth-ball canvas')).toBeVisible()
      await expect(page.locator('.depth-report h3')).toHaveText('Challenger Deep')
    }
    if (url.endsWith('#history') || url.endsWith('#humanity')) {
      await page.locator('.tree-launch').click()
      await expect(page.locator('.tree-study h2')).toHaveText(url.endsWith('#history') ? 'Tree of life' : 'Technology')
      await page.keyboard.press('Escape')
      await expect(page.locator('.study-dialog')).toHaveCount(0)
    }
    if (url.endsWith('#micro')) {
      await page.goto('/?launch=en#micro/higgs')
      await page.reload()
      await expect(page.locator('h1')).toHaveText('Higgs boson')
      await expect.poll(() => page.locator('.micro-figure img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0)
    }
  }
  await page.getByText('RU', {exact:true}).click()
  await page.goto(manifest.start_url)
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru')

  await page.goto('/?lang=en&v=1&item=history/acasta#history')
  await expect(page.locator('.detail-dialog .art-credit')).toContainText('Pedroalexandrade')
  await page.goto('/?lang=en#history')
  await page.locator('.menu').click()
  await page.locator('.view-dialog button').filter({hasText:'Earth’s poles'}).click()
  await expect(page.locator('.ancient-path')).toBeVisible()
})

test('cache loss and recovery after reconnecting', async ({ context, page }) => {
  await page.goto('/?lang=ru#humanity')
  await install(page)
  await page.evaluate(async () => {
    const cache = await caches.open(document.querySelector<HTMLMetaElement>('meta[name=build]')!.content)
    await cache.delete('/licenses.txt')
  })
  await context.setOffline(true)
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

for (const faults of [true,false]) test(faults ? 'resumes incomplete installations and validates updates' : 'A → B → A with existing clients', async ({ context, page }) => {
  test.setTimeout(60_000)
  const html = readFileSync('dist/index.html','utf8')
  const worker = readFileSync('dist/sw.js','utf8')
  const a = html.match(/scale-[0-9a-f]{16}/)![0], b = 'scale-bbbbbbbbbbbbbbbb'
  // The other offline tests install the full build. This server repeats the
  // install with deliberate faults, so keep the app shell, visible timeline images and fault targets.
  const header = worker.match(/^const cacheName = "[^"]+", hashes = (\{[^\n]+\}), bytes = \d+/)
  if (!header) throw new Error('Missing build manifest in dist/sw.js')
  const hashes: Record<string, string> = JSON.parse(header[1]!)
  const required = new Set(['/index.html', '/licenses.txt', '/scenes/triassic.webp',
    '/history/images/triassic-extinction.jpg', '/history/images/toarcian.jpg'])
  const files = Object.keys(hashes).filter(path => required.has(path) || path.startsWith('/assets/') &&
    (!path.endsWith('.json') || path.includes('/timeline-')))
  const fixtureHashes = Object.fromEntries(files.map(path => [path, hashes[path]]))
  const bytes = files.reduce((total, path) => total + statSync('dist' + path).size, 0)
  const fixtureWorker = worker.replace(header[0],
    `const cacheName = ${JSON.stringify(a)}, hashes = ${JSON.stringify(fixtureHashes)}, bytes = ${bytes}`)
  const hash = (s: string) => createHash('sha256').update(s).digest('hex')
  const types: Record<string,string> = { js: 'application/javascript', css: 'text/css', html: 'text/html', webp: 'image/webp',
    woff2: 'font/woff2', svg: 'image/svg+xml', webmanifest: 'application/manifest+json', png: 'image/png', jpg: 'image/jpeg', json: 'application/json' }
  const requests: string[] = []
  let version = a, fail = faults
  let broken = false, wrongType = false, stall = false
  let release: (() => void) | undefined
  const server = createServer((req, res) => {
    const path = new URL(req.url!, 'http://localhost').pathname
    const name = path === '/' ? '/index.html' : path
    if (!/^\/[\w./-]+$/.test(name) || name.includes('..') || (fail && name === '/licenses.txt')) { res.writeHead(503).end(); return }
    requests.push(name)
    if (name === '/scenes/triassic.webp') {
      if (broken) { res.writeHead(503).end(); return }
      if (stall) { release = () => res.end(); return }
    }
    const document = html.replace(a, version)
    res.setHeader('content-type', types[name.split('.').pop()!] || 'text/plain')
    if (wrongType && name.includes('RegionMap-') && name.endsWith('.js')) res.setHeader('content-type','text/plain')
    res.setHeader('cache-control', 'no-store')
    try {
      const code = fixtureWorker.replace(a, version).replace(hash(html),hash(document))
      res.end(name === '/sw.js' ? broken ? code.replace(/("\/scenes\/triassic.webp":")[a-f0-9]+/, '$1bad') :
        stall ? code.replace('controller.abort(), 20000',"controller.abort(), file.endsWith('triassic.webp') ? 800 : 20000") : code :
        name === '/index.html' ? document : readFileSync('dist' + name))
    } catch { res.writeHead(404).end() }
  })
  await new Promise<void>(resolve => server.listen(0,'127.0.0.1', resolve))
  const url = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/?lang=en'
  try {
    await page.goto(url)
    await page.locator('.menu').click()
    await page.locator('.view-dialog .row').filter({ hasText: 'Offline' }).click()
    await expect(page.locator('.offline')).toContainText('MB')
    await expect.poll(() => page.evaluate(() => caches.keys())).toEqual([])
    await page.locator('.download-offline').click()
    if (faults) {
    await expect(page.locator('.offline')).toContainText('Offline mode unavailable')
    await expect(page.locator('.offline')).toContainText('/licenses.txt')
    await expect.poll(() => page.evaluate(() => caches.keys())).toEqual([a,'scale-objects'])
    const staged = await page.evaluate(async a => {
      const cache = await caches.open(a)
      const files = (await cache.keys()).map(req => new URL(req.url).pathname)
      for (const f of files) if (f.includes('RegionMap-') || f.includes('triassic')) await cache.delete(f)
      return files.filter(f => f.includes('/assets/') && !f.includes('RegionMap-'))
    }, a)
    requests.length = 0
    fail = false
    wrongType = true
    await page.getByText('Retry').click()
    await expect(page.locator('.offline')).toContainText('Wrong content type')
    expect(requests.filter(f => staged.includes(f))).toEqual([])
    await page.evaluate(async a => (await caches.open(a)).delete('/scenes/triassic.webp'), a)
    wrongType = false
    stall = true
    await page.getByText('Retry').click()
    await expect(page.locator('.offline')).toContainText('Download stalled')
    release?.()
    stall = false
    await page.evaluate(() => caches.open('scale-other-app').then(() => true))
    await page.getByText('Retry').click()
    await expect(page.locator('.offline')).toContainText('Available offline', {timeout: 10000})
    for (const id of ['scale-0000000000000001','scale-0000000000000002']) {
      version = id
      broken = true
      await page.evaluate(async () => { await (await navigator.serviceWorker.ready).update() })
      await expect(page.locator('.offline')).toContainText('/scenes/triassic.webp')
      await expect(page.locator('.offline')).toContainText(id)
      expect(await page.evaluate(async () => (await caches.keys()).sort())).toEqual([a,id,'scale-other-app','scale-objects'].sort())
    }
    return
    }
    await expect(page.locator('.offline')).toContainText('Available offline', {timeout:15000})
    await page.evaluate(() => caches.open('scale-other-app').then(() => true))
    let client = page
    for (const target of [b, a]) {
      version = target
      requests.length = 0
      await client.evaluate(async () => { await (await navigator.serviceWorker.ready).update() })
      await client.waitForFunction(async () => !!(await navigator.serviceWorker.ready).waiting)
      await expect(client.locator('meta[name=build]')).not.toHaveAttribute('content', version)
      if (!await client.locator('.offline').count()) {
        await client.locator('.menu').click()
        await client.locator('.view-dialog .row').filter({ hasText: 'Offline' }).click()
      }
      await expect(client.locator('.offline')).toContainText(version)
      expect(requests.filter(path => path !== '/sw.js')).toEqual(['/index.html'])
      await client.close()
      // Chromium may keep the old controller until the closed client is released.
      await expect.poll(async () => {
        for (const sw of context.serviceWorkers()) {
          const names: string[] = await sw.evaluate(() => caches.keys()).catch(() => [])
          if (names.length === 3 && names.includes('scale-objects') && names.includes('scale-other-app') && names.includes(target)) return true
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

test('validates cached HTML and JS before repair, including focus changes during a write', async ({ context, page }) => {
  await page.goto('/?lang=en')
  await install(page)
  await page.evaluate(async () => {
    const cache = await caches.open(document.querySelector<HTMLMetaElement>('meta[name=build]')!.content)
    await cache.put('/index.html', new Response('wrong build', {headers:{'Content-Type':'text/html'}}))
    const file = (await cache.keys()).find(req => req.url.match(/RegionMap-.*\.js$/))!
    await cache.put(file, new Response(await (await cache.match(file))!.text(), {headers:{'Content-Type':'text/plain'}}))
  })
  await page.locator('.menu').click()
  await page.locator('.view-dialog .row').filter({hasText:'Offline'}).click()
  await expect(page.locator('.offline')).toContainText('Offline mode unavailable')
  await page.getByText('Retry').click()
  await page.evaluate(() => {
    window.dispatchEvent(new Event('focus'))
    window.dispatchEvent(new Event('offline'))
  })
  await expect(page.locator('.offline')).toContainText('Available offline')
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button',{name:'Today',exact:true}).click()
  await page.locator('.map').click()
  await expect(page.locator('.region-map-surface')).toBeVisible()
})
