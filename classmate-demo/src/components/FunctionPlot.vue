<script setup lang="ts">
import { computed, reactive } from 'vue'
import type { FunctionGraphSpec } from '@/services/types'
import { usePageCommands } from '@/core/command/usePageCommands'

/**
 * 交互式函数图像（纯 SVG 手写，无图表库）。
 * 参数来自 mock/课程数据，后续可改为后端下发的表达式 + 参数区间。
 */
const props = defineProps<{ spec: FunctionGraphSpec }>()

const W = 760
const H = 440
const PAD = 46
const clipId = `plot-clip-${Math.random().toString(36).slice(2, 8)}`

const params = reactive<Record<string, number>>(
  Object.fromEntries(props.spec.params.map((item) => [item.key, item.value])),
)
const initial = { ...params }
const keys = props.spec.params.map((item) => item.key)

const evaluator = computed<(x: number) => number>(() => {
  try {
    // 演示用：表达式来自受信任的 mock 数据。接入后端时应替换为安全的表达式解析器。
    const fn = new Function('x', ...keys, `"use strict"; return (${props.spec.evalExpr});`)
    return (x: number) => {
      const values = keys.map((key) => params[key])
      const result = fn(x, ...values) as number
      return typeof result === 'number' ? result : Number.NaN
    }
  } catch {
    return () => Number.NaN
  }
})

const xDomain = props.spec.domain

function sample(stepCount = 420): { x: number; y: number }[] {
  const [x0, x1] = xDomain
  const fn = evaluator.value
  return Array.from({ length: stepCount + 1 }, (_, index) => {
    const x = x0 + ((x1 - x0) * index) / stepCount
    return { x, y: fn(x) }
  })
}

const yDomain = computed<[number, number]>(() => {
  if (props.spec.yRange) return props.spec.yRange
  const finite = sample()
    .map((point) => point.y)
    .filter((value) => Number.isFinite(value))
  if (!finite.length) return [-10, 10]
  const min = Math.min(...finite)
  const max = Math.max(...finite)
  const padding = Math.max((max - min) * 0.18, 1)
  return [min - padding, max + padding]
})

const sx = (x: number) => PAD + ((x - xDomain[0]) / (xDomain[1] - xDomain[0])) * (W - PAD * 2)
const sy = (y: number) => H - PAD - ((y - yDomain.value[0]) / (yDomain.value[1] - yDomain.value[0])) * (H - PAD * 2)

const curvePath = computed(() => {
  const limit = (yDomain.value[1] - yDomain.value[0]) * 3
  let path = ''
  let open = false
  for (const point of sample()) {
    const visible = Number.isFinite(point.y) && Math.abs(point.y) < limit
    if (!visible) {
      open = false
      continue
    }
    const px = sx(point.x).toFixed(2)
    const py = sy(point.y).toFixed(2)
    path += `${open ? 'L' : 'M'}${px} ${py}`
    open = true
  }
  return path
})

function niceStep(span: number, target = 9): number {
  const raw = span / target
  const power = Math.pow(10, Math.floor(Math.log10(raw)))
  const ratio = raw / power
  const multiple = ratio <= 1 ? 1 : ratio <= 2 ? 2 : ratio <= 5 ? 5 : 10
  return multiple * power
}

const xTicks = computed(() => {
  const step = niceStep(xDomain[1] - xDomain[0])
  const ticks: number[] = []
  for (let value = Math.ceil(xDomain[0] / step) * step; value <= xDomain[1] + 1e-9; value += step) {
    ticks.push(Number(value.toFixed(6)))
  }
  return ticks
})

const yTicks = computed(() => {
  const [y0, y1] = yDomain.value
  const step = niceStep(y1 - y0, 7)
  const ticks: number[] = []
  for (let value = Math.ceil(y0 / step) * step; value <= y1 + 1e-9; value += step) {
    ticks.push(Number(value.toFixed(6)))
  }
  return ticks
})

const isQuadratic = computed(() => props.spec.expression.includes('²'))

/** 抛物线顶点（数值扫描，避免前端解析符号表达式） */
const vertex = computed(() => {
  if (!isQuadratic.value) return null
  const points = sample().filter((point) => Number.isFinite(point.y))
  const a = params.a ?? 1
  const target = a >= 0 ? Math.min(...points.map((p) => p.y)) : Math.max(...points.map((p) => p.y))
  const hit = points.find((point) => point.y === target)
  if (!hit) return null
  return { x: hit.x, y: hit.y }
})

