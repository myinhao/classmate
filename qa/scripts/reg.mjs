import fs from 'node:fs'
import { launch, instrument, OUT } from './lib.mjs'

const out = {}
const browser = await launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const rec = instrument(page)
const go = async (hash, ms = 900) => { await page.goto(`http://localhost:4173/#${hash}`, { waitUntil: 'networkidle' }); await page.waitForTimeout(ms) }
const step = async (name, fn) => { try { out[name] = await fn() } catch (e) { out[name] = { ERROR: String(e).slice(0, 200) } } }

// ---------- 首页 ----------
await step('home', async () => {
  await go('/')
  const data = await page.evaluate(() => ({
    heroTitle: document.querySelector('.hero__title')?.innerText.replace(/\s+/g, ' '),
    primaryCta: document.querySelector('.hero .btn--primary')?.textContent?.trim(),
    stats: [...document.querySelectorAll('.stat-card')].map((c) => c.innerText.replace(/\s+/g, ' ').slice(0, 30)),
    flows: document.querySelectorAll('.flow-card').length,
    lessons: document.querySelectorAll('.lesson-card').length,
    reviewRows: document.querySelectorAll('.list-row').length,
    profile: document.querySelector('.profile-strip')?.innerText.replace(/\s+/g, ' ').slice(0, 60),
    katexErrors: document.querySelectorAll('.katex-error').length,
    footer: document.querySelector('.app-footer')?.innerText.replace(/\s+/g, ' ').slice(0, 60),
  }))
  await page.screenshot({ path: `${OUT}/r1-home.png`, fullPage: true })
  return data
})

await step('lessonFromHome', async () => {
  await page.locator('.lesson-card').first().click()
  await page.waitForTimeout(1300)
  return { url: page.url(), h1: await page.locator('h1').first().innerText() }
})

// ---------- 课程目录 ----------
await step('course', async () => {
  await go('/course')
  const base = await page.evaluate(() => ({
    title: document.querySelector('.page-title')?.innerText.replace(/\s+/g, ' '),
    tabs: [...document.querySelectorAll('.tab')].map((t) => t.textContent.trim()).slice(0, 8),
    chapters: document.querySelectorAll('.chapter__head').length,
    points: document.querySelectorAll('.point-row__name').length,
    lessons: document.querySelectorAll('.mini-lesson').length,
  }))
  await page.locator('.chapter__head').first().click()
  await page.waitForTimeout(500)
  const expanded = await page.evaluate(() => ({
    chapterOpen: document.querySelector('.chapter__head')?.getAttribute('aria-expanded') ?? null,
    points: document.querySelectorAll('.point-row__name').length,
  }))
  await page.screenshot({ path: `${OUT}/r2-course.png`, fullPage: true })
  // 切换年级 tab
  const tabLabels = await page.locator('.tab').allInnerTexts()
  await page.locator('.tab').nth(2).click()
  await page.waitForTimeout(600)
  const afterTab = await page.evaluate(() => ({
    chapters: document.querySelectorAll('.chapter__head').length,
    firstChapter: document.querySelector('.chapter__head')?.innerText.replace(/\s+/g, ' ').slice(0, 30),
    body: document.body.innerText.replace(/\s+/g, ' ').slice(0, 120),
  }))
  // 搜索
  await page.locator('input[type=search]').fill('相似')
  await page.waitForTimeout(700)
  const search = await page.evaluate(() => ({
    hasKeyword: document.body.innerText.includes('相似'),
    chapters: document.querySelectorAll('.chapter__head').length,
    points: document.querySelectorAll('.point-row__name').length,
    body: document.body.innerText.replace(/\s+/g, ' ').slice(0, 200),
  }))
  await page.screenshot({ path: `${OUT}/r3-course-search.png`, fullPage: true })
  await page.locator('input[type=search]').fill('')
  await page.waitForTimeout(400)
  return { base, expanded, tabLabels, afterTab, search }
})

