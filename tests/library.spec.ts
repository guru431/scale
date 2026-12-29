import { test, expect, type Page } from '@playwright/test'

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
async function open(page: Page, hash = '') {
  await page.clock.setFixedTime(new Date('2026-12-29T12:00:00Z'))
  await page.goto('/?lang=ru' + hash)
  await expect(page.locator('h1')).toBeVisible()
}
const views = (p: Page) => p.evaluate(() => JSON.parse(localStorage.getItem('scale-views-v1') ?? '[]'))
async function library(p: Page) {
  await button(p, 'Закладки').click()
  await p.locator('.library > summary').click()
}
async function upload(page: Page, data: unknown) {
  await page.locator('input[type=file]').setInputFiles({
    name: 'copy.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)),
  })
}

test('simultaneous view names never overwrite, deletion and undo check names again', async ({ context, page }) => {
  const other = await context.newPage()
  await Promise.all([open(page), open(other, '#distances')])
  const field = other.getByLabel('Новое название вида')
  for (const p of [page, other]) {
    await p.locator('.menu').click()
    await p.getByLabel('Новое название вида').fill('A')
  }
  await button(page, 'Сохранить вид').click()
  await expect.poll(() => views(page)).toHaveLength(1)
  await expect.poll(() => field.evaluate(e => (e as HTMLInputElement).validity.valid)).toBe(false)
  await field.press('Enter')
  expect((await views(page))[0].view.section).toBe('history')
  await page.locator('.library > summary').click()
  await button(page, 'Удалить из закладок · A').click()
  await expect.poll(() => field.evaluate(e => (e as HTMLInputElement).validity.valid)).toBe(true)
  await button(other, 'Сохранить вид').click()
  await expect.poll(() => views(page)).toHaveLength(1)
  await button(page, 'Отменить удаление').click()
  await expect(page.getByRole('alert')).toBeVisible()
  expect((await views(page))[0].view.section).toBe('distances')
})

test('corrupt data is isolated by collection and view, repeated spaces survive', async ({ page }) => {
  await open(page)
  await page.evaluate(() => {
    localStorage.setItem('scale-bookmarks:А', '{')
    localStorage.setItem('scale-bookmarks:Луны  Юпитера', '["solar/io"]')
    localStorage.setItem('scale-views-v1', JSON.stringify([{ name: 'old', view: {} },
      { name: 'valid', view: { section:'history', span:100, focus:0, filters:['life'] } }]))
  })
  await page.reload()
  await library(page)
  const select = page.getByLabel('Подборки и виды', { exact: true })
  await select.selectOption('Луны  Юпитера')
  await expect(page.locator('.result b')).toHaveText('Ио')
  await select.selectOption('А')
  await expect(page.locator('.result')).toHaveCount(0)
  await expect(page.locator('.library a')).toHaveCount(0)
  await expect(button(page,'valid')).toBeVisible()
  await button(page,'Удалить из закладок · valid').click()
  await expect.poll(() => views(page)).toEqual([{ name: 'old', view: {} }])
})

test('import preview tracks removed duplicates, waits for confirmation', async ({ page }) => {
  await open(page)
  await page.evaluate(() => localStorage.setItem('scale-bookmarks','["solar/ganymede"]'))
  await page.reload()
  await library(page)
  await upload(page, ['solar/ganymede','solar/io'])
  await expect(page.getByRole('status')).toContainText('Повторы 1')
  await page.locator('.result').click()
  await button(page, 'Удалить из закладок').click()
  await button(page, 'К результатам').click()
  await expect(page.getByRole('status')).toContainText('Новые 2')
  await button(page, 'Объединить').click()
  await expect(page.locator('.result')).toHaveCount(2)
})

