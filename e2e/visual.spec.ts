import { test, expect } from '@playwright/test'

async function gotoHome(page: import('@playwright/test').Page) {
  await page.goto('./')
  await expect(page.getByText('Leituras', { exact: true })).toBeVisible()
  await expect(page.getByText('O Hobbit')).toBeVisible({ timeout: 15_000 })
}

function overlaps(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
): boolean {
  return !(
    a.x + a.width <= b.x ||
    b.x + b.width <= a.x ||
    a.y + a.height <= b.y ||
    b.y + b.height <= a.y
  )
}

async function expectFooterAboveTabbar(
  page: import('@playwright/test').Page,
  footer: import('@playwright/test').Locator,
) {
  const tabbar = page.locator('.k-toolbar').last()
  await footer.evaluate((el) =>
    el.scrollIntoView({ block: 'center', behavior: 'instant' }),
  )
  await page.waitForTimeout(150)
  const foot = await footer.boundingBox()
  const tab = await tabbar.boundingBox()
  expect(foot).not.toBeNull()
  expect(tab).not.toBeNull()
  expect(foot!.y + foot!.height).toBeLessThan(tab!.y - 2)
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

    const viewport = page.viewportSize()!
    const tabBox = await tabbar.boundingBox()
    expect(tabBox).not.toBeNull()
    expect(tabBox!.y + tabBox!.height).toBeGreaterThan(viewport.height * 0.82)

    await expect(page.locator('img[alt="O Hobbit"]')).toBeVisible()
  })

  test('anel de progresso não sobrepõe a capa no hero', async ({ page }) => {
    await gotoHome(page)
    const cover = page.locator('.reading-hero-cover')
    const ring = page.locator('.reading-hero-progress-ring')
    await expect(cover).toBeVisible()
    await expect(ring).toBeVisible()
    const c = await cover.boundingBox()
    const r = await ring.boundingBox()
    expect(c).not.toBeNull()
    expect(r).not.toBeNull()
    expect(overlaps(c!, r!)).toBe(false)
  })

  test('capas demo batem com ISBN/armazenamento verificado', async ({ page }) => {
    await gotoHome(page)
    await page.getByRole('button', { name: 'Lidos' }).click()
    const dom = page.locator('img[alt="Dom Casmurro"]')
    await expect(dom).toBeVisible()
    await expect(dom).toHaveAttribute('src', /dom-casmurro\.jpg/)
    const hobbit = page.locator('img[alt="O Hobbit"]')
    await page.getByRole('button', { name: 'Lendo' }).click()
    await expect(hobbit).toHaveAttribute('src', /hobbit\.jpg/)
  })

  test('rodapé de cada tela principal fica acima da tabbar', async ({ page }) => {
    await gotoHome(page)
    await expectFooterAboveTabbar(
      page,
      page.getByPlaceholder('Buscar por título ou autor'),
    )

    await page.getByRole('link', { name: 'Estatísticas' }).click()
    await expectFooterAboveTabbar(
      page,
      page.locator('h2', { hasText: 'Livros por mês' }).first(),
    )

    await page.getByRole('link', { name: 'Biblioteca' }).click()
    await page.getByRole('button', { name: 'Lidos' }).click()
    await expectFooterAboveTabbar(
      page,
      page.locator('img[alt="Dom Casmurro"]'),
    )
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