/**
 * Captures every route and the main dialogs of the app for a design review: light and dark,
 * at the minimum, default and wide window sizes. The Tauri IPC is replaced by the demo data of
 * mock-tauri.js, so no native window is driven and no macOS permission prompt appears.
 *
 *   npm run dev -- --port 1421                      # in another shell
 *   npm install --no-save playwright
 *   node scripts/screenshots/review.mjs <outDir>
 *
 * SIZES=1200x800 limits the sizes, THEMES=dark the themes, ONLY=settings the names (substring match),
 * CHROMIUM_PATH a browser already installed when Playwright's own download is not.
 */
import { chromium } from 'playwright'
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const outDir = process.argv[2] ?? join(here, 'out')
const base = process.env.BASE ?? 'http://localhost:1421'
mkdirSync(outDir, { recursive: true })

const SIZES = (process.env.SIZES ?? '900x600,1200x800,1600x1000').split(',').map((size) => {
  const [width, height] = size.split('x').map(Number)
  return { width, height, key: size }
})
const THEMES = (process.env.THEMES ?? 'light,dark').split(',')
const ONLY = process.env.ONLY

const SETTINGS_SECTIONS = ['profile', 'invoicing', 'email', 'sts', 'data', 'appearance', 'legal', 'version']
const MAX_CAPTURE_HEIGHT = 3200

const SCREENS = [
  { name: 'dashboard', route: '/dashboard' },
  { name: 'agenda', route: '/agenda' },
  { name: 'clients', route: '/clients' },
  { name: 'client-new', route: '/clients/new' },
  { name: 'client-edit', route: '/clients/5/edit' },
  { name: 'services', route: '/services' },
  { name: 'clients-stress', route: '/clients', flags: ['__MOCK_STRESS_CLIENTS'] },
  { name: 'clients-empty', route: '/clients', flags: ['__MOCK_NO_CLIENTS'] },
  { name: 'services-stress', route: '/services', flags: ['__MOCK_STRESS_SERVICES'] },
  { name: 'services-empty', route: '/services', flags: ['__MOCK_NO_SERVICES'] },
  { name: 'invoices', route: '/invoices' },
  { name: 'invoices-monthly', route: '/invoices/monthly' },
  { name: 'invoice-new', route: '/invoices/new' },
  { name: 'invoice-edit', route: '/invoices/180/edit' },
  { name: 'invoice-detail', route: '/invoices/180' },
  { name: 'invoice-print', route: '/invoices/180/print' },
  { name: 'sts', route: '/sts' },
  ...SETTINGS_SECTIONS.map((section) => ({ name: `settings-${section}`, route: `/settings/${section}` })),
  { name: 'onboarding', route: '/onboarding', flags: ['__MOCK_NO_CONFIG'] },
  { name: 'terms', route: '/terms', flags: ['__MOCK_TERMS_PENDING'] },
]

const clickByName = (name) => async (page) => {
  await page.getByRole('button', { name }).first().click()
  await page.waitForTimeout(500)
}

const fill = (label, value) => async (page) => {
  await page.getByLabel(label).first().fill(value)
}

const blur = async (page) => {
  await page.keyboard.press('Tab')
}

const openUpdateDialog = async (page) => {
  await page.evaluate(async () => {
    const { useUpdateStore } = await import('/src/features/update/store/update.ts')
    const store = useUpdateStore()
    await store.check()
    store.promptOpen = true
  })
  await page.waitForTimeout(600)
}

const goToOnboardingStep = (steps) => async (page) => {
  await page.getByLabel('Nome').first().fill('Maria')
  await page.getByLabel('Cognome').first().fill('Ferretti')
  await page.getByLabel('Partita IVA').first().fill('12345678903')
  await page.getByLabel('Codice fiscale').first().fill('RSSMRA85T10A562S')
  for (let step = 0; step < steps; step++) {
    await page.getByRole('button', { name: 'Avanti' }).click()
    await page.waitForTimeout(500)
  }
}