// ---------- 精讲课程页 ----------
await step('lesson', async () => {
  await go('/course')
  const href = await page.locator('a[href*="/lesson/"]').first().getAttribute('href')
  await go(href.replace('#', ''), 1400)
  const data = await page.evaluate(() => ({
    url: location.hash,
    h1: document.querySelector('h1')?.innerText.replace(/\s+/g, ' '),
    blocks: [...document.querySelectorAll('.block__title')].map((e) => e.innerText.replace(/\s+/g, ' ')),
    figures: document.querySelectorAll('figure svg').length,
    videos: document.querySelectorAll('video').length,
    manimText: document.querySelector('[class*="manim"]')?.innerText?.replace(/\s+/g, ' ').slice(0, 160) ?? null,
    katexErrors: document.querySelectorAll('.katex-error').length,
    canvas: document.querySelectorAll('canvas').length,
    bodyLen: document.body.innerText.length,
    bodySnip: document.body.innerText.replace(/\s+/g, ' ').slice(0, 300),
  }))
  await page.screenshot({ path: `${OUT}/r4-lesson.png`, fullPage: true })
  return data
})

// ---------- 题目讲解（题图） ----------
await step('question', async () => {
  await go('/review')
  const links = await page.locator('a[href*="/question/"]').all()
  const hrefs = []
  for (const l of links.slice(0, 3)) hrefs.push(await l.getAttribute('href'))
  const results = []
  for (const h of hrefs) {
    await go(h.replace('#', ''), 1000)
    results.push(await page.evaluate(() => ({
      url: location.hash,
      stem: document.querySelector('.question__stem')?.innerText.replace(/\s+/g, ' ').slice(0, 60),
      figureTitle: document.querySelector('.figure-card__title')?.textContent?.trim() ?? null,
      svgs: document.querySelectorAll('figure svg').length,
      steps: document.querySelectorAll('.step__title').length,
      noFigure: document.body.innerText.includes('本题无需绘图'),
    })))
  }
  await go(hrefs[1]?.replace('#', '') ?? '/review', 1000)
  await page.screenshot({ path: `${OUT}/r5-question.png`, fullPage: true })
  // 分步显示
  const beforeSteps = await page.locator('.step__title').count()
  await page.getByRole('button', { name: /下一步|显示全部/ }).first().click().catch(() => {})
  await page.waitForTimeout(500)
  return { hrefs, results, beforeSteps, afterSteps: await page.locator('.step__title').count() }
})

// ---------- 拍照识题 ----------
await step('ocr', async () => {
  await go('/practice/ocr')
  const initial = await page.evaluate(() => ({
    title: document.querySelector('.page-title')?.innerText.replace(/\s+/g, ' '),
    fileInput: !!document.querySelector('input[type=file]'),
    stages: [...document.querySelectorAll('.stage, li')].map((e) => e.innerText.replace(/\s+/g, ' ')).slice(0, 6),
  }))
  fs.writeFileSync('/tmp/qa-tools/sample.png', Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'))
  await page.locator('input[type=file]').setInputFiles('/tmp/qa-tools/sample.png')
  await page.waitForTimeout(600)
  const afterPick = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').match(/已选择照片[^ ]*/)?.[0] ?? null)
  await page.getByRole('button', { name: '开始识别' }).click()
  await page.waitForTimeout(400)
  const running = await page.evaluate(() => ({
    label: [...document.querySelectorAll('button')].find((b) => /识别/.test(b.textContent))?.textContent.trim(),
    disabled: [...document.querySelectorAll('button')].find((b) => /识别/.test(b.textContent))?.disabled,
    body: document.body.innerText.replace(/\s+/g, ' ').slice(0, 200),
  }))
  await page.waitForTimeout(3200)
  const done = await page.evaluate(() => ({
    text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 700),
    cards: document.querySelectorAll('.card').length,
    storeBtns: [...document.querySelectorAll('button')].filter((b) => /加入题库|全部入库/.test(b.textContent)).length,
    links: [...document.querySelectorAll('a[href*="/question/"]')].length,
    matchTags: [...document.querySelectorAll('.tag')].map((t) => t.textContent.trim()).slice(0, 12),
  }))
  await page.screenshot({ path: `${OUT}/r6-ocr.png`, fullPage: true })
  const storeBtn = page.getByRole('button', { name: /加入题库/ }).first()
  let storeResult = null
  if (await storeBtn.count()) {
    const labelBefore = await storeBtn.innerText()
    await storeBtn.click()
    await page.waitForTimeout(500)
    storeResult = { labelBefore, labelAfter: await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => /已入库|加入题库/.test(b.textContent)).map((b) => b.textContent.trim())[0] ?? null) }
  }
  return { initial, afterPick, running, done, storeResult }
})

