import { test, expect } from '@playwright/test'
import { mkdirSync } from 'node:fs'

const outDir = 'docs/screenshots'

async function seedAndHome(page: import('@playwright/test').Page) {
  await page.goto('./')
  await expect(page.getByText('Leituras', { exact: true })).toBeVisible()
  await expect(page.getByText('O Hobbit')).toBeVisible({ timeout: 15_000 })
}

async function snap(
  page: import('@playwright/test').Page,
  name: string,
  color: 'light' | 'dark',
) {
  await page.emulateMedia({ colorScheme: color })
  await page.waitForTimeout(200)
  await page.screenshot({ path: `${outDir}/${name}`, fullPage: true })
}

test('captura telas principais', async ({ page }) => {
  test.setTimeout(120_000)
  mkdirSync(outDir, { recursive: true })
  await seedAndHome(page)

  const segments = [
    { name: 'Lendo', file: 'biblioteca-lendo' },
    { name: 'Próximas', file: 'biblioteca-proximas' },
    { name: 'Quero ler', file: 'biblioteca-quero-ler' },
    { name: 'Lidos', file: 'biblioteca-lidos' },
  ] as const

  for (const mode of ['light', 'dark'] as const) {
    for (const seg of segments) {
      if (seg.name !== 'Lendo') {
        await page.getByRole('button', { name: seg.name }).click()
      }
      await snap(page, `${seg.file}-${mode}.png`, mode)
    }

    await page.getByRole('button', { name: 'Lendo' }).click()
    await page.getByText('O Hobbit').first().click()
    await expect(page.getByRole('group', { name: 'Ajustar página' })).toBeVisible()
    await snap(page, `detalhe-livro-${mode}.png`, mode)
    await page.getByRole('button', { name: 'Excluir livro' }).scrollIntoViewIfNeeded()
    await page.waitForTimeout(250)
    await snap(page, `detalhe-livro-${mode}-rodape.png`, mode)
    await page.getByText('Voltar').click()

    await page.getByLabel('Adicionar').click()
    await snap(page, `adicionar-busca-${mode}.png`, mode)
    await page.getByRole('button', { name: 'IA' }).click()
    await snap(page, `adicionar-ia-${mode}.png`, mode)
    await page.getByRole('link', { name: 'Voltar' }).click()

    await page.getByRole('link', { name: 'Estatísticas' }).click()
    await expect(page.getByText('Meta anual')).toBeVisible()
    await snap(page, `estatisticas-${mode}.png`, mode)
    await page.locator('.reading-heatmap').scrollIntoViewIfNeeded()
    await page.waitForTimeout(250)
    await snap(page, `estatisticas-${mode}-rodape.png`, mode)

    await page.getByRole('link', { name: 'Ajustes' }).click()
    await snap(page, `ajustes-${mode}.png`, mode)

    await page.getByRole('link', { name: 'Biblioteca' }).click()
  }
})