const DIALOGS = [
  { name: 'state-clients-search', route: '/clients', full: true, open: async (page) => { await fill('Cerca pazienti', 'Rossi')(page); await page.waitForTimeout(300) } },
  { name: 'state-clients-search-none', route: '/clients', full: true, open: async (page) => { await fill('Cerca pazienti', 'zzzz')(page); await page.waitForTimeout(300) } },
  { name: 'state-clients-incomplete', route: '/clients', full: true, open: async (page) => { await page.getByRole('radio', { name: /Da completare/ }).click(); await page.waitForTimeout(400) } },
  { name: 'state-client-edit-errors', route: '/clients/5/edit', full: true, open: async (page) => {
    await fill('Nome', '')(page)
    await fill('Codice fiscale', 'ABC')(page)
    await fill('Email', 'paziente@')(page)
    await fill('CAP', '20')(page)
    await blur(page)
    await page.getByRole('button', { name: 'Salva' }).click()
    await page.waitForTimeout(500)
  } },
  { name: 'state-client-company-errors', route: '/clients/new', full: true, open: async (page) => {
    await page.getByRole('radio', { name: 'Azienda o ente' }).click()
    await fill('Partita IVA', '123')(page)
    await blur(page)
    await page.getByRole('button', { name: 'Aggiungi paziente' }).click()
    await page.waitForTimeout(500)
  } },
  { name: 'state-service-dialog-errors', route: '/services', open: async (page) => {
    await page.getByRole('button', { name: 'Nuova prestazione' }).first().click()
    await page.waitForTimeout(400)
    await page.getByLabel('Tariffa').fill('')
    await page.getByRole('button', { name: 'Aggiungi' }).click()
    await page.waitForTimeout(500)
  } },
  { name: 'state-service-delete', route: '/services', open: clickByName('Elimina Primo colloquio conoscitivo') },

  { name: 'dialog-palette', route: '/dashboard', open: async (page) => { await page.keyboard.press('Control+k'); await page.keyboard.press('Meta+k'); await page.waitForTimeout(400) } },
  { name: 'dialog-appointment-new', route: '/agenda', open: clickByName('Nuovo appuntamento') },
  { name: 'dialog-client-delete', route: '/clients/5/edit', open: clickByName('Elimina paziente') },
  { name: 'dialog-invoice-delete', route: '/invoices/180', open: clickByName('Elimina fattura') },
  { name: 'dialog-invoice-email', route: '/invoices/180', open: clickByName('Invia al paziente') },
  { name: 'dialog-backup-restore', route: '/settings/data', open: clickByName('Ripristina') },
  { name: 'dialog-update', route: '/dashboard', open: openUpdateDialog },
  { name: 'dialog-update-failed', route: '/dashboard', flags: ['__MOCK_UPDATE_FAIL'], open: async (page) => { await openUpdateDialog(page); await page.getByRole('button', { name: 'Scarica' }).click(); await page.waitForTimeout(500) } },
  { name: 'dialog-update-windows', route: '/dashboard', flags: ['__MOCK_UPDATE_WINDOWS'], open: openUpdateDialog },
  { name: 'state-settings-version-update', route: '/settings/version', open: async (page) => { await page.getByRole('button', { name: 'Controlla aggiornamenti' }).click(); await page.waitForTimeout(500) } },
  { name: 'state-settings-email-check-failed', route: '/settings/email', flags: ['__MOCK_EMAIL_FAIL'], full: true, open: async (page) => { await page.getByRole('button', { name: 'Verifica collegamento' }).click(); await page.waitForTimeout(2200) } },
  { name: 'state-settings-email-password', route: '/settings/email', open: async (page) => { await page.getByRole('button', { name: 'Sostituisci' }).first().click(); await page.waitForTimeout(300) } },
  { name: 'state-settings-sts-nocreds', route: '/settings/sts', flags: ['__MOCK_NO_TS_CREDENTIALS'], full: true, open: async () => {} },
  { name: 'state-onboarding-2', route: '/onboarding', flags: ['__MOCK_NO_CONFIG'], full: true, open: goToOnboardingStep(1) },
  { name: 'state-onboarding-3', route: '/onboarding', flags: ['__MOCK_NO_CONFIG'], full: true, open: goToOnboardingStep(2) },
]

function wanted(name) {
  return ONLY === undefined || name.includes(ONLY)
}

async function newPage(browser, theme, size, flags = []) {
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    colorScheme: theme,
    reducedMotion: 'reduce',
  })
  for (const flag of flags) await context.addInitScript(`window.${flag} = true`)
  await context.addInitScript(readFileSync(join(here, 'mock-tauri.js'), 'utf8'))
  await context.addInitScript(`try { localStorage.setItem('psi-fatture.theme', '${theme}') } catch {}`)
  const page = await context.newPage()
  page.on('pageerror', (error) => console.warn(`  pageerror: ${error.message}`))
  return { context, page }
}

async function fitContentHeight(page, size) {
  const contentHeight = await page.evaluate(() => document.querySelector('main')?.scrollHeight ?? document.documentElement.scrollHeight)
  const height = Math.min(Math.max(contentHeight, size.height), MAX_CAPTURE_HEIGHT)
  await page.setViewportSize({ width: size.width, height })
  await page.waitForTimeout(250)
}

async function captureScreen(browser, screen, theme, size) {
  const { context, page } = await newPage(browser, theme, size, screen.flags)
  await page.goto(`${base}/#${screen.route}`)
  await page.waitForTimeout(900)
  await fitContentHeight(page, size)
  await page.screenshot({ path: join(outDir, `${screen.name}__${size.key}__${theme}.png`) })
  await context.close()
}

async function captureDialog(browser, dialog, theme, size) {
  const { context, page } = await newPage(browser, theme, size, dialog.flags)
  await page.goto(`${base}/#${dialog.route}`)
  await page.waitForTimeout(900)
  try {
    await dialog.open(page)
    if (dialog.full) await fitContentHeight(page, size)
    await page.screenshot({ path: join(outDir, `${dialog.name}__${size.key}__${theme}.png`) })
  } catch (error) {
    console.warn(`  ${dialog.name}: could not open (${error.message.split('\n')[0]})`)
  }
  await context.close()
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
for (const theme of THEMES) {
  for (const size of SIZES) {
    for (const screen of SCREENS.filter((item) => wanted(item.name))) {
      await captureScreen(browser, screen, theme, size)
      console.log(`${screen.name} ${size.key} ${theme}`)
    }
    for (const dialog of DIALOGS.filter((item) => wanted(item.name))) {
      await captureDialog(browser, dialog, theme, size)
      console.log(`${dialog.name} ${size.key} ${theme}`)
    }
  }
}
await browser.close()