// ---------- Agent 搜题 ----------
await step('search', async () => {
  await go('/search')
  const initial = await page.evaluate(() => ({ canRun: !document.querySelector('.btn--primary')?.disabled, hint: document.body.innerText.includes('请从下拉列表中选择一个知识点') }))
  await page.locator('input[placeholder*="知识点"]').fill('相似')
  await page.waitForTimeout(600)
  const suggestCount = await page.locator('.combo__item').count()
  await page.locator('.combo__item').first().click()
  await page.waitForTimeout(300)
  await page.locator('textarea').fill('相似三角形面积比 深圳中考真题')
  await page.waitForTimeout(200)
  const canRunAfter = await page.evaluate(() => !document.querySelector('.btn--primary')?.disabled)
  await page.getByRole('button', { name: /开始检索并出题/ }).click()
  await page.waitForTimeout(500)
  const running = await page.evaluate(() => document.body.innerText.includes('正在联网检索') || document.body.innerText.includes('Agent 正在处理'))
  await page.waitForTimeout(4000)
  const done = await page.evaluate(() => ({
    resultsTitle: [...document.querySelectorAll('.section-title')].map((e) => e.textContent.trim()).filter((t) => /检索结果|生成/.test(t)),
    cards: document.querySelectorAll('.question-card').length,
    trace: document.querySelectorAll('.trace__item').length,
    links: document.querySelectorAll('a[href*="/question/"]').length,
    svgInCards: document.querySelectorAll('.question-card svg').length,
    body: document.body.innerText.replace(/\s+/g, ' ').slice(0, 400),
  }))
  await page.screenshot({ path: `${OUT}/r7-search.png`, fullPage: true })
  // 点第一道题进入讲解
  let detail = null
  const firstLink = page.locator('.question-card a[href*="/question/"]').first()
  if (await firstLink.count()) {
    const href = await firstLink.getAttribute('href').catch(() => null)
    if (href) { await go(href.replace('#', ''), 900); detail = { url: page.url(), stem: await page.evaluate(() => document.querySelector('.question__stem')?.innerText.slice(0, 40) ?? null) } }
  }
  return { initial, suggestCount, canRunAfter, running, done, detail }
})

// ---------- 复习 ----------
await step('review', async () => {
  await go('/review')
  const before = await page.evaluate(() => ({
    title: document.querySelector('.page-title')?.innerText.replace(/\s+/g, ' '),
    due: document.querySelectorAll('.review').length,
    dueTag: [...document.querySelectorAll('.tag--warn')].map((t) => t.textContent.trim()),
    empty: document.body.innerText.includes('今天没有到期的复习'),
    buttons: [...document.querySelectorAll('button')].map((b) => b.textContent.trim()).filter(Boolean).slice(0, 8),
    body: document.body.innerText.replace(/\s+/g, ' ').slice(0, 300),
  }))
  await page.screenshot({ path: `${OUT}/r8-review.png`, fullPage: true })
  let after = null
  const remember = page.getByRole('button', { name: '记住了' }).first()
  if (await remember.count()) {
    await remember.click()
    await page.waitForTimeout(700)
    after = await page.evaluate(() => ({
      due: document.querySelectorAll('.review').length,
      toast: document.querySelector('[class*="toast"]')?.textContent?.trim() ?? null,
      body: document.body.innerText.replace(/\s+/g, ' ').slice(0, 200),
    }))
  }
  return { before, after }
})

// ---------- 全局导航 ----------
await step('nav', async () => {
  const rows = []
  for (const href of ['/', '/workbench', '/course', '/practice', '/search', '/review', '/about']) {
    await go(href, 700)
    rows.push(await page.evaluate((h) => ({
      h,
      h1: document.querySelector('h1')?.innerText.replace(/\s+/g, ' ').slice(0, 40) ?? null,
      mainLen: document.querySelector('main')?.innerText.trim().length ?? 0,
      activeNav: document.querySelector('.nav__link--active')?.textContent?.trim(),
    }), href))
  }
  return rows
})

out.console = rec.console.filter((t) => !t.includes('GL Driver Message'))
out.errors = rec.errors
out.net = rec.net
fs.writeFileSync('/tmp/qa-tools/out-reg.json', JSON.stringify(out, null, 2))
console.log('saved')
await browser.close()
