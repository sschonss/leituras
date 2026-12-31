import { test, expect } from '@playwright/test'

async function gotoHome(page: import('@playwright/test').Page) {
  await page.goto('./')
  await expect(page.getByText('Leituras', { exact: true })).toBeVisible()
  await expect(page.getByText('O Hobbit')).toBeVisible({ timeout: 15_000 })
}

test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        localStorage.clear()
        const req = indexedDB.deleteDatabase('leituras')
        const done = () => resolve()
        req.onsuccess = done
        req.onerror = done
        req.onblocked = done
      }),
  )
  await page.reload()
  await expect(page.getByText('O Hobbit')).toBeVisible({ timeout: 15_000 })
})

test('banner exporta csv na biblioteca', async ({ page }) => {
  await gotoHome(page)
  await expect(page.getByText('Dados só neste aparelho')).toBeVisible()
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar' }).first().click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/leituras-.*\.csv/)
})

test('insights por livro e sheet editar', async ({ page }) => {
  await page.goto('./#/livro/demo-hobbit')
  await expect(page.getByText('Páginas/dia')).toBeVisible()
  await expect(page.getByRole('group', { name: 'Ajustar página' })).toBeVisible()
  await page.getByRole('link', { name: 'Editar livro' }).click()
  await expect(page.getByText('Editar livro')).toBeVisible()
  const sheet = page.locator('.k-sheet')
  await sheet.locator('input').first().fill('O Hobbit Edição Teste')
  await page.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByRole('heading', { name: 'O Hobbit Edição Teste' })).toBeVisible()
})

test('estatísticas mostram heatmap e resumo', async ({ page }) => {
  await gotoHome(page)
  await page.getByRole('link', { name: 'Estatísticas' }).click()
  await expect(page.getByText('Meta anual')).toBeVisible()
  await expect(page.getByText('Calendário de leitura')).toBeVisible()
  await expect(page.locator('.reading-heatmap')).toBeVisible()
})

test('swipe revela ações na lista lendo', async ({ page }) => {
  await gotoHome(page)
  await page.goto('./#/livro/demo-1984')
  await page.getByRole('link', { name: 'Mais ações' }).click()
  await page.getByRole('button', { name: 'Mover para outra lista' }).click()
  await page.getByRole('button', { name: 'Lendo', exact: true }).click()
  await expect(page.getByText('Lendo', { exact: true }).first()).toBeVisible()
  await page.goto('./')
  await expect(page.locator('.swipe-book-row')).toHaveCount(1)
  const row = page.locator('.swipe-book-row').first()
  const inner = row.locator('> div').last()
  const box = await inner.boundingBox()
  if (!box) throw new Error('sem swipe row')
  const y = box.y + box.height / 2
  await page.mouse.move(box.x + box.width - 12, y)
  await page.mouse.down()
  await page.mouse.move(box.x + 24, y, { steps: 12 })
  await page.mouse.up()
  await expect(row.getByRole('button', { name: 'Lido' })).toBeVisible()
  await expect(row.getByRole('button', { name: 'Próximas' })).toBeVisible()
})