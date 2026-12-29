import { install } from './install'
import { test, expect, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const switchTo = (page: Page, lang: 'ru' | 'en') => page.locator('.languages button[lang=' + lang + ']').click()

async function checkCopy(page: Page) {
  const text = await page.evaluate(() => {
    const attributes = [...document.querySelectorAll('[title],[aria-label],[placeholder]')]
      .filter(el => !el.closest('.languages'))
      .map(el => ['title', 'aria-label', 'placeholder'].map(attr => el.getAttribute(attr)).join(' '))
    return [document.body.innerText, ...attributes].join(' ')
  })
  expect(text).not.toMatch(/\p{Script=Cyrillic}/u)
}

test.use({ locale: 'en-US' })
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-29T12:00:00Z'))
  await page.goto('/')
  await expect(page.locator('h1')).toHaveText('Jurassic Period')
})

test('название на сайте и в манифесте, запоминание и смена языка без сети', async ({ context, page }) => {
  const session = await context.newCDPSession(page)
  async function check(lang: string, title: string) {
    await expect(page).toHaveTitle(title)
    await expect(page.locator('html')).toHaveAttribute('lang', lang)
    await expect(page.locator('.brand')).toHaveText(title)
    await expect(page.locator('meta[name=apple-mobile-web-app-title]')).toHaveAttribute('content', title)
    const manifest = await session.send('Page.getAppManifest')
    expect(manifest.errors).toEqual([])
    expect(JSON.parse(manifest.data!)).toMatchObject({ lang, name: title, short_name: title, id: '/' })
  }
  await check('en', 'World Scale')
  await install(page)
  await context.setOffline(true)
  await switchTo(page, 'ru')
  await check('ru', 'Шкала мира')
  await page.goto('/')
  await check('ru', 'Шкала мира')
  await page.goto('/?lang=en#distances')
  await expect(page.locator('h1')).toHaveText('Solar System')
  await page.reload()
  await check('en', 'World Scale')
  await checkCopy(page)
  await button(page, 'Earth').click()
  await button(page, 'Today').click()
  await page.locator('.map').click()
  await expect(page.locator('.region-map-surface')).toBeVisible()
  await checkCopy(page)
})

test('переключение сохраняет дату, период, фильтры, область и закладки', async ({ page }) => {
  await expect(page.locator('.focus-value')).toHaveText('170 million years ago')
  await button(page, 'About this period').click()
  await expect(page.locator('.detail')).toContainText('Pangaea')
  await checkCopy(page)
  await page.keyboard.press('Escape')
  await button(page, 'Zoom in').click()
  await button(page, 'Filters').click()
  await button(page, 'All categories').click()
  await page.getByRole('button', {name: /^Extinctions \d+/}).click()
  await page.getByRole('button', {name: /^Show \d+/}).click()
  await expect(page.locator('.event-card')).toHaveCount(1)
  await page.locator('.event-card').click()
  await button(page, 'Add bookmark').click()
  await page.keyboard.press('Escape')
  await switchTo(page, 'ru')
  await expect(page.locator('.step-label')).toContainText('5 млн лет')
  await expect(page.locator('.event-card')).toHaveCount(1)
  await button(page, 'Закладки').click()
  await expect(page.locator('.result')).toContainText('Триасовое вымирание')
  await page.keyboard.press('Escape')
  await page.locator('.brand').click()
  await button(page, 'Сегодня').click()
  await page.locator('.map').click()
  await button(page, 'Европа').click()
  await button(page, 'Применить').click()
  await switchTo(page, 'en')
  await expect(page.locator('.map')).toHaveText('Europe')
  await expect(page.locator('.focus-value')).toHaveText('Today')
  await page.locator('.map').click()
  await expect(page.getByRole('group', { name: 'Region presets' }).getByRole('button', { name: 'Europe' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.region-map-label').first()).toBeVisible()
  await checkCopy(page)
  await page.keyboard.press('Escape')
  await button(page, 'Bookmarks').click()
  await expect(page.locator('.result')).toContainText('Triassic extinction')
  await checkCopy(page)
})

test('поиск по двум языкам, карточки и спутники', async ({ page }) => {
  await button(page, 'Search').click()
  await page.getByRole('searchbox').fill('Юпитер')
  await expect(page.locator('.result b').first()).toHaveText('Jupiter')
  await page.getByRole('searchbox').press('Enter')
  await expect(page.locator('.facts')).toContainText('Orbit')
  await checkCopy(page)
  await button(page, 'Open system').click()
  await expect(page.locator('.planet')).toHaveCount(5)
  await expect(page.locator('.diagram')).toContainText('Ganymede')
  await checkCopy(page)
  await button(page, 'AU').click()
  await switchTo(page, 'ru')
  await expect(page.locator('.diagram')).toContainText('Ганимед')
  await expect(page.locator('.focus-value')).toContainText('а.е.')
  await button(page, 'Поиск').click()
  await page.getByRole('searchbox').fill('First dinosaurs')
  await expect(page.locator('.result b').first()).toHaveText('Первые динозавры')
  await button(page, 'Закрыть').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await switchTo(page, 'en')
  await button(page, 'View').click()
  await button(page, 'Help').click()
  await checkCopy(page)
})

test('названия и переключатель языка помещаются на узких экранах', async ({ page }) => {
  for (const width of [320, 375, 390, 512, 701, 760, 880, 1024, 1080, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    for (const lang of ['ru', 'en'] as const) {
      await switchTo(page, lang)
      const fits = await page.evaluate(() => {
        const elements = [...document.querySelectorAll('.top button')].map(b => b.getBoundingClientRect()).filter(r => r.width > 0)
        return elements.every((a, i) => a.left >= 0 && a.right <= window.innerWidth &&
          elements.slice(i + 1).every(b => b.left >= a.right - 1 || a.left >= b.right - 1 || a.top >= b.bottom || b.top >= a.bottom))
      })
      expect(fits, lang + ' ' + width).toBe(true)
    }
  }
})
