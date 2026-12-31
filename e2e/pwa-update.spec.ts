import { test, expect, devices, chromium } from '@playwright/test'
import { spawn, execSync, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { rmSync } from 'node:fs'

const PORT = 4176
const ORIGIN = `http://127.0.0.1:${PORT}/leituras/`

test.describe.configure({ mode: 'serial' })
test.setTimeout(360_000)

let preview: ChildProcessWithoutNullStreams | null = null

const PWA_DIST = 'dist-pwa-e2e'

function buildApp(buildId: string) {
  rmSync(PWA_DIST, { recursive: true, force: true })
  execSync('npm run build', {
    stdio: 'inherit',
    env: {
      ...process.env,
      VITE_BUILD_OUT_DIR: PWA_DIST,
      VITE_ENABLE_SW: 'true',
      VITE_E2E: 'true',
      VITE_E2E_BUILD_ID: buildId,
      VITE_BASE_PATH: '/leituras/',
      VITE_APP_VERSION: buildId,
      VITE_APP_BUILD_TIME: new Date().toISOString(),
    },
  })
}

async function waitForServer(url: string) {
  const deadline = Date.now() + 120_000
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url)
      if (res.ok) return
    } catch {
      /* aguarda preview */
    }
    await new Promise((r) => setTimeout(r, 400))
  }
  throw new Error(`Servidor não respondeu: ${url}`)
}

function startPreview() {
  preview = spawn(
    'npx',
    [
      'vite',
      'preview',
      '--outDir',
      PWA_DIST,
      '--base',
      '/leituras/',
      '--host',
      '127.0.0.1',
      '--port',
      String(PORT),
      '--bypass-lock',
    ],
    {
      stdio: 'pipe',
      env: process.env,
    },
  )
}

function stopPreview() {
  preview?.kill('SIGTERM')
  preview = null
}

async function seedPersistentBook(page: import('@playwright/test').Page) {
  await page.evaluate(async () => {
    const now = new Date().toISOString()
    const book = {
      id: 'e2e-persist-book',
      titulo: 'Livro E2E Persistente',
      autores: 'Tester',
      status: 'lidos',
      paginas: 100,
      pagina_atual: 100,
      ordem: 1,
      capa: '',
      descricao: '',
      isbn: '',
      editora: '',
      publicado_em: '',
      idioma: 'pt',
      categorias: '',
      nota: null,
      resenha: '',
      inicio: now,
      fim: now,
      criado_em: now,
      atualizado_em: now,
    }
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('leituras')
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('livros', 'readwrite')
      tx.objectStore('livros').put(book)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
    db.close()
  })
}

test('service worker aplica nova versão sem apagar IndexedDB', async () => {
  buildApp('versao-a')
  startPreview()
  await waitForServer(ORIGIN)

  const browser = await chromium.launch()
  const context = await browser.newContext({
    ...devices['iPhone 13'],
    serviceWorkers: 'allow',
    bypassCSP: true,
  })
  const page = await context.newPage()
  await page.goto(ORIGIN)
  await expect(page.getByText('Leituras', { exact: true })).toBeVisible({
    timeout: 20_000,
  })
  await expect(page.locator('[data-e2e-build="versao-a"]')).toBeAttached()
  await expect
    .poll(
      async () =>
        page.evaluate(async () => {
          const reg = await navigator.serviceWorker.getRegistration()
          return reg?.active?.scriptURL ?? null
        }),
      { timeout: 60_000 },
    )
    .toMatch(/sw\.js/)
  await page.reload()
  await expect
    .poll(
      async () =>
        page.evaluate(
          () => navigator.serviceWorker.controller?.scriptURL ?? null,
        ),
      { timeout: 30_000 },
    )
    .toMatch(/sw\.js/)
  await seedPersistentBook(page)

  stopPreview()
  buildApp('versao-b')
  startPreview()
  await waitForServer(ORIGIN)

  await page.close()
  const pageAfter = await context.newPage()
  await pageAfter.goto(ORIGIN)
  await expect(pageAfter.getByText('Leituras', { exact: true })).toBeVisible({
    timeout: 20_000,
  })

  await expect
    .poll(
      async () =>
        pageAfter.evaluate(async () => {
          const reg = await navigator.serviceWorker.getRegistration()
          if (!reg) return false
          try {
            await reg.update()
          } catch {
            /* update concorrente */
          }
          return Boolean(reg.waiting)
        }),
      { timeout: 90_000 },
    )
    .toBeTruthy()

  await expect(pageAfter.getByText('Nova versão disponível')).toBeVisible({
    timeout: 30_000,
  })
  await pageAfter.getByRole('button', { name: 'Atualizar' }).click()
  await expect(pageAfter.locator('[data-e2e-build="versao-b"]')).toBeAttached({
    timeout: 30_000,
  })

  const persisted = await pageAfter.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('leituras')
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    })
    return new Promise<string | null>((resolve, reject) => {
      const tx = db.transaction('livros', 'readonly')
      const get = tx.objectStore('livros').get('e2e-persist-book')
      get.onsuccess = () => {
        const row = get.result as { titulo?: string } | undefined
        resolve(row?.titulo ?? null)
      }
      get.onerror = () => reject(get.error)
    })
  })
  expect(persisted).toBe('Livro E2E Persistente')

  await browser.close()
  stopPreview()
})