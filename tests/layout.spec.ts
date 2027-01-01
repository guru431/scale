import {test, expect, type Page} from '@playwright/test'

const sizes:[number,number][] = [[320,640],[390,844],[701,686],[720,690],[768,720],[844,390],[1024,720],[1440,900]]
test.use({deviceScaleFactor:1, serviceWorkers:'block'})
async function resize(page: Page, width: number, height: number) {
  await page.setViewportSize({width,height})
  await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
}
async function audit(page: Page) {
  const issues = await page.evaluate(() => {
    const problems: string[] = []
    const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)]
    const overlaps = (selector: string) => {
      const boxes = all(selector).map(el => ({rect:el.getBoundingClientRect(),name:el.innerText})).filter(o=>o.rect.width)
      for (const [i,{rect:a,name}] of boxes.entries()) {
        for (const {rect:b,name:other} of boxes.slice(i+1)) {
          if (a.right > b.left + 1 && b.right > a.left + 1 && a.bottom > b.top + 1 && b.bottom > a.top + 1)
            problems.push(name + ' overlaps ' + other)
        }
      }
    }
    overlaps('.tick span,.axis-unit')
    overlaps('.tools button, .top button, .hero button, .event-card')
    overlaps('.body-title, .zone-name')
    for (const el of all('.body-title small,.focus-value,.axis-unit,.tick span')) {
      const r = el.getBoundingClientRect()
      if (r.width && (el.scrollWidth > el.clientWidth + 1 || r.left < -1 || r.right > innerWidth + 1)) problems.push('clipped ' + el.innerText)
    }
    for (const b of all('.tools button,.planet-strip button,.distance-nav button,.overview button,.sections button')) {
      const r = b.getBoundingClientRect()
      if (!r.width || b.hasAttribute('disabled')) continue
      const center = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
      if (!b.contains(center) || r.bottom > innerHeight + 1) problems.push('unreachable ' + (b.innerText || b.title))
    }
    return problems
  })
  expect.soft(issues, JSON.stringify(page.viewportSize())).toEqual([])
}

for (const lang of ['ru','en']) test('Jurassic panorama and four event cards fit a phone · ' + lang, async ({page}) => {
  await page.clock.setFixedTime(new Date('2026-12-29T12:00:00Z'))
  await page.setViewportSize({width:390,height:844})
  await page.goto('/?lang=' + lang + '#history')
  const panorama = page.locator('.scene-jurassic .panorama')
  await expect(panorama).toBeInViewport()
  await expect(panorama).toHaveCSS('content', 'normal')
  await panorama.evaluate((img: HTMLImageElement) => img.decode())
  const cards = page.locator('.event-card')
  for (const [width, height] of sizes.slice(0, 2)) {
    await resize(page, width, height)
    await expect(cards).toHaveCount(4)
    await expect(async () => {
      const boxes = await cards.evaluateAll(elements => elements.map(el => {
        const {top, left, right, bottom} = el.getBoundingClientRect()
        return {top, left, right, bottom}
      }))
      for (const [i, box] of boxes.entries()) {
        expect(box.top).toBe(boxes[0]!.top)
        expect(box.right).toBeLessThanOrEqual(width)
        expect(box.bottom).toBeLessThanOrEqual(height)
        expect(box.left).toBeGreaterThanOrEqual(i ? boxes[i - 1]!.right : 0)
      }
    }).toPass({timeout:5000})
  }
  await cards.nth(1).click()
  await expect(page.locator('.detail-dialog h2')).toBeVisible()
})

for (const lang of ['ru','en']) test('timeline buttons and labels · ' + lang, async ({page}) => {
  await page.clock.setFixedTime(new Date('2026-12-29T12:00:00Z'))
  await page.goto('/?lang=' + lang)
  await page.locator('.overview').waitFor()
  await page.keyboard.press('End')
  for (const [w,h] of sizes) {
    await resize(page,w,h)
    await audit(page)
    await expect(page.locator('.hero .eyebrow')).toHaveCSS('background-color', 'rgba(7, 19, 29, 0.93)')
    await expect(page.locator('.focus-value')).toHaveText(lang === 'ru' ? 'Сегодня':'Today')
  }
  await page.locator('.sections').getByRole('button', { name: lang === 'ru' ? 'Человек' : 'Humanity' }).click()
  await expect(page.locator('.human-era')).toBeVisible()
  for (const [w,h] of sizes) {
    await resize(page,w,h)
    await audit(page)
  }
})

for (const lang of ['ru','en']) test('space buttons, labels, light horizon and small system · ' + lang, async ({page}) => {
  await page.clock.setFixedTime(new Date('2026-12-29T12:00:00Z'))
  await page.goto('/?lang=' + lang)
  await page.locator('.sections').getByRole('button', { name: lang === 'ru' ? 'Космос' : 'Space' }).click()
  await page.locator('.distance-nav nav button').nth(2).click()
  await page.locator('.units button').last().click()
  for (const [w,h] of sizes) {
    await resize(page,w,h)
    await audit(page)
    const planets = page.locator('.planet').filter({hasText:lang === 'ru' ? /^(Меркурий|Венера|Земля|Марс|Юпитер|Сатурн|Уран|Нептун)/ : /^(Mercury|Venus|Earth|Mars|Jupiter|Saturn|Uranus|Neptune)/})
    await expect(planets).toHaveCount(8)
    await expect.poll(() => planets.evaluateAll(nodes => nodes.every(planet => {
      const r = planet.getBoundingClientRect()
      return planet.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    }))).toBe(true)
    for (const planet of await planets.all()) await planet.click({trial:true, timeout:5000})
  }
  await page.locator('.systems').click()
  await page.locator('.result').filter({ hasText:lang === 'ru' ? 'Дидим':'Didymos' }).first().click()
  await page.locator('.units button').first().click()
  for (const [w,h] of sizes) {
    await resize(page,w,h)
    await audit(page)
    await expect(page.locator('.focus-value')).not.toHaveText(/^0 /)
    await expect(page.locator('.step-label')).not.toHaveText(/^0 /)
  }
})
