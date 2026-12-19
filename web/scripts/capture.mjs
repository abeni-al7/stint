// Captures the states the finish review looks at:
//   node scripts/capture.mjs [url] [out-dir]  (PW_CHANNEL=chrome uses the installed Chrome)

import { chromium } from 'playwright'

const url = (process.argv[2] ?? 'http://localhost:5300/').replace(/\/$/, '')
const out = process.argv[3] ?? '.impeccable/review'
const errors = []
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL })

async function page(width, height, path = '/?e=ward') {
  const p = await browser.newPage({ viewport: { width, height } })
  p.on('pageerror', (e) => errors.push(String(e)))
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await p.goto(url + path)
  await p.locator('.verdict li, .even, .count').first().waitFor({ timeout: 40000 })
  await p.evaluate(() => document.fonts.ready)
  await p.locator('.busy').waitFor({ state: 'detached', timeout: 40000 }).catch(() => {})
  await p.waitForTimeout(400)
  return p
}

const shot = (p, name, opts = {}) => p.screenshot({ path: `${out}/${name}.png`, ...opts })
const part = (p, sel, name) => p.locator(sel).screenshot({ path: `${out}/${name}.png` })
const overflow = {}
const measure = async (p, name) => (overflow[name] = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth))

const full = { fullPage: true }
const settled = async (p) => {
  await p.waitForTimeout(600)
  await p.locator('.busy').waitFor({ state: 'detached', timeout: 40000 })
  await p.waitForTimeout(500)
}

await Promise.all([
  (async () => {
    const d = await page(1440, 900)
    await shot(d, 'desktop')
    await shot(d, 'desktop-ward', full)
    await d.locator('.remedies button').first().click()
    await settled(d)
    await shot(d, 'desktop-used', full)
    await d.locator('tbody tr').nth(5).locator('.day').nth(9).click()
    await shot(d, 'desktop-menu')
    await d.keyboard.press('Escape')
    await d.locator('tfoot tr').first().locator('.day').nth(4).click()
    await shot(d, 'desktop-cover')
    await d.keyboard.press('Escape')
    for (const t of ['Shifts and cover', 'Dates and rules', 'Leave from messages']) {
      await d.getByRole('tab', { name: t }).click()
      await part(d, '.setup', 'desktop-' + t.split(' ')[0].toLowerCase())
    }
    await d.emulateMedia({ media: 'print' })
    await shot(d, 'print')
  })(),
  (async () => {
    const c = await page(1440, 900, '/?e=cafe')
    await shot(c, 'desktop-cafe', full)
    await c.getByRole('tab', { name: 'Dates and rules' }).click()
    await c.getByLabel('Weeks', { exact: true }).fill('4')
    await settled(c)
    await shot(c, 'desktop-four-weeks')
    await measure(c, 'four')
  })(),
  (async () => shot(await page(1440, 900, '/?e=support'), 'desktop-support'))(),
  ...[[1024, 768, 'tablet'], [390, 844, 'mobile'], [320, 640, 'small']].map(async ([w, h, name]) => {
    const m = await page(w, h)
    await shot(m, name, full)
    await measure(m, name)
  }),
  (async () => {
    const m = await page(390, 844, '/?e=cafe')
    await m.locator('tbody tr').nth(2).locator('.day').nth(3).click()
    await shot(m, 'mobile-menu')
  })(),
  (async () => {
    const s = await page(1440, 900)
    await s.locator('.bill tbody tr').nth(5).locator('.day').nth(2).click()
    await s.getByRole('button', { name: 'Away', exact: true }).click()
    await s.waitForTimeout(100)
    await shot(s, 'desktop-solving')
    await s.getByRole('button', { name: 'Stop' }).click()
    await shot(s, 'desktop-stopped')
    await s.getByRole('tab', { name: 'Dates and rules' }).click()
    await s.getByLabel('Weeks', { exact: true }).fill('9')
    await part(s, '.setup', 'desktop-range')
  })(),
  (async () => shot(await page(390, 844, '/?e=support'), 'mobile-support', full))(),
])

await browser.close()
console.log(JSON.stringify({ errors, overflow }))
