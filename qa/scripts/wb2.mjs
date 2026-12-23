import fs from 'node:fs'
import { launch, instrument, analyze, OUT } from './lib.mjs'

const out = { questions: [], interactions: {}, linkage: {} }
const browser = await launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const rec = instrument(page)
await page.goto('http://localhost:4173/#/workbench', { waitUntil: 'networkidle' })
await page.waitForTimeout(1200)

async function snapshotState() {
  return page.evaluate(() => {
    const q = (s) => document.querySelector(s)
    const host = q('.sf__host')
    const canvas = host?.querySelector('canvas')
    return {
      title: q('.wb-left__title')?.textContent?.trim(),
      category: q('.wb-left__head .tiny')?.textContent?.trim(),
      kindTag: q('.wb-left__titles .tag--outline')?.textContent?.trim(),
      difficulty: q('.wb-left__titles .tag--gray')?.textContent?.trim(),
      stepCount: document.querySelectorAll('.wb-step').length,
      stepTitles: [...document.querySelectorAll('.wb-step__title')].map((e) => e.textContent.trim()),
      answerText: q('.wb-steps__answer-text')?.innerText?.replace(/\s+/g, ''),
      stemText: q('.wb-stem')?.innerText?.replace(/\s+/g, ' ').slice(0, 120),
      modelHint: q('.wb-model__head .tiny')?.textContent?.trim(),
      caption: q('.sf__cap')?.innerText?.replace(/\s+/g, ' ').trim() ?? null,
      has3d: !!canvas,
      canvasSize: canvas ? [canvas.clientWidth, canvas.clientHeight] : null,
      has2d: !!q('.qb-figure, .qf, figure svg, .wb-model svg'),
      svgCount: document.querySelectorAll('.wb-model svg').length,
      qfStep: q('.qf__step')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
      activeStepAttr: host?.getAttribute('data-active-step') ?? null,
      nowTitle: q('.wb-left__now-title')?.textContent?.trim(),
      activeStepIdx: [...document.querySelectorAll('.wb-step')].findIndex((el) => el.classList.contains('wb-step--active')),
      chatMessages: document.querySelectorAll('.wb-msg').length,
    }
  })
}

const presets = await page.locator('.wb-preset').allInnerTexts()
out.presets = presets.map((t) => t.replace(/\s+/g, ' ').trim())

for (let i = 0; i < 4; i++) {
  if (i > 0) {
    await page.locator('.wb-preset').nth(i).click()
    await page.waitForTimeout(1100)
  }
  const base = await snapshotState()
  const steps = []
  for (let s = 0; s < base.stepCount; s++) {
    await page.locator('.wb-step').nth(s).click()
    await page.waitForTimeout(320)
    const stage = page.locator('.sf__stage')
    const shot = `${OUT}/q${i + 1}-step${s + 1}.png`
    if (base.has3d) await stage.screenshot({ path: shot })
    else await page.locator('.wb-model').screenshot({ path: shot })
    const detail = await page.evaluate(() => ({
      qfStep: document.querySelector('.qf__step')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
      active: document.querySelectorAll('.is-active').length,
      dim: document.querySelectorAll('.is-dim').length,
      activeIds: [...document.querySelectorAll('.is-active')].map((e) => e.getAttribute('data-id') || e.getAttribute('class')),
      nowTitle: document.querySelector('.wb-left__now-title')?.textContent?.trim(),
      activeStepAttr: document.querySelector('.sf__host')?.getAttribute('data-active-step'),
      chatLast: [...document.querySelectorAll('.wb-msg__text')].pop()?.innerText?.slice(0, 60),
    }))
    steps.push({ step: s + 1, ...detail, pixels: analyze(shot) })
  }
  await page.locator('.wb-model').screenshot({ path: `${OUT}/q${i + 1}-model-full.png` })
  out.questions.push({ ...base, steps })
}

// ---------- 3D 交互（回到第 1 题） ----------
await page.locator('.wb-preset').nth(0).click()
await page.waitForTimeout(1200)
const view = () => page.evaluate(() => document.querySelector('.sf__host')?.dataset.view)
const initialView = await view()
const canvasBox = await page.locator('.sf__host canvas').boundingBox()
const cx = canvasBox.x + canvasBox.width / 2
const cy = canvasBox.y + canvasBox.height / 2

// 拖拽旋转
await page.mouse.move(cx, cy)
await page.mouse.down()
await page.mouse.move(cx + 40, cy + 10, { steps: 4 })
await page.mouse.move(cx + 120, cy + 40, { steps: 8 })
await page.mouse.up()
await page.waitForTimeout(250)
const afterDrag = await view()
await page.screenshot({ path: `${OUT}/07-3d-rotated.png` })

// 滚轮缩放
await page.mouse.move(cx, cy)
await page.mouse.wheel(0, -400)
await page.waitForTimeout(250)
const afterWheelIn = await view()
await page.mouse.wheel(0, 800)
await page.waitForTimeout(250)
const afterWheelOut = await view()

// 自动旋转
await page.getByRole('button', { name: '自动旋转' }).click()
await page.waitForTimeout(200)
const ar1 = await view()
await page.waitForTimeout(900)
const ar2 = await view()
const arBtnLabel = await page.locator('.sf__tools .sf__tool').nth(1).innerText()
await page.getByRole('button', { name: '停止旋转' }).click()
await page.waitForTimeout(200)
const arPaused = await view()
await page.waitForTimeout(600)
const arPaused2 = await view()
await page.screenshot({ path: `${OUT}/08-3d-autorotate-off.png` })

// 缩放按钮
await page.getByRole('button', { name: '放大' }).click()
await page.waitForTimeout(200)
const afterZoomInBtn = await view()
await page.getByRole('button', { name: '缩小' }).click()
await page.waitForTimeout(200)
const afterZoomOutBtn = await view()

// 重置视角
await page.getByRole('button', { name: '重置视角' }).click()
await page.waitForTimeout(300)
const afterReset = await view()

// 双击复位
await page.mouse.move(cx, cy)
await page.mouse.down()
await page.mouse.move(cx - 100, cy - 30, { steps: 6 })
await page.mouse.up()
await page.waitForTimeout(200)
const afterDrag2 = await view()
await page.mouse.dblclick(cx, cy)
await page.waitForTimeout(300)
const afterDblClick = await view()

out.interactions = {
  initialView, afterDrag, afterWheelIn, afterWheelOut,
  autoRotate: { ar1, ar2, changed: ar1 !== ar2, arBtnLabel, arPaused, arPaused2, stopped: arPaused === arPaused2 },
  afterZoomInBtn, afterZoomOutBtn, afterReset, afterDrag2, afterDblClick,
  canvasBox: { w: Math.round(canvasBox.width), h: Math.round(canvasBox.height) },
}

out.console = rec.console.filter((t) => !t.includes('GL Driver Message'))
out.errors = rec.errors
out.net = rec.net
fs.writeFileSync('/tmp/qa-tools/out-wb2.json', JSON.stringify(out, null, 2))
console.log(JSON.stringify(out, (k, v) => (k === 'steps' ? v.map((s) => ({ step: s.step, qfStep: s.qfStep, active: s.active, dim: s.dim, nowTitle: s.nowTitle, attr: s.activeStepAttr, px: s.pixels })) : v), 2))
await browser.close()
