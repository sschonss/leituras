import { test, expect } from '@playwright/test'

async function gotoHome(page: import('@playwright/test').Page) {
  await page.goto('./')
  await expect(page.getByText('Leituras', { exact: true })).toBeVisible()
  await expect(page.getByText('O Hobbit')).toBeVisible({ timeout: 10_000 })
}

async function openBook(page: import('@playwright/test').Page, id: string) {
  await gotoHome(page)
  await page.goto(`./#/livro/${id}`)
}

async function resetAppData(page: import('@playwright/test').Page) {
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
  await expect(page.getByText('Leituras', { exact: true })).toBeVisible()
  await expect(page.getByText('O Hobbit')).toBeVisible({ timeout: 15_000 })
}

test.beforeEach(async ({ page }) => {
  await resetAppData(page)
})

test('adiciona livro pela busca', async ({ page }) => {
  await gotoHome(page)
  await page.getByLabel('Adicionar').click()
  const search = page.getByPlaceholder('Ex.: Senhor dos Anéis')
  await search.fill('Livro Teste')
  await search.press('Enter')
  await page.locator('button', { hasText: 'Livro Teste' }).first().click()
  await expect(page.getByText('Livro Teste').first()).toBeVisible()
})

test('importa JSON de IA', async ({ page }) => {
  await gotoHome(page)
  await page.getByLabel('Adicionar').click()
  await page.getByRole('button', { name: 'IA' }).click()
  const json = JSON.stringify({ titulo: 'Via IA', autores: 'Autor', paginas: 80 })
  await page.getByPlaceholder('Cole o JSON aqui').fill(json)
  await page.getByRole('button', { name: 'Importar JSON' }).click()
  await expect(page.getByText('Via IA')).toBeVisible()
})

test('deep link de importação', async ({ page }) => {
  const payload = btoa(unescape(encodeURIComponent(JSON.stringify({ titulo: 'Deep Link' }))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
  await page.goto(`./#/importar?dados=${payload}`)
  await page.getByRole('button', { name: 'Adicionar à biblioteca' }).click()
  await expect(
    page.getByRole('heading', { name: 'Deep Link', level: 1 }),
  ).toBeVisible()
})

test('move entre listas e avalia', async ({ page }) => {
  await openBook(page, 'demo-hobbit')
  await page.getByRole('link', { name: 'Mais ações' }).click()
  await page.getByRole('button', { name: 'Mover para outra lista' }).click()
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button.k-actions-button')].find(
      (b) => b.textContent?.trim() === 'Lidos',
    )
    btn?.click()
  })
  await expect(page.getByText('Lidos', { exact: true })).toBeVisible()
})

test('avalia livro', async ({ page }) => {
  await openBook(page, 'demo-dom-casmurro')
  await page.getByRole('group', { name: 'Nota' }).getByRole('button').nth(3).click()
})

test('atualiza pagina com stepper e edição inline', async ({ page }) => {
  await page.goto('./#/livro/demo-hobbit')
  await expect(page.getByRole('button', { name: '120' })).toBeVisible()
  await expect(page.getByText('de 336')).toBeVisible()
  await page
    .getByRole('group', { name: 'Ajustar página' })
    .getByRole('button', { name: '+1', exact: true })
    .click()
  await expect(page.getByRole('button', { name: '121' })).toBeVisible({
    timeout: 10_000,
  })
})

test('offline mantém dados', async ({ page, context }) => {
  await openBook(page, 'demo-dom-casmurro')
  await expect(page.getByRole('heading', { name: 'Dom Casmurro' })).toBeVisible()
  await context.setOffline(true)
  await page.evaluate(() => window.location.reload())
  await expect(page.getByRole('heading', { name: 'Dom Casmurro' })).toBeVisible({
    timeout: 15_000,
  })
  await context.setOffline(false)
})

test('fluxo terminei pede avaliação', async ({ page }) => {
  await openBook(page, 'demo-hobbit')
  await page.getByRole('button', { name: 'Terminei' }).click()
  const rateDlg = page.locator('.k-dialog').filter({ hasText: 'Livro concluído' })
  await rateDlg
    .getByRole('group', { name: 'Nota' })
    .getByRole('button')
    .nth(4)
    .click({ force: true })
  await expect(page.getByText('Lidos', { exact: true })).toBeVisible()
})

test('exporta e importa csv', async ({ page }) => {
  await gotoHome(page)
  await page.getByRole('link', { name: 'Ajustes' }).click()
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar CSV' }).click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toMatch(/leituras-.*\.csv/)

  const csv =
    'id,isbn,titulo,autores,capa,paginas,editora,publicado_em,idioma,categorias,descricao,status,ordem,pagina_atual,nota,resenha,inicio,fim,criado_em,atualizado_em\n' +
    'csv-test-1,,Importado CSV,Autor CSV,,120,,,,,,quero_ler,0,0,,,,,,'
  await page.locator('input[type=file]').setInputFiles({
    name: 'leituras.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(csv, 'utf-8'),
  })
  await expect(page.getByText(/importado/i)).toBeVisible()
  await page.getByRole('link', { name: 'Biblioteca' }).click()
  await page.getByRole('button', { name: 'Quero ler' }).click()
  await expect(page.getByRole('button', { name: /Importado CSV/ }).first()).toBeVisible()
})

test('sincroniza com endpoint mockado', async ({ page }) => {
  await page.route('https://script.example/**', async (route) => {
    const body = JSON.parse(route.request().postData() || '{}')
    if (body.action === 'list') {
      await route.fulfill({
        status: 200,
        body: JSON.stringify({ ok: true, livros: [], progresso: [] }),
      })
      return
    }
    await route.fulfill({ status: 200, body: JSON.stringify({ ok: true }) })
  })
  await gotoHome(page)
  await page.getByRole('link', { name: 'Ajustes' }).click()
  await page.getByPlaceholder('https://script.google.com/').fill('https://script.example/exec')
  await page.locator('#sync-token').fill('tok')
  await page.getByRole('button', { name: 'Salvar' }).click()
  await page.getByRole('button', { name: 'Testar conexão' }).click()
  await expect(page.getByText('Conexão OK')).toBeVisible()
})