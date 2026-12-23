import fs from 'node:fs'
import { launch, instrument, OUT } from './lib.mjs'

const out = {}
const browser = await launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const rec = instrument(page)
await page.goto('http://localhost:4173/#/workbench', { waitUntil: 'networkidle' })
await page.waitForTimeout(1200)

const state = () => page.evaluate(() => ({
  title: document.querySelector('.wb-left__title')?.textContent?.trim(),
  stem: document.querySelector('.wb-stem')?.innerText?.replace(/\s+/g, ' ').trim().slice(0, 90),
  stemNote: document.querySelector('.wb-stem__note')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
  msgs: [...document.querySelectorAll('.wb-msg__bubble')].map((b) => b.innerText.replace(/\s+/g, ' ').slice(0, 70)),
  demoNotes: [...document.querySelectorAll('.wb-msg__demo')].map((e) => e.textContent.trim()),
  tags: [...document.querySelectorAll('.wb-msg__tag')].map((e) => e.textContent.trim()),
  chatCount: document.querySelectorAll('.wb-msg').length,
  kinds: document.querySelector('.wb-left__titles .tag--outline')?.textContent?.trim(),
}))

// 1) 关键词命中：正方体
await page.locator('.wb-composer__input').fill('正方体棱长 2，求截面 A₁BD 的面积')
await page.locator('.wb-composer__input').press('Enter')
const pendingState = await page.evaluate(() => ({
  typing: !!document.querySelector('.wb-msg__bubble--typing'),
  presetDisabled: [...document.querySelectorAll('.wb-preset')].every((b) => b.disabled),
  sendLabel: document.querySelector('.wb-composer .btn--primary')?.textContent?.trim(),
  sendDisabled: document.querySelector('.wb-composer .btn--primary')?.disabled,
  status: document.querySelector('.wb-right__head .tiny')?.textContent?.replace(/\s+/g, ' ').trim(),
}))
await page.waitForTimeout(1000)
out.inputCube = { ...(await state()), pendingState }
await page.screenshot({ path: `${OUT}/09-freeinput-cube.png` })

// 2) 一次函数（关键词命中二次函数模板）
await page.locator('.wb-composer__input').fill('求一次函数 y = 2x + 1 的图象与 x 轴的交点')
await page.locator('.wb-composer__input').press('Enter')
await page.waitForTimeout(1000)
out.inputLinear = await state()
await page.screenshot({ path: `${OUT}/10-freeinput-linear.png` })

// 3) 无关文本 → 兜底
await page.locator('.wb-composer__input').fill('今天天气不错，想打篮球')
await page.locator('.wb-composer__input').press('Enter')
await page.waitForTimeout(1000)
out.inputUnrelated = await state()

// 4) Shift+Enter 换行，不发送
const beforeShiftEnter = (await state()).chatCount
await page.locator('.wb-composer__input').fill('第一行')
await page.locator('.wb-composer__input').press('Shift+Enter')
await page.locator('.wb-composer__input').type('第二行')
const draftText = await page.locator('.wb-composer__input').inputValue()
out.shiftEnter = { before: beforeShiftEnter, after: (await state()).chatCount, draftText }

// 5) 发送按钮在空输入时禁用
await page.locator('.wb-composer__input').fill('')
out.emptySendDisabled = await page.locator('.wb-composer .btn--primary').isDisabled()

// 6) 清空对话
await page.getByRole('button', { name: '清空对话' }).click()
await page.waitForTimeout(400)
out.afterReset = await state()

// 7) 上一步/下一步按钮边界
await page.locator('.wb-preset').nth(1).click()
await page.waitForTimeout(1000)
out.navBtns = { prevDisabledAtStep1: await page.getByRole('button', { name: '上一步' }).isDisabled() }
await page.getByRole('button', { name: '下一步' }).click()
await page.getByRole('button', { name: '下一步' }).click()
await page.waitForTimeout(300)
out.navBtns.nextDisabledAtLast = await page.getByRole('button', { name: '下一步' }).isDisabled()
out.navBtns.stepIdx = await page.evaluate(() => [...document.querySelectorAll('.wb-step')].findIndex((el) => el.classList.contains('wb-step--active')))
out.navBtns.nowTitle = await page.evaluate(() => document.querySelector('.wb-left__now-title')?.textContent?.trim())
out.navBtns.sfStep = await page.evaluate(() => document.querySelector('.sf__host')?.getAttribute('data-active-step'))

// 8) 未渲染的原始数学标记检查（页面可见 $ / \frac 等）
out.rawMathLeak = await page.evaluate(() => {
  const texts = []
  document.querySelectorAll('.wb-page *').forEach((el) => {
    if (el.children.length === 0) {
      const t = el.textContent || ''
      if (t.includes('$') || t.includes('\\frac') || t.includes('\\sqrt') || t.includes('\\angle')) texts.push(t.slice(0, 60))
    }
  })
  return texts
})
// 9) KaTeX 渲染数量
out.katexCount = await page.evaluate(() => ({
  katex: document.querySelectorAll('.katex').length,
  errors: document.querySelectorAll('.katex-error').length,
  mathml: document.querySelectorAll('.katex-mathml').length,
}))

out.console = rec.console.filter((t) => !t.includes('GL Driver Message'))
out.errors = rec.errors
out.net = rec.net
fs.writeFileSync('/tmp/qa-tools/out-wb3.json', JSON.stringify(out, null, 2))
console.log(JSON.stringify(out, null, 2))
await browser.close()
