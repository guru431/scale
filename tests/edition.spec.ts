import { test, expect, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-29T12:00:00Z'))
  await page.goto('/?lang=ru')
})

test('filters by branches, combines children and keeps the selected event in a shared view', async ({ context, page }) => {
  await context.grantPermissions(['clipboard-write','clipboard-read'])
  await page.setViewportSize({width: 360, height: 740})
  await button(page, 'Сегодня').click()
  await button(page, 'Фильтры').click()
  await expect(page.locator('.disclosure')).toHaveCount(6)
  await button(page, 'Подразделы · Климат').click()
  await button(page, 'Только · Штормы и циклоны').click()
  await expect(page.locator('.branch .filter-choice').filter({ hasText: 'Климат' })).toHaveAttribute('aria-pressed', 'mixed')
  await button(page, 'Подразделы · Геология').click()
  await page.locator('.subtopics .filter-choice').filter({ hasText: 'Вулканы' }).click()
  const apply = page.locator('.filters-dialog .primary')
  const count = Number((await apply.innerText()).match(/\d+/)![0])
  expect(count).toBeGreaterThan(10)
  await apply.click()
  await expect(page.locator('.list-tool')).toHaveAttribute('aria-description', 'Всего ' + count)
  await expect(page.locator('.chips')).toContainText('Вулканы')
  await expect(page.locator('.chips')).toContainText('Штормы и циклоны')
  await button(page,'Показать списком').click()
  await page.getByRole('searchbox').fill('Кракатау')
  await page.locator('.result').first().click()
  await button(page, 'На шкалу').click()
  await page.locator('.event-card').filter({hasText: 'Кракатау'}).click()
  await button(page,'Скопировать ссылку').click()
  const shared = await page.evaluate(() => navigator.clipboard.readText())
  await page.goto(shared)
  await expect(page.locator('.detail h2')).toContainText('Кракатау')
  await page.keyboard.press('Escape')
  await button(page,'English').click()
  await expect(page.locator('.chips')).toContainText('Volcanoes')
  await expect(page.locator('.chips')).toContainText('Storms and cyclones')
  await expect(page.locator('.event-card').filter({hasText:'Krakatoa'})).toHaveCount(1)
})

test('article links and extended readings are localized after an offline restart', async ({ page, context }) => {
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)
  await page.reload()
  for (const [lang, query, title, pageName] of [
    ['ru','Eiffel Tower','Эйфелева башня','Эйфелева_башня'],
    ['en','Эйфелева башня','Eiffel Tower','Eiffel_Tower'],
    ['en','Спутники Юпитера','Jupiter’s moons','Galilean_moons'],
  ]) {
    if (lang === 'en') await button(page,'English').click()
    await button(page, lang === 'ru' ? 'Поиск' : 'Search').click()
    await page.getByRole('searchbox').fill(query)
    await page.getByRole('searchbox').press('Enter')
    const detail = page.locator('.detail-dialog')
    await expect(detail.locator('h2')).toContainText(title)
    await expect(detail.locator('.wiki-link')).toHaveAttribute('href','https://' + lang + '.wikipedia.org/wiki/' + encodeURIComponent(pageName))
    await expect(detail.locator('.reading-text')).toContainText('CC BY-SA 4.0')
    expect((await detail.locator('.reading-text').innerText()).length).toBeGreaterThan(220)
    await expect.poll(() => detail.locator('.detail-art img').evaluate((n: HTMLImageElement) => n.naturalWidth)).toBeGreaterThan(0)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
})