/** 直线与坐标轴的交点 */
const intercepts = computed(() => {
  if (isQuadratic.value) return []
  const fn = evaluator.value
  const result: { x: number; y: number; label: string; anchor: 'start' | 'end' }[] = []
  if (xDomain[0] <= 0 && xDomain[1] >= 0) {
    const y0 = fn(0)
    if (Number.isFinite(y0)) result.push({ x: 0, y: y0, label: `(0, ${format(y0)})`, anchor: 'start' })
  }
  const points = sample(700)
  for (let index = 1; index < points.length; index += 1) {
    const prev = points[index - 1]
    const curr = points[index]
    if (Number.isFinite(prev.y) && Number.isFinite(curr.y) && prev.y * curr.y < 0) {
      const ratio = Math.abs(prev.y) / (Math.abs(prev.y) + Math.abs(curr.y))
      const root = prev.x + (curr.x - prev.x) * ratio
      result.push({ x: root, y: 0, label: `(${format(root)}, 0)`, anchor: 'end' })
      break
    }
  }
  return result
})

function format(value: number): string {
  if (!Number.isFinite(value)) return '—'
  const rounded = Math.round(value * 100) / 100
  return String(rounded)
}

const pointer = reactive<{ x: number | null; y: number | null }>({ x: null, y: null })

function onPointerMove(event: PointerEvent) {
  const target = event.currentTarget as SVGSVGElement
  const rect = target.getBoundingClientRect()
  const px = ((event.clientX - rect.left) / rect.width) * W
  const py = ((event.clientY - rect.top) / rect.height) * H
  if (px < PAD || px > W - PAD || py < PAD || py > H - PAD) {
    pointer.x = null
    pointer.y = null
    return
  }
  const worldX = xDomain[0] + ((px - PAD) / (W - PAD * 2)) * (xDomain[1] - xDomain[0])
  const worldY = evaluator.value(worldX)
  if (!Number.isFinite(worldY)) {
    pointer.x = null
    pointer.y = null
    return
  }
  pointer.x = worldX
  pointer.y = worldY
}

function reset() {
  Object.assign(params, initial)
}

usePageCommands(() => [
  {
    id: 'viz.params.reset',
    title: '恢复默认参数',
    group: '页面 · 课程',
    utterances: ['恢复默认', '重置参数'],
    when: () => keys.some((key) => params[key] !== initial[key]),
    run: () => {
      const before = { ...params }
      reset()
      return () => Object.assign(params, before)
    },
  },
])

const paramLabel = computed(() =>
  props.spec.params.map((item) => `${item.key}=${format(params[item.key])}`).join('，'),
)
</script>

