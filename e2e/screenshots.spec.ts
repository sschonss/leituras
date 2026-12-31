import { test, expect } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const outDir = 'docs/screenshots'

async function seedAndHome(page: import('@playwright/test').Page) {
  await page.goto('./')
  await expect(page.getByText('Leituras', { exact: true })).toBeVisible()
  await expect(page.getByText('O Hobbit')).toBeVisible({ timeout: 15_000 })
}

test('captura telas principais', async ({ page }) => {
  mkdirSync(outDir, { recursive: true })
  await seedAndHome(page)
  await page.emulateMedia({ colorScheme: 'light' })
  await page.screenshot({ path: `${outDir}/home-lendo-light.png`, fullPage: true })
  await page.getByRole('link', { name: 'Estatísticas' }).click()
  await page.screenshot({ path: `${outDir}/estatisticas-light.png`, fullPage: true })
  await page.getByRole('link', { name: 'Biblioteca' }).click()
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.screenshot({ path: `${outDir}/home-lendo-dark.png`, fullPage: true })
  await page.getByRole('link', { name: 'Estatísticas' }).click()
  await page.screenshot({ path: `${outDir}/estatisticas-dark.png`, fullPage: true })
})