test('whole library round trip, conflict choices, rename, move and delete empty', async ({page}) => {
  await open(page)
  await page.evaluate(() => {
    localStorage.setItem('scale-bookmarks', '["solar/io"]')
    localStorage.setItem('scale-bookmarks:Default', '["solar/ganymede"]')
    localStorage.setItem('scale-views-v1', JSON.stringify([{ name: 'A', view: { section:'history', span:100, focus:0, filters:['life'] } }]))
  })
  await page.reload()
  await library(page)
  const downloading = page.waitForEvent('download')
  await button(page, 'Копия всей библиотеки').click()
  const file = await downloading
  const stream = await file.createReadStream()
  const chunks = []
  for await (const chunk of stream) chunks.push(chunk)
  const backup = JSON.parse(Buffer.concat(chunks).toString())
  expect(backup.version).toBe(2)
  expect(backup.collections).toHaveLength(2)
  expect(backup.views[0].name).toBe('A')
  await upload(page,backup)
  await page.getByLabel('Вид · A').selectOption('both')
  await page.getByLabel('Название подборки · Default').selectOption('merge')
  await button(page,'Импортировать библиотеку').click()
  await expect(button(page,'A (2)')).toBeVisible()
  const select = page.getByLabel('Подборки и виды', {exact:true})
  await select.selectOption('Default')
  await page.getByLabel('Название подборки', {exact:true}).fill('Луны')
  await button(page,'Переименовать').click()
  await expect(select).toHaveValue('Луны')
  await page.locator('.library details:not(.lesson-editor) summary').click()
  await page.getByRole('checkbox').check()
  await page.getByLabel('Куда перенести').selectOption('scale-bookmarks')
  await button(page,'Перенести выбранные').click()
  await button(page,'Удалить пустую подборку').click()
  await expect(page.locator('.result')).toHaveCount(2)
  await expect(select).toHaveValue('')
})

test('default restore, missing keys, invalid views, separate undo and last collection', async ({page}) => {
  await open(page,'#micro')
  await library(page)
  await upload(page, {version:2,collections:[{name:'',bookmarks:['solar/mars','history/old','solar/mars']},
    {name:'DNA',bookmarks:['micro/dna']}],views:[
    ...['A','B'].map(name=>({name,view:{section:'micro',target:'micro/cell'}})),
    {name:'invalid',view:{section:'wrong'}},
  ]})
  const status = page.locator('.library [role=status]')
  await expect(status).toContainText('Новые 2')
  await expect(status).toContainText('Повторы 1')
  await expect(status).toContainText('Неизвестные 1')
  await expect(page.locator('.library [role=alert]')).toContainText('invalid')
  await button(page,'Импортировать библиотеку').click()
  await expect(status).toContainText('Импорт завершён')
  await expect(page.locator('.result b')).toHaveText('Марс')
  await expect(page.locator('.library > summary')).toContainText('1 / 2')
  await expect(page.locator('.library')).toContainText('history/old')
  for (const name of ['A','B']) await button(page,'Удалить из закладок · '+name).click()
  const undo = button(page,'Отменить удаление')
  await expect(undo).toHaveCount(2)
  await undo.last().click()
  await undo.first().click()
  await expect.poll(() => views(page)).toHaveLength(2)
  await page.getByLabel('Подборки и виды',{exact:true}).selectOption('DNA')
  await page.reload()
  await library(page)
  await expect(page.locator('.result b')).toHaveText('ДНК')
})

test('queued write stays with its original collection after switching', async ({context,page}) => {
  const other = await context.newPage()
  await Promise.all([open(page), open(other)])
  await library(page)
  await page.getByLabel('Название подборки').fill('A')
  await button(page,'Создать').click()
  await expect(page.locator('.library > summary')).toContainText('A')
  await upload(page, ['solar/io'])
  await other.evaluate(() => new Promise<void>(locked => {
    void navigator.locks.request('scale-bookmarks', () => new Promise<void>(done => {
      window.addEventListener('release', () => done(), {once:true})
      locked()
    }))
  }))
  await button(page,'Объединить').click()
  await page.getByLabel('Подборки и виды',{exact:true}).selectOption('')
  await other.evaluate(() => window.dispatchEvent(new Event('release')))
  await expect.poll(() => page.evaluate(() => localStorage.getItem('scale-bookmarks:A'))).toBe('["solar/io"]')
  await expect(page.locator('.result')).toHaveCount(0)
  const downloaded=page.waitForEvent('download')
  await page.locator('.library a[download]').click()
  const stream=await (await downloaded).createReadStream()
  const chunks=[]
  for await (const chunk of stream) chunks.push(chunk)
  expect(JSON.parse(Buffer.concat(chunks).toString())).toEqual({version:1,name:'',bookmarks:[]})
})
