import { expect, type Page } from '@playwright/test'

export async function install(page: Page) {
  await page.locator('.menu').click()
  await page.locator('.view-dialog .row').filter({ hasText: /Offline|Без сети/ }).click()
  await page.locator('.download-offline').click()
  await expect(page.locator('.offline strong')).toHaveText(/Available offline|Доступно без интернета/, {timeout:45000})
  await page.keyboard.press('Escape')
}
