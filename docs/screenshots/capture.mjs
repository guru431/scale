import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

if (existsSync('node_modules/playwright-core/.local-browsers')) process.env.PLAYWRIGHT_BROWSERS_PATH ??= '0'
const { chromium, expect } = await import('@playwright/test')

async function capture(browser, lang, phone) {
  const en = lang === 'en'
  const context = await browser.newContext({
    baseURL: 'http://127.0.0.1:4173',
    viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    isMobile: phone, hasTouch: phone, deviceScaleFactor: phone ? 2 : 1, reducedMotion: 'reduce',
    locale: en ? 'en-US' : 'ru-RU', timezoneId: 'Europe/Moscow',
  })
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(10_000)
    const button = name => page.getByRole('button', { name, exact: true })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('response', response => { if (response.status() >= 400) errors.push(response.url()) })

    async function shoot(name) {
      await page.mouse.move(0, 0)
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all([...document.images].map(img => img.decode()))
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        if (document.documentElement.scrollWidth > innerWidth) throw Error('Horizontal overflow')
      })
      expect(errors).toEqual([])
      const path = fileURLToPath(new URL((en ? 'en/' : '') + name + '.png', import.meta.url))
      await page.screenshot({ path, animations: 'disabled' })
      console.log(lang, name)
    }
    async function tool(label, name) {
      await page.locator('.menu').click()
      await page.locator('.view-dialog .study-launch').getByText(label,{exact:true}).click()
      await expect(page.locator('.study-dialog h2')).toBeVisible()
      await shoot(name)
      await page.goBack()
      await expect(page.locator('.study-dialog')).toHaveCount(0)
      await page.keyboard.press('Escape')
    }

    await page.clock.setFixedTime(new Date('2026-12-29T12:00:00Z'))
    await page.goto('/?lang=' + lang)
    await expect(page.locator('h1')).toHaveText(en ? 'Jurassic Period' : 'Юрский период')
    await page.locator('.menu').click()
    await page.locator('.view-dialog .row').filter({ hasText: /Offline|Без сети/ }).click()
    await page.locator('.download-offline').click()
    await expect(page.locator('.offline strong')).toHaveText(/Available offline|Доступно без интернета/, {timeout:45000})
    await page.keyboard.press('Escape')
    await context.setOffline(true)
    await page.reload()
    await expect(page.locator('.overview')).toBeInViewport()
    await shoot(phone ? 'phone' : 'history')

    if (!phone) {
      await button(en ? 'Humanity' : 'Человек').click()
      await expect(page.locator('h1')).toHaveText(en ? 'Early apes' : 'Ранние человекообразные')
      await shoot('humanity')
      await button(en ? 'Earth' : 'Земля').click()
      await button(en ? 'Today' : 'Сегодня').click()
      await page.locator('.map').click()
      await button(en ? 'Europe' : 'Европа').click()
      await expect(page.locator('.region-map-label').first()).toBeVisible()
      const [, count] = (await page.locator('.region-map-footer [aria-live]').innerText()).match(/(\d+) (?:of|из) \d+/)
      await shoot('map')
      await page.locator('.map-play-toggle').click()
      await page.locator('.map-player input[type=range]').press('ArrowRight')
      await page.locator('.map-player input[type=range]').press('ArrowRight')
      await page.locator('.map-player input[type=range]').blur()
      await expect(page.locator('[data-now=true]')).toBeVisible()
      await shoot('playback')
      await button(en ? 'Apply' : 'Применить').click()
      await button(en ? 'Show list' : 'Показать списком').click()
      await expect(page.locator('.legend summary')).toContainText((en ? 'of ' : 'из ') + count)
      await expect(page.locator('.result')).toHaveCount(Math.min(50, Number(count)))
      await page.keyboard.press('Escape')
      await button(en ? 'Space' : 'Космос').click()
      await expect(page.locator('.globe.earth')).toBeVisible()
      await shoot('distances')
      await page.locator('.distance-nav').getByText(en ? 'Oort Cloud' : 'Облако Оорта', { exact: true }).click()
      await expect(page.locator('.zone-name')).toContainText(en ? 'Oort Cloud' : 'Облако Оорта')
      await shoot('oort')
      await page.locator('.explore').click()
      for (const [level, name] of [[3, 'galaxy'], [6, 'web']]) {
        await page.locator('.scene-nav button').nth(level).click()
        await expect(page.locator('.scene-tag').first()).toBeVisible()
        await shoot(name)
      }
      await button(en ? 'Earth' : 'Земля').click()
    }

    const event = en ? 'Jupiter’s moons' : 'Спутники Юпитера'
    const moon = en ? 'Ganymede' : 'Ганимед'
    await button(en ? 'Search' : 'Поиск').click()
    await page.getByRole('searchbox').fill(event)
    await page.locator('.result').filter({has:page.locator('img')}).getByText(event, { exact: true }).click()
    await button(en ? 'Add bookmark' : 'В закладки').click()
    await page.locator('.detail .result').filter({ hasText: moon }).click()
    await page.locator('.planet').filter({ hasText: moon }).click()
    await expect(page.locator('.credit')).toContainText('NASA')
    await button(en ? 'Add bookmark' : 'В закладки').click()
    await button(en ? 'Close' : 'Закрыть').click()
    if (phone) {
      await page.reload()
      await button(en ? 'Bookmarks' : 'Закладки').click()
      await expect(page.locator('.result b')).toHaveText([moon, event])
      await shoot('bookmarks')
    } else {
      await button(en ? 'Inner orbits' : 'Ближние орбиты').click()
      await expect(page.locator('.planet')).toHaveCount(5)
      await shoot('jupiter')
      await button(en ? 'Cell' : 'Клетка').click()
      await expect(page.locator('h1')).toHaveText(en ? 'Animal cell' : 'Животная клетка')
      await shoot('micro')
      await page.locator('.optics-launch').click()
      await page.locator('.optics .quick button').nth(3).click()
      await shoot('zoom')
      await page.goBack()
      await expect(page.locator('.study-dialog')).toHaveCount(0)
      await button(en ? 'Humanity' : 'Человек').click()
      await tool(en?'States and rulers':'Государства и правители','parallel')
      await tool(en?'Light travel':'Путешествие света','light')
      await button(en ? 'Space' : 'Космос').click()
      await tool(en?'3D ruler':'Линейка 3D','ruler')
      await page.locator('.menu').click()
      await page.locator('.view-dialog .study-launch').getByText(en?'Gallery':'Галерея').click()
      await page.locator('.gallery select').first().selectOption('galaxy')
      await page.locator('.gallery select').last().selectOption('galleryHubble')
      await page.locator('.gallery').getByText(en?'RU and EN articles':'Статьи RU и EN').click()
      await expect(page.locator('.gallery [role=status]')).toContainText('37')
      await shoot('gallery')
    }
  } finally {
    await context.close()
  }
}

const browser = await chromium.launch()
try {
  for (const lang of ['en', 'ru']) {
    await capture(browser, lang, false)
    await capture(browser, lang, true)
  }
} finally {
  await browser.close()
}
