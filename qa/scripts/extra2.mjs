import fs from 'node:fs'
import { launch, instrument, OUT } from './lib.mjs'

const out = {}
const browser = await launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const rec = instrument(page)
await page.goto('http://localhost:4173/#/workbench', { waitUntil: 'networkidle' })
await page.waitForTimeout(1300)

const leftW = () => page.evaluate(() => Math.round(document.querySelector('.wb-left').getBoundingClientRect().width))
const bodyMode = () => page.evaluate(() => {
  const b = document.querySelector('.wb-body')
  const cs = getComputedStyle(b)
  const m = document.querySelector('.wb-model').getBoundingClientRect()
  const s = document.querySelector('.wb-steps').getBoundingClientRect()
  return { display: cs.display, dir: cs.flexDirection, modelW: Math.round(m.width), stepsW: Math.round(s.width), stacked: Math.abs(m.x - s.x) < 4 }
})

// 拖到 ~770 / ~750 观察容器查询阈值
const div = await page.locator('.wb-divider').boundingBox()
const cy = div.y + div.height / 2
const targetLeft = async (w) => {
  const cur = await leftW()
  const x0 = (await page.locator('.wb-divider').boundingBox()).x + 5
  await page.mouse.move(x0, cy)
  await page.mouse.down()
  await page.mouse.move(x0 + (w - cur), cy, { steps: 10 })
  await page.mouse.up()
  await page.waitForTimeout(300)
}
await targetLeft(820)
out.at820 = { left: await leftW(), ...(await bodyMode()) }
await page.screenshot({ path: `${OUT}/13-left-820.png` })
await targetLeft(770)
out.at770 = { left: await leftW(), ...(await bodyMode()) }
await targetLeft(745)
out.at745 = { left: await leftW(), ...(await bodyMode()) }
await page.screenshot({ path: `${OUT}/14-left-745.png` })
await targetLeft(760)
out.at760 = { left: await leftW(), ...(await bodyMode()) }

// 3D 画布上滚轮/拖拽是否引起整页滚动
await page.setViewportSize({ width: 1440, height: 700 })
await page.waitForTimeout(400)
const cb = await page.locator('.sf__host canvas').boundingBox()
await page.mouse.move(cb.x + cb.width / 2, cb.y + cb.height / 2)
const scrollBefore = await page.evaluate(() => window.scrollY)
await page.mouse.wheel(0, 600)
await page.waitForTimeout(300)
const scrollAfterWheel = await page.evaluate(() => window.scrollY)
await page.mouse.down(); await page.mouse.move(cb.x + 60, cb.y + 40, { steps: 6 }); await page.mouse.up()
await page.waitForTimeout(200)
const scrollAfterDrag = await page.evaluate(() => window.scrollY)
out.pageScroll = { scrollBefore, scrollAfterWheel, scrollAfterDrag, view: await page.evaluate(() => document.querySelector('.sf__host')?.dataset.view) }
await page.setViewportSize({ width: 1440, height: 900 })
await page.waitForTimeout(400)

// 连点防护：pending 期间再点预置题
await page.locator('.wb-preset').nth(2).click()
await page.waitForTimeout(120)
const during = await page.evaluate(() => ({ pending: !!document.querySelector('.wb-msg__bubble--typing'), presetsDisabled: [...document.querySelectorAll('.wb-preset')].every((b) => b.disabled) }))
await page.locator('.wb-preset').nth(3).click({ force: true })
await page.waitForTimeout(1000)
out.rapidClick = { during, finalTitle: await page.evaluate(() => document.querySelector('.wb-left__title')?.textContent?.trim()), msgs: await page.evaluate(() => document.querySelectorAll('.wb-msg').length) }

// 对话滚动到底部
for (let i = 0; i < 4; i++) {
  await page.locator('.wb-preset').nth(i).click()
  await page.waitForTimeout(850)
}
out.chatScroll = await page.evaluate(() => {
  const el = document.querySelector('.wb-chat')
  return { scrollTop: Math.round(el.scrollTop), scrollH: el.scrollHeight, clientH: el.clientHeight, atBottom: el.scrollTop + el.clientHeight >= el.scrollHeight - 4, msgs: document.querySelectorAll('.wb-msg').length }
})
await page.screenshot({ path: `${OUT}/15-chat-long.png` })

// 二级题切换后 3D 画布是否复用同一 canvas（无 WebGL 上下文泄漏迹象）
out.canvasReuse = await page.evaluate(() => ({ canvasCount: document.querySelectorAll('.sf__host canvas').length }))

out.console = rec.console.filter((t) => !t.includes('GL Driver Message'))
out.errors = rec.errors
out.net = rec.net
fs.writeFileSync('/tmp/qa-tools/out-extra2.json', JSON.stringify(out, null, 2))
console.log(JSON.stringify(out, null, 2))
await browser.close()
