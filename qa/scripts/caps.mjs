import { chromium } from 'playwright-core'
import { OUT } from './lib.mjs'

const b = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader'] })
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
const p = await ctx.newPage()
await p.goto('http://localhost:4173/#/workbench', { waitUntil: 'networkidle' })
await p.waitForTimeout(1500)
// Q1 三个步骤（默认分栏比例，未拖动）
for (let s = 0; s < 3; s++) {
  await p.locator('.wb-step').nth(s).click()
  await p.waitForTimeout(350)
  await p.locator('.sf__stage').screenshot({ path: `${OUT}/default-q1-step${s + 1}.png` })
}
// Q2
await p.locator('.wb-preset').nth(1).click()
await p.waitForTimeout(1200)
for (let s = 0; s < 3; s++) {
  await p.locator('.wb-step').nth(s).click()
  await p.waitForTimeout(350)
  await p.locator('.sf__stage').screenshot({ path: `${OUT}/default-q2-step${s + 1}.png` })
}
// Q4 第2/3步对比
await p.locator('.wb-preset').nth(3).click()
await p.waitForTimeout(1200)
for (const s of [1, 2]) {
  await p.locator('.wb-step').nth(s).click()
  await p.waitForTimeout(350)
  await p.locator('.wb-model').screenshot({ path: `${OUT}/default-q4-step${s + 1}.png` })
}
console.log('done')
await b.close()
