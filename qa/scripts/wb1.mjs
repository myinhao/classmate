import fs from 'node:fs'
import { launch, instrument, analyze, OUT } from './lib.mjs'

const r = {}
const browser = await launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const rec = instrument(page)

// ---------- 1. 入口：首页主按钮 ----------
await page.goto('http://localhost:4173/#/', { waitUntil: 'networkidle' })
await page.waitForTimeout(600)
r.entry = {}
r.entry.homeMainBtnText = await page.locator('.hero .btn--primary').first().innerText()
r.entry.homeMainBtnHref = await page.locator('.hero .btn--primary').first().getAttribute('href')
await page.screenshot({ path: `${OUT}/01-home.png`, fullPage: false })
await page.locator('.hero .btn--primary').first().click()
await page.waitForTimeout(900)
r.entry.urlAfterHomeBtn = page.url()

// ---------- 2. 入口：导航橙色胶囊 ----------
await page.goto('http://localhost:4173/#/course', { waitUntil: 'networkidle' })
await page.waitForTimeout(400)
const cta = page.locator('.nav__link--cta')
r.entry.navCtaText = (await cta.innerText()).trim()
r.entry.navCtaBg = await cta.evaluate((el) => getComputedStyle(el).backgroundImage.slice(0, 80))
await cta.click()
await page.waitForTimeout(900)
r.entry.urlAfterNavCta = page.url()
r.entry.navCtaActive = await cta.evaluate((el) => el.className)
await page.screenshot({ path: `${OUT}/02-workbench-initial.png` })

// ---------- 3. 初始布局度量 ----------
const measure = () => page.evaluate(() => {
  const q = (s) => document.querySelector(s)
  const left = q('.wb-left')?.getBoundingClientRect()
  const right = q('.wb-right')?.getBoundingClientRect()
  const shell = q('.wb-shell')?.getBoundingClientRect()
  const body = q('.wb-body')
  const bs = body ? getComputedStyle(body) : null
  const model = q('.wb-model')?.getBoundingClientRect()
  const steps = q('.wb-steps')?.getBoundingClientRect()
  return {
    leftW: Math.round(left?.width ?? 0), rightW: Math.round(right?.width ?? 0), shellW: Math.round(shell?.width ?? 0),
    shellH: Math.round(shell?.height ?? 0),
    bodyDisplay: bs?.display, bodyDir: bs?.flexDirection,
    modelW: Math.round(model?.width ?? 0), modelH: Math.round(model?.height ?? 0),
    stepsW: Math.round(steps?.width ?? 0), stepsX: Math.round(steps?.x ?? 0), modelX: Math.round(model?.x ?? 0),
    docScrollW: document.scrollingElement.scrollWidth, docClientW: document.scrollingElement.clientWidth,
    dividerVisible: getComputedStyle(q('.wb-divider')).display !== 'none',
  }
})
r.initial = await measure()

// ---------- 4. 拖动分界线到最右（右栏最小） ----------
const div = page.locator('.wb-divider')
const box = await div.boundingBox()
const cy = box.y + box.height / 2
await page.mouse.move(box.x + box.width / 2, cy)
await page.mouse.down()
for (let i = 1; i <= 12; i++) await page.mouse.move(box.x + box.width / 2 + i * 80, cy, { steps: 2 })
await page.mouse.up()
await page.waitForTimeout(250)
r.dragFarRight = await measure()
await page.screenshot({ path: `${OUT}/03-split-left-max.png` })

// ---------- 5. 左栏最窄：右栏拉大 ----------
const box2 = await page.locator('.wb-divider').boundingBox()
await page.mouse.move(box2.x + box2.width / 2, cy)
await page.mouse.down()
for (let i = 1; i <= 12; i++) await page.mouse.move(box2.x + box2.width / 2 - i * 80, cy, { steps: 2 })
await page.mouse.up()
await page.waitForTimeout(250)
r.dragFarLeft = await measure()
await page.screenshot({ path: `${OUT}/04-split-left-min.png` })
// 窄栏下模型与题解是否错位/溢出
r.dragFarLeftOverflow = await page.evaluate(() => {
  const left = document.querySelector('.wb-left')
  const body = document.querySelector('.wb-body')
  const cards = [...document.querySelectorAll('.wb-model, .wb-steps')].map((el) => {
    const b = el.getBoundingClientRect()
    return { cls: el.className.split(' ')[1], x: Math.round(b.x), w: Math.round(b.width), h: Math.round(b.height), bottom: Math.round(b.bottom) }
  })
  return {
    leftScrollW: left.scrollWidth, leftClientW: left.clientWidth,
    bodyScrollH: body.scrollHeight, bodyClientH: body.clientHeight, bodyOverflowY: getComputedStyle(body).overflowY,
    cards,
    canvas: (() => { const c = document.querySelector('.sf__host canvas'); return c ? [c.clientWidth, c.clientHeight] : null })(),
  }
})

// ---------- 6. 键盘调整 ----------
await page.locator('.wb-divider').focus()
const beforeKey = (await measure()).leftW
await page.keyboard.press('ArrowRight')
await page.waitForTimeout(200)
const afterKeyR = (await measure()).leftW
await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft')
await page.waitForTimeout(200)
const afterKeyL = (await measure()).leftW
r.keyboard = { beforeKey, afterKeyR, afterKeyL, deltaR: afterKeyR - beforeKey, deltaL: afterKeyL - afterKeyR, focusable: await page.evaluate(() => document.activeElement?.getAttribute('role')) }

// ---------- 7. 窗口缩放：1100 以下堆叠 ----------
await page.setViewportSize({ width: 1000, height: 800 })
await page.waitForTimeout(400)
r.responsive1000 = await measure()
await page.screenshot({ path: `${OUT}/05-responsive-1000.png` })
await page.setViewportSize({ width: 640, height: 900 })
await page.waitForTimeout(400)
r.responsive640 = await measure()
await page.screenshot({ path: `${OUT}/06-responsive-640.png` })
await page.setViewportSize({ width: 1440, height: 900 })
await page.waitForTimeout(500)
r.restored = await measure()

// ---------- 8. 窄屏下 3D/2D 是否仍渲染 ----------
r.console = rec.console
r.errors = rec.errors
r.net = rec.net

fs.writeFileSync('/tmp/qa-tools/out-wb1.json', JSON.stringify(r, null, 2))
console.log(JSON.stringify(r, null, 2))
await browser.close()