<template>
  <div class="plot">
    <div class="plot__canvas">
      <svg :viewBox="`0 0 ${W} ${H}`" role="img" @pointermove="onPointerMove" @pointerleave="pointer.x = null">
        <defs>
          <clipPath :id="clipId">
            <rect :x="PAD" :y="PAD" :width="W - PAD * 2" :height="H - PAD * 2" />
          </clipPath>
        </defs>

        <rect :x="PAD" :y="PAD" :width="W - PAD * 2" :height="H - PAD * 2" fill="#fbfcff" rx="10" />

        <g :clip-path="`url(#${clipId})`">
          <!-- 网格 -->
          <line
            v-for="tick in xTicks"
            :key="`gx-${tick}`"
            :x1="sx(tick)"
            :x2="sx(tick)"
            :y1="PAD"
            :y2="H - PAD"
            stroke="#eef0f7"
            stroke-width="1"
          />
          <line
            v-for="tick in yTicks"
            :key="`gy-${tick}`"
            :x1="PAD"
            :x2="W - PAD"
            :y1="sy(tick)"
            :y2="sy(tick)"
            stroke="#eef0f7"
            stroke-width="1"
          />

          <!-- 坐标轴 -->
          <line
            :x1="PAD"
            :x2="W - PAD"
            :y1="sy(0)"
            :y2="sy(0)"
            stroke="#98a2b3"
            stroke-width="1.5"
          />
          <line
            :x1="sx(0)"
            :x2="sx(0)"
            :y1="PAD"
            :y2="H - PAD"
            stroke="#98a2b3"
            stroke-width="1.5"
          />

          <!-- 函数曲线 -->
          <path :d="curvePath" fill="none" stroke="#3f5bff" stroke-width="2.6" stroke-linecap="round" />

          <!-- 顶点 / 交点标记 -->
          <g v-if="vertex">
            <line
              :x1="sx(vertex.x)"
              :x2="sx(vertex.x)"
              :y1="sy(vertex.y)"
              :y2="sy(0)"
              stroke="#ff8a3d"
              stroke-dasharray="4 4"
              stroke-width="1.2"
            />
            <circle :cx="sx(vertex.x)" :cy="sy(vertex.y)" r="5" fill="#fff" stroke="#ff8a3d" stroke-width="2.4" />
            <text :x="sx(vertex.x) + 10" :y="sy(vertex.y) - 10" fill="#b54708" font-size="12">
              顶点 ({{ format(vertex.x) }}, {{ format(vertex.y) }})
            </text>
          </g>

          <g v-for="point in intercepts" :key="point.label">
            <circle :cx="sx(point.x)" :cy="sy(point.y)" r="4.5" fill="#12b76a" />
            <text
              :x="sx(point.x) + (point.anchor === 'start' ? 8 : -8)"
              :y="sy(point.y) + (point.y === 0 ? -9 : 18)"
              :text-anchor="point.anchor"
              fill="#087443"
              font-size="11.5"
            >
              {{ point.label }}
            </text>
          </g>

          <!-- 鼠标追踪点 -->
          <g v-if="pointer.x !== null && pointer.y !== null">
            <line
              :x1="sx(pointer.x)"
              :x2="sx(pointer.x)"
              :y1="PAD"
              :y2="H - PAD"
              stroke="#3f5bff"
              stroke-dasharray="3 4"
              stroke-width="1"
              opacity="0.5"
            />
            <line
              :x1="PAD"
              :x2="W - PAD"
              :y1="sy(pointer.y)"
              :y2="sy(pointer.y)"
              stroke="#3f5bff"
              stroke-dasharray="3 4"
              stroke-width="1"
              opacity="0.5"
            />
            <circle :cx="sx(pointer.x)" :cy="sy(pointer.y)" r="5" fill="#3f5bff" />
            <rect
              :x="Math.min(sx(pointer.x) + 10, W - PAD - 132)"
              :y="Math.max(sy(pointer.y) - 28, PAD + 4)"
              width="124"
              height="22"
              rx="6"
              fill="#101828"
              opacity="0.88"
            />
            <text
              :x="Math.min(sx(pointer.x) + 16, W - PAD - 126)"
              :y="Math.max(sy(pointer.y) - 13, PAD + 19)"
              fill="#fff"
              font-size="11.5"
            >
              ({{ format(pointer.x) }}, {{ format(pointer.y) }})
            </text>
          </g>
        </g>

        <!-- 刻度文字 -->
        <g fill="#98a2b3" font-size="11">
          <text v-for="tick in xTicks" :key="`tx-${tick}`" :x="sx(tick)" :y="sy(0) + 16" text-anchor="middle">
            {{ tick }}
          </text>
          <text
            v-for="tick in yTicks"
            :key="`ty-${tick}`"
            :x="sx(0) - 8"
            :y="sy(tick) + 4"
            text-anchor="end"
          >
            {{ tick }}
          </text>
        </g>

        <text :x="W - PAD - 4" :y="sy(0) - 8" text-anchor="end" fill="#667085" font-size="12">x</text>
        <text :x="sx(0) + 8" :y="PAD + 12" fill="#667085" font-size="12">y</text>
      </svg>
    </div>

    <aside class="plot__panel">
      <div class="plot__expr">{{ spec.expression }}</div>
      <div class="plot__controls">
        <div class="plot__param-title">参数调节</div>
        <label
          v-for="item in spec.params"
          :key="item.key"
          class="param"
          title="双击恢复默认值"
          @dblclick="reset"
        >
          <span class="param__row">
            <span>{{ item.label }}</span>
            <strong>{{ format(params[item.key]) }}</strong>
          </span>
          <input
            v-model.number="params[item.key]"
            type="range"
            :min="item.min"
            :max="item.max"
            :step="item.step"
          />
        </label>
      </div>
      <div class="plot__notes">
        <p class="plot__hint">
          当前：<span class="mono">{{ paramLabel }}</span>
        </p>
        <p class="plot__hint">把鼠标移到图上，可读取曲线上任意一点的坐标；双击滑杆恢复默认。</p>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.plot {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.plot__canvas {
  background: #fff;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 6px;
  min-width: 0;
}

.plot__canvas svg {
  display: block;
  width: 100%;
  height: auto;
  touch-action: none;
}

.plot__panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: #fbfcff;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 16px;
}

.plot__expr {
  font-family: var(--mono);
  font-size: 13.5px;
  font-weight: 700;
  color: var(--brand-deep);
  background: var(--brand-soft);
  border-radius: 8px;
  padding: 6px 10px;
  text-align: center;
}

.plot__param-title {
  font-size: 12px;
  font-weight: 700;
  color: var(--muted);
  letter-spacing: 0.08em;
}

.plot__controls {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.plot__notes {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 18px;
}

.param {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12.5px;
  color: var(--ink-2);
}

.param__row {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.param__row strong {
  color: var(--brand-deep);
  font-variant-numeric: tabular-nums;
}

.param input[type='range'] {
  width: 100%;
  accent-color: var(--brand);
  cursor: pointer;
}

.plot__hint {
  font-size: 11.5px;
  color: var(--muted);
  line-height: 1.6;
  margin: 0;
}

@media (max-width: 760px) {
  .plot__panel {
    grid-template-columns: minmax(0, 1fr);
  }
  .plot__notes {
    grid-column: 1;
  }
}
</style>
