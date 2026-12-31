import { test, expect } from '@playwright/test'

async function gotoHome(page: import('@playwright/test').Page) {
  await page.goto('./')
  await expect(page.getByText('Leituras', { exact: true })).toBeVisible()
  await expect(page.getByText('O Hobbit')).toBeVisible({ timeout: 15_000 })
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    indexedDB.deleteDatabase('leituras')
    localStorage.clear()
  })
})

test.describe('regressão visual', () => {
  test.describe.configure({ mode: 'serial' })

  test('konsta, tabbar, ícones e layout iOS', async ({ page }) => {
    await gotoHome(page)
    await page.emulateMedia({ colorScheme: 'light' })

    await expect(page.locator('.k-app')).toHaveClass(/k-ios/)
    await expect(page.locator('.k-page')).toHaveCount(1)

    const tabbar = page.locator('.k-toolbar').last()
    await expect(tabbar).toBeVisible()
    await expect(tabbar.locator('svg')).toHaveCount(3)
    await expect(page.getByText('book_fill')).toHaveCount(0)
    await expect(page.getByText('chart_bar_fill')).toHaveCount(0)

    const viewport = page.viewportSize()!
    const tabBox = await tabbar.boundingBox()
    expect(tabBox).not.toBeNull()
    expect(tabBox!.y + tabBox!.height).toBeGreaterThan(viewport.height * 0.82)

    const segmented = page.locator('.k-segmented').first()
    const segBox = await segmented.boundingBox()
    expect(segBox!.y + segBox!.height).toBeLessThan(tabBox!.y - 8)

    const list = page.locator('.k-list').first()
    await expect(list).toHaveClass(/k-list/)
    const listStyles = await list.evaluate((el) => {
      const s = getComputedStyle(el)
      return {
        marginLeft: s.marginLeft,
        borderRadius: s.borderRadius,
        backgroundColor: s.backgroundColor,
      }
    })
    expect(parseFloat(listStyles.marginLeft)).toBeGreaterThan(0)
    expect(parseFloat(listStyles.borderRadius)).toBeGreaterThan(0)
    expect(listStyles.backgroundColor).not.toBe('rgba(0, 0, 0, 0)')

    await expect(page.locator('img[alt="O Hobbit"]')).toBeVisible()
  })

  test('screenshots baselines principais', async ({ page }) => {
    await gotoHome(page)
    await page.emulateMedia({ colorScheme: 'light' })
    await expect(page).toHaveScreenshot('home-lendo-light.png', {
      fullPage: true,
      maxDiffPixelRatio: 0.03,
    })

    await page.getByRole('button', { name: 'Próximas' }).click()
    await expect(page.getByText('1984')).toBeVisible()
    await expect(page).toHaveScreenshot('home-proximas-light.png', {
      fullPage: true,
      maxDiffPixelRatio: 0.03,
    })

    await page.getByRole('button', { name: 'Quero ler' }).click()
    await expect(page).toHaveScreenshot('home-quero-ler-light.png', {
      fullPage: true,
      maxDiffPixelRatio: 0.03,
    })

    await page.getByRole('button', { name: 'Lidos' }).click()
    await expect(page).toHaveScreenshot('home-lidos-light.png', {
      fullPage: true,
      maxDiffPixelRatio: 0.03,
    })

    await page.getByRole('link', { name: 'Estatísticas' }).click()
    await expect(page).toHaveScreenshot('estatisticas-light.png', {
      fullPage: true,
      maxDiffPixelRatio: 0.03,
    })
  })
})