// Records the demo video from a running site:
//   node scripts/record-demo.mjs [url] [out-dir]
// Writes a .webm; docs/media holds the mp4 and gif made from it with ffmpeg.

import { chromium } from 'playwright'

const url = (process.argv[2] ?? 'https://stint-rota.vercel.app/').replace(/\/$/, '')
const out = process.argv[3] ?? 'demo-out'
const pause = (ms) => new Promise((r) => setTimeout(r, ms))

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, recordVideo: { dir: out, size: { width: 1440, height: 900 } } })
const page = await context.newPage()
const scrollTo = (selector, offset = 24) =>
  page.evaluate(([s, o]) => window.scrollTo({ top: document.querySelector(s).getBoundingClientRect().top + window.scrollY - o, behavior: 'smooth' }), [selector, offset])
const settled = async () => {
  await pause(500)
  await page.locator('.busy').waitFor({ state: 'detached', timeout: 30000 })
}
const cell = (person, day) => page.locator('.bill tbody tr').nth(person).locator('.day').nth(day)

// Christmas on the ward: no rota exists, and here is why.
await page.goto(url + '/?e=ward')
await page.evaluate(() => document.fonts.ready)
await page.locator('.remedies li').nth(3).waitFor({ timeout: 30000 })
await pause(4500)
await scrollTo('.bill')
await pause(3000)

// Take a change that has already been solved.
await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
await pause(900)
await page.getByRole('button', { name: /^Use this change: Ask/ }).first().click()
await settled()
await pause(3800)

// Fix one day off by hand. The rest is solved around it.
await cell(7, 4).click()
await pause(1500)
await page.getByRole('button', { name: 'Fix as off' }).click()
await settled()
await pause(3200)

// A desk with too few people: the reason is a count.
await page.getByRole('button', { name: 'Examples' }).click()
await pause(1000)
await page.getByRole('button', { name: /^A support desk/ }).click()
await page.locator('.remedies li').nth(1).waitFor({ timeout: 30000 })
await pause(3800)

await context.close()
await browser.close()
console.log(`video written to ${out}`)
