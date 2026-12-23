import fs from 'node:fs'
import { chromium } from 'playwright-core'
import { instrument, OUT } from './lib.mjs'

const out = {}

// ---- A. WebGL 被禁用时的降级 ----
const noGl = await chromium.launch({
  executablePath: '/opt/google/chrome/chrome', headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-3d-apis', '--disable-webgl', '--disable-webgl2'],
})
const p1 = await noGl.newPage({ viewport: { width: 1440, height: 900 } })
const r1 = instrument(p1)
await p1.goto('http://localhost:4173/#/workbench', { waitUntil: 'networkidle' })
await p1.waitForTimeout(1500)
out.noWebgl = await p1.evaluate(() => ({
  errorTitle: document.querySelector('.sf__error-title')?.textContent?.trim() ?? null,
  errorText: document.querySelector('.sf__error-text')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
  dataError: document.querySelector('.sf__host')?.getAttribute('data-solid-error'),
  canvas: !!document.querySelector('.sf__host canvas'),
  tools: [...document.querySelectorAll('.sf__tool')].map((b) => b.textContent.trim()),
  stepsClickable: document.querySelectorAll('.wb-step').length,
  legend: [...document.querySelectorAll('.sf__legend li')].map((l) => l.textContent.trim()),
}))
// 步骤联动在降级时是否仍工作（左栏“模型高亮”文字）
await p1.locator('.wb-step').nth(1).click()
await p1.waitForTimeout(400)
out.noWebgl.stepLinkage = await p1.evaluate(() => document.querySelector('.wb-left__now-title')?.textContent?.trim())
await p1.screenshot({ path: `${OUT}/11-no-webgl-fallback.png` })
out.noWebgl.console = r1.console.filter((t) => !t.includes('GL Driver'))
out.noWebgl.errors = r1.errors
await noGl.close()

// ---- B. OCR 完整流程（等足时间） ----
const b2 = await chromium.launch({ executablePath: '/opt/google/chrome/chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader'] })
const p2 = await b2.newPage({ viewport: { width: 1440, height: 900 } })
const r2 = instrument(p2)
await p2.goto('http://localhost:4173/#/practice/ocr?auto=1', { waitUntil: 'networkidle' })
await p2.waitForTimeout(9000)
out.ocr = await p2.evaluate(() => ({
  phaseLabel: [...document.querySelectorAll('button')].find((b) => /识别/.test(b.textContent))?.textContent.trim(),
  hasDone: document.body.innerText.includes('识别完成') || document.body.innerText.includes('共识别'),
  storeBtns: [...document.querySelectorAll('button')].filter((b) => /入库|加入题库/.test(b.textContent)).map((b) => b.textContent.trim()),
  questionLinks: [...document.querySelectorAll('a[href*="/question/"]')].map((a) => a.textContent.trim()),
  knowledgeTags: [...document.querySelectorAll('.tag')].map((t) => t.textContent.trim()).slice(0, 10),
  body: document.body.innerText.replace(/\s+/g, ' ').slice(-900),
}))
await p2.screenshot({ path: `${OUT}/12-ocr-done.png`, fullPage: true })
// 全部入库
const storeAll = p2.getByRole('button', { name: /全部入库/ }).first()
if (await storeAll.count()) {
  await storeAll.click(); await p2.waitForTimeout(600)
  out.ocr.afterStoreAll = await p2.evaluate(() => ({ btns: [...document.querySelectorAll('button')].filter((b) => /入库|题库/.test(b.textContent)).map((b) => b.textContent.trim()), body: document.body.innerText.replace(/\s+/g, ' ').slice(-400) }))
}
out.ocr.console = r2.console.filter((t) => !t.includes('GL Driver'))
out.ocr.errors = r2.errors
await b2.close()

fs.writeFileSync('/tmp/qa-tools/out-extra.json', JSON.stringify(out, null, 2))
console.log(JSON.stringify(out, null, 2))
