import fs from 'node:fs'
import { launch, instrument, OUT } from './lib.mjs'

const out = {}
const browser = await launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const rec = instrument(page)
const go = async (h, ms = 1000) => { await page.goto(`http://localhost:4173/#${h}`, { waitUntil: 'networkidle' }); await page.waitForTimeout(ms) }

// 1) 课程目录搜索
await go('/course')
await page.locator('input[type=search]').fill('相似')
await page.waitForTimeout(900)
out.courseSearch = await page.evaluate(() => ({
  body: document.body.innerText.replace(/\s+/g, ' ').slice(0, 700),
  resultCards: document.querySelectorAll('.card').length,
  links: [...document.querySelectorAll('a')].filter((a) => /相似/.test(a.textContent)).map((a) => a.textContent.replace(/\s+/g, ' ').slice(0, 30)).slice(0, 6),
}))
await page.screenshot({ path: `${OUT}/r3b-course-search.png`, fullPage: true })

// 2) 题目讲解：开始分步讲解
await go('/review')
const href = await page.locator('a[href*="/question/"]').first().getAttribute('href')
await go(href.replace('#', ''), 1200)
out.questionInitial = await page.evaluate(() => ({
  stem: document.querySelector('.question__stem')?.innerText.replace(/\s+/g, ' ').slice(0, 60),
  steps: document.querySelectorAll('.step__title').length,
  notice: document.querySelector('.notice')?.innerText.replace(/\s+/g, ' ').slice(0, 60),
  buttons: [...document.querySelectorAll('button')].map((b) => b.textContent.trim()).slice(0, 10),
  hasFigure: !!document.querySelector('.figure-card'),
  noFigure: document.body.innerText.includes('本题无需绘图'),
}))
await page.getByRole('button', { name: '开始分步讲解' }).click()
await page.waitForTimeout(600)
out.questionStep1 = await page.evaluate(() => ({
  steps: document.querySelectorAll('.step__title').length,
  stepTitles: [...document.querySelectorAll('.step__title')].map((e) => e.textContent.trim()),
  figureActive: document.querySelectorAll('.is-active').length,
}))
await page.getByRole('button', { name: '显示下一步' }).click()
await page.waitForTimeout(500)
out.questionStep2 = await page.evaluate(() => ({ steps: document.querySelectorAll('.step__title').length, figureActive: document.querySelectorAll('.is-active').length }))
await page.screenshot({ path: `${OUT}/r5b-question-steps.png`, fullPage: true })

// 3) 带题图的题目：q-chord-1
await go('/question/q-chord-1', 1200)
out.questionFigure = await page.evaluate(() => ({
  figureTitle: document.querySelector('.figure-card__title')?.textContent?.trim(),
  svgs: document.querySelectorAll('figure svg').length,
  svgText: document.querySelector('.figure-card svg')?.textContent?.replace(/\s+/g, ' ').slice(0, 120),
}))
await page.getByRole('button', { name: '开始分步讲解' }).click()
await page.waitForTimeout(600)
await page.getByRole('button', { name: '显示下一步' }).click()
await page.waitForTimeout(500)
out.questionFigure.highlight = await page.evaluate(() => ({
  active: document.querySelectorAll('.is-active').length,
  dim: document.querySelectorAll('.is-dim').length,
  activeTitle: document.querySelector('.qf__step')?.textContent?.replace(/\s+/g, ' ').trim(),
}))
await page.screenshot({ path: `${OUT}/r5c-question-figure.png`, fullPage: true })

// 4) OCR 结果区
await page.goto('http://localhost:4173/#/practice/ocr?auto=1', { waitUntil: 'networkidle' })
await page.waitForTimeout(4500)
out.ocr = await page.evaluate(() => ({
  body: document.body.innerText.replace(/\s+/g, ' ').slice(0, 1200),
  articles: document.querySelectorAll('article').length,
  storeBtns: [...document.querySelectorAll('button')].filter((b) => /入库|加入题库/.test(b.textContent)).map((b) => b.textContent.trim()),
  questionLinks: document.querySelectorAll('a[href*="/question/"]').length,
  katexErrors: document.querySelectorAll('.katex-error').length,
}))
await page.screenshot({ path: `${OUT}/r6b-ocr-done.png`, fullPage: true })

// 5) Agent 搜题结果 → 题目讲解
await go('/search')
await page.locator('input[placeholder*="知识点"]').fill('相似')
await page.waitForTimeout(700)
await page.locator('.combo__item').first().click()
await page.locator('textarea').fill('相似三角形面积比')
await page.getByRole('button', { name: /开始检索并出题/ }).click()
await page.waitForTimeout(4500)
out.search = await page.evaluate(() => ({
  body: document.body.innerText.replace(/\s+/g, ' ').slice(1600, 3000),
  cards: document.querySelectorAll('.qcard, .question-card, article').length,
  links: [...document.querySelectorAll('a[href*="/question/"]')].map((a) => a.getAttribute('href')),
  traceSteps: document.querySelectorAll('.trace__item').length,
}))
await page.screenshot({ path: `${OUT}/r7b-search-results.png`, fullPage: true })
const l = page.locator('a[href*="/question/"]').first()
if (await l.count()) {
  const h2 = await l.getAttribute('href')
  await go(h2.replace('#', ''), 1200)
  out.search.toQuestion = { url: page.url(), stem: await page.evaluate(() => document.querySelector('.question__stem')?.innerText.slice(0, 40) ?? null) }
}

out.console = rec.console.filter((t) => !t.includes('GL Driver Message'))
out.errors = rec.errors
out.net = rec.net
fs.writeFileSync('/tmp/qa-tools/out-reg2.json', JSON.stringify(out, null, 2))
console.log(JSON.stringify(out, null, 2).slice(0, 8000))
await browser.close()
