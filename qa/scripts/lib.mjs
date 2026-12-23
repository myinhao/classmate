import { chromium } from 'playwright-core'
import fs from 'node:fs'
import { PNG } from 'pngjs'

export const OUT = '/workspace/classmate-qxctdi5l/qa/evidence'
fs.mkdirSync(OUT, { recursive: true })

export function analyze(file) {
  const png = PNG.sync.read(fs.readFileSync(file))
  let orange = 0, blue = 0, nonWhite = 0, gray = 0
  const px = png.data
  const total = png.width * png.height
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i], g = px[i + 1], b = px[i + 2]
    if (!(r > 248 && g > 248 && b > 248)) nonWhite++
    if (r > 190 && r - b > 55 && g > 90 && g < 230) orange++
    if (b > 200 && b - r > 90) blue++
    if (Math.abs(r - g) < 12 && Math.abs(g - b) < 14 && r > 90 && r < 200) gray++
  }
  return { w: png.width, h: png.height, orangePct: +(orange / total * 100).toFixed(2), bluePct: +(blue / total * 100).toFixed(2), grayPct: +(gray / total * 100).toFixed(2), inkPct: +(nonWhite / total * 100).toFixed(1) }
}

export async function launch() {
  return chromium.launch({
    executablePath: '/opt/google/chrome/chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--force-device-scale-factor=1'],
  })
}

export function instrument(page) {
  const rec = { console: [], errors: [], net: [] }
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') rec.console.push(`${m.type()}: ${m.text().slice(0, 200)}`) })
  page.on('pageerror', (e) => rec.errors.push(e.message))
  page.on('requestfailed', (r) => rec.net.push(`FAILED ${r.url()} ${r.failure()?.errorText}`))
  page.on('response', (r) => { if (r.status() >= 400) rec.net.push(`${r.status()} ${r.url()}`) })
  return rec
}
