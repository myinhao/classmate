<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import type { FigureSpec } from '@/services/types'
import { usePageCommands } from '@/core/command/usePageCommands'

/**
 * 几何示意图（纯 SVG 手写）。
 * 每个 kind 对应一个知识点的核心图形，配合滑块演示数量关系。
 */
const props = defineProps<{ spec: FigureSpec }>()

const params = reactive<Record<string, number>>(
  Object.fromEntries((props.spec.params ?? []).map((item) => [item.key, item.value])),
)
const kind = props.spec.kind

const titles: Record<FigureSpec['kind'], string> = {
  pythagoras: '勾股定理：三个正方形的面积关系',
  similar: '相似三角形：相似比与周长、面积',
  'circle-chord': '垂径定理：半径、弦心距与半弦',
  'parallel-lines': '平行线的性质：三类角的关系',
  'three-view': '常见几何体的三视图',
}

/* ---------------- 勾股定理 ---------------- */

const pyA = computed(() => params.a ?? 3)
const pyB = computed(() => params.b ?? 4)
const pyC = computed(() => Math.hypot(pyA.value, pyB.value))

const pythagoras = computed(() => {
  const a = pyA.value
  const b = pyB.value
  const minX = -b
  const maxX = a + b
  const minY = -a
  const maxY = a + b
  const scale = Math.min(560 / (maxX - minX), 340 / (maxY - minY))
  const offsetX = (640 - (maxX - minX) * scale) / 2
  const offsetY = (400 - (maxY - minY) * scale) / 2
  const tx = (x: number) => offsetX + (x - minX) * scale
  const ty = (y: number) => offsetY + (maxY - y) * scale
  const point = (x: number, y: number) => `${tx(x)},${ty(y)}`

  return {
    triangle: [point(0, 0), point(a, 0), point(0, b)].join(' '),
    squareA: [point(0, 0), point(a, 0), point(a, -a), point(0, -a)].join(' '),
    squareB: [point(0, 0), point(0, b), point(-b, b), point(-b, 0)].join(' '),
    squareC: [point(0, b), point(a, 0), point(a + b, a), point(b, a + b)].join(' '),
    labelA: { x: tx(a / 2), y: ty(-a / 2) },
    labelB: { x: tx(-b / 2), y: ty(b / 2) },
    labelC: { x: tx((0 + a + a + b + b) / 4), y: ty((b + 0 + a + a + b) / 4) },
    sideA: { x: tx(a / 2), y: ty(0) + 18, text: `a = ${a.toFixed(1)}` },
    sideB: { x: tx(0) + 8, y: ty(b * 0.78), text: `b = ${b.toFixed(1)}` },
    sideC: { x: tx(a * 0.58) + 6, y: ty(b * 0.46) + 4, text: `c = ${pyC.value.toFixed(2)}` },
    rightAngle: [point(0.35, 0), point(0.35, 0.35), point(0, 0.35)].join(' '),
  }
})

/* ---------------- 相似三角形 ---------------- */

const similarK = computed(() => params.k ?? 1.5)

const similar = computed(() => {
  const k = similarK.value
  const gap = 1.4
  const baseX = 4 + gap
  const maxX = baseX + 4 * k
  const maxY = Math.max(3, 3 * k)
  const scale = Math.min(600 / maxX, 320 / maxY)
  const offsetX = (640 - maxX * scale) / 2
  const offsetY = (380 - maxY * scale) / 2
  const tx = (x: number) => offsetX + x * scale
  const ty = (y: number) => offsetY + (maxY - y) * scale
  const point = (x: number, y: number) => `${tx(x)},${ty(y)}`

  return {
    first: [point(0, 0), point(4, 0), point(0, 3)].join(' '),
    second: [point(baseX, 0), point(baseX + 4 * k, 0), point(baseX, 3 * k)].join(' '),
    firstLabels: [
      { x: tx(2), y: ty(0) + 18, text: '4' },
      { x: tx(0) - 14, y: ty(1.5), text: '3' },
      { x: tx(1.8), y: ty(1.9), text: '5' },
    ],
    secondLabels: [
      { x: tx(baseX + 2 * k), y: ty(0) + 18, text: `${(4 * k).toFixed(1)}` },
      { x: tx(baseX) - 16, y: ty(1.5 * k), text: `${(3 * k).toFixed(1)}` },
      { x: tx(baseX + 1.8 * k), y: ty(1.9 * k), text: `${(5 * k).toFixed(1)}` },
    ],
    captionFirst: { x: tx(1.4), y: ty(maxY) + 22, text: '原三角形' },
    captionSecond: { x: tx(baseX + 2 * k), y: ty(maxY) + 22, text: `相似三角形（k = ${k.toFixed(1)}）` },
    rightAngleFirst: [point(0.35, 0), point(0.35, 0.35), point(0, 0.35)].join(' '),
    rightAngleSecond: [point(baseX + 0.35, 0), point(baseX + 0.35, 0.35), point(baseX, 0.35)].join(' '),
  }
})

/* ---------------- 垂径定理 ---------------- */

const circleR = computed(() => params.r ?? 4)
const circleD = computed(() => Math.min(params.d ?? 1.5, (params.r ?? 4) - 0.4))

const circleChord = computed(() => {
  const r = circleR.value
  const d = circleD.value
  const half = Math.sqrt(Math.max(r * r - d * d, 0))
  const scale = 300 / (2 * r)
  const cx = 320
  const cy = 200
  const tx = (x: number) => cx + x * scale
  const ty = (y: number) => cy - y * scale
  return {
    cx,
    cy,
    radius: r * scale,
    chord: { x1: tx(-half), y1: ty(d), x2: tx(half), y2: ty(d) },
    foot: { x: tx(0), y: ty(d) },
    leftEnd: { x: tx(-half), y: ty(d) },
    rightEnd: { x: tx(half), y: ty(d) },
    labels: {
      r: { x: (cx + tx(half)) / 2 + 6, y: (cy + ty(d)) / 2 - 8, text: `r = ${r.toFixed(1)}` },
      d: { x: cx + 8, y: (cy + ty(d)) / 2, text: `d = ${d.toFixed(1)}` },
      chord: { x: cx, y: ty(d) - 10, text: `AB = ${(2 * half).toFixed(2)}` },
    },
    rightAngle: [
      `${tx(0)},${ty(d) - 14}`,
      `${tx(0) + 14},${ty(d) - 14}`,
      `${tx(0) + 14},${ty(d)}`,
    ].join(' '),
    half,
  }
})

/* ---------------- 平行线 ---------------- */

const tilt = computed(() => params.tilt ?? 65)
const highlight = ref<'corresponding' | 'alternate' | 'consecutive'>('corresponding')

const parallel = computed(() => {
  const theta = (tilt.value * Math.PI) / 180
  const topY = 118
  const bottomY = 292
  const p1 = { x: 330, y: topY }
  const p2 = { x: 330 - (bottomY - topY) / Math.tan(theta), y: bottomY }
  const len = 210
  const u = { x: Math.cos(theta), y: -Math.sin(theta) }
  const rayEnd = (v: { x: number; y: number }, dir: { x: number; y: number }) => ({
    x: v.x + dir.x * len,
    y: v.y + dir.y * len,
  })
  const lineStart = rayEnd(p2, { x: -u.x, y: -u.y })
  const lineEnd = rayEnd(p1, u)
  const deg = (d1: { x: number; y: number }, d2: { x: number; y: number }) => {
    const dot = d1.x * d2.x + d1.y * d2.y
    const n1 = Math.hypot(d1.x, d1.y)
    const n2 = Math.hypot(d2.x, d2.y)
    return (Math.acos(Math.max(-1, Math.min(1, dot / (n1 * n2)))) * 180) / Math.PI
  }
  const e = { x: 1, y: 0 }
  const w = { x: -1, y: 0 }
  const negU = { x: -u.x, y: -u.y }

  const arc = (v: { x: number; y: number }, d1: { x: number; y: number }, d2: { x: number; y: number }, radius: number) => {
    const n1 = { x: d1.x / Math.hypot(d1.x, d1.y), y: d1.y / Math.hypot(d1.x, d1.y) }
    const n2 = { x: d2.x / Math.hypot(d2.x, d2.y), y: d2.y / Math.hypot(d2.x, d2.y) }
    const start = { x: v.x + n1.x * radius, y: v.y + n1.y * radius }
    const end = { x: v.x + n2.x * radius, y: v.y + n2.y * radius }
    const cross = n1.x * n2.y - n1.y * n2.x
    const angle = Math.acos(Math.max(-1, Math.min(1, n1.x * n2.x + n1.y * n2.y)))
    return {
      path: `M ${v.x} ${v.y} L ${start.x} ${start.y} A ${radius} ${radius} 0 ${angle > Math.PI ? 1 : 0} ${
        cross > 0 ? 1 : 0
      } ${end.x} ${end.y} Z`,
      mid: {
        x: v.x + Math.cos(angle / 2) * 0,
        y: v.y,
      },
      label: {
        x: v.x + ((n1.x + n2.x) / 2) * (radius + 22),
        y: v.y + ((n1.y + n2.y) / 2) * (radius + 22) + 4,
      },
    }
  }

  const corresponding = {
    p1: arc(p1, e, u, 40),
    p2: arc(p2, e, u, 40),
    value: deg(e, u),
    color: '#12b76a',
  }
  const alternate = {
    p1: arc(p1, negU, e, 34),
    p2: arc(p2, u, w, 34),
    value: deg(negU, e),
    color: '#3f5bff',
  }
  const consecutive = {
    p1: arc(p1, negU, e, 28),
    p2: arc(p2, u, e, 28),
    value: [deg(negU, e), deg(u, e)],
    color: '#ff8a3d',
  }

  return { p1, p2, lineStart, lineEnd, topY, bottomY, corresponding, alternate, consecutive, deg }
})

const activePair = computed(() => {
  const data = parallel.value
  if (highlight.value === 'alternate') return data.alternate
  if (highlight.value === 'consecutive') return data.consecutive
  return data.corresponding
})

/* ---------------- 三视图 ---------------- */

const solid = ref<'cube' | 'cylinder' | 'cone'>('cube')
const solidNames = { cube: '正方体', cylinder: '圆柱', cone: '圆锥' } as const

usePageCommands(() => [
  {
    id: 'viz.solid.switch',
    title: '切换几何体（三视图）',
    group: '页面 · 课程',
    utterances: ['换成圆柱', '看圆锥', '换回正方体'],
    when: () => kind === 'three-view',
    run: (args) => {
      const next = String(args.solid ?? '')
      if (next === 'cube' || next === 'cylinder' || next === 'cone') solid.value = next
    },
  },
  {
    id: 'viz.pair.switch',
    title: '切换角对（平行线）',
    group: '页面 · 课程',
    utterances: ['看内错角', '看同位角', '看同旁内角'],
    when: () => kind === 'parallel-lines',
    run: (args) => {
      const next = String(args.pair ?? '')
      if (next === 'corresponding' || next === 'alternate' || next === 'consecutive') highlight.value = next
    },
  },
])

/* ---------------- 信息面板 ---------------- */

const info = computed<{ label: string; value: string }[]>(() => {
  if (kind === 'pythagoras') {
    const a = pyA.value
    const b = pyB.value
    const c = pyC.value
    return [
      { label: 'a²', value: (a * a).toFixed(2) },
      { label: 'b²', value: (b * b).toFixed(2) },
      { label: 'a² + b²', value: (a * a + b * b).toFixed(2) },
      { label: 'c²', value: (c * c).toFixed(2) },
      { label: 'c', value: c.toFixed(2) },
    ]
  }
  if (kind === 'similar') {
    const k = similarK.value
    return [
      { label: '相似比 k', value: k.toFixed(1) },
      { label: '周长比', value: `${k.toFixed(2)} : 1` },
      { label: '面积比', value: `${(k * k).toFixed(2)} : 1` },
      { label: '小三角形面积', value: '6.0' },
      { label: '大三角形面积', value: (6 * k * k).toFixed(1) },
    ]
  }
  if (kind === 'circle-chord') {
    const r = circleR.value
    const d = circleD.value
    const half = circleChord.value.half
    return [
      { label: '半径 r', value: r.toFixed(1) },
      { label: '弦心距 d', value: d.toFixed(1) },
      { label: '半弦 a/2 = √(r²−d²)', value: half.toFixed(2) },
      { label: '弦长 AB', value: (2 * half).toFixed(2) },
      { label: 'r²', value: (r * r).toFixed(2) },
    ]
  }
  if (kind === 'parallel-lines') {
    return [
      { label: '截线与平行线夹角', value: `${tilt.value}°` },
      { label: '同位角', value: `${parallel.value.corresponding.value.toFixed(1)}°（相等）` },
      { label: '内错角', value: `${parallel.value.alternate.value.toFixed(1)}°（相等）` },
      {
        label: '同旁内角',
        value: `${parallel.value.consecutive.value[0].toFixed(1)}° + ${parallel.value.consecutive.value[1].toFixed(1)}° = 180°`,
      },
    ]
  }
  return [
    { label: '当前几何体', value: solidNames[solid.value] },
    { label: '主视图 / 左视图', value: solid.value === 'cube' ? '正方形' : solid.value === 'cylinder' ? '矩形' : '三角形' },
    { label: '俯视图', value: solid.value === 'cube' ? '正方形' : '圆' },
    { label: '三等关系', value: '长对正 · 高平齐 · 宽相等' },
  ]
})

const hint = computed(() => {
  if (kind === 'pythagoras') return '拖动滑块改变两条直角边，两个小正方形面积之和始终等于大正方形面积。'
  if (kind === 'similar') return '改变相似比 k，注意面积比是 k 的平方——这正是考试最常设置的陷阱。'
  if (kind === 'circle-chord') return '半径、弦心距、半弦构成直角三角形，勾股定理把三者联系起来。'
  if (kind === 'parallel-lines') return '切换下方按钮，高亮不同类型的角；注意同旁内角是互补而不是相等。'
  return '先看立体图形的正面、左面、上面，再对照右侧三视图的摆放位置。'
})
</script>

<template>
  <div class="figure">
    <div class="figure__stage">
      <svg viewBox="0 0 640 400" role="img">
        <!-- 勾股定理 -->
        <template v-if="kind === 'pythagoras'">
          <polygon :points="pythagoras.squareB" fill="#fff3e9" stroke="#ff8a3d" stroke-width="1.4" />
          <polygon :points="pythagoras.squareA" fill="#e8f8ef" stroke="#12b76a" stroke-width="1.4" />
          <polygon :points="pythagoras.squareC" fill="#eef1ff" stroke="#3f5bff" stroke-width="1.4" />
          <polygon :points="pythagoras.triangle" fill="#fff" stroke="#101828" stroke-width="2" />
          <polyline :points="pythagoras.rightAngle" fill="none" stroke="#101828" stroke-width="1.4" />
          <text :x="pythagoras.labelA.x" :y="pythagoras.labelA.y" text-anchor="middle" fill="#087443" font-size="14" font-weight="700">
            a² = {{ (pyA * pyA).toFixed(1) }}
          </text>
          <text :x="pythagoras.labelB.x" :y="pythagoras.labelB.y" text-anchor="middle" fill="#b54708" font-size="14" font-weight="700">
            b² = {{ (pyB * pyB).toFixed(1) }}
          </text>
          <text :x="pythagoras.labelC.x" :y="pythagoras.labelC.y" text-anchor="middle" fill="#2536b8" font-size="14" font-weight="700">
            c² = {{ (pyC * pyC).toFixed(1) }}
          </text>
          <text :x="pythagoras.sideA.x" :y="pythagoras.sideA.y" text-anchor="middle" fill="#344054" font-size="12">
            {{ pythagoras.sideA.text }}
          </text>
          <text :x="pythagoras.sideB.x" :y="pythagoras.sideB.y" fill="#344054" font-size="12">
            {{ pythagoras.sideB.text }}
          </text>
          <text :x="pythagoras.sideC.x" :y="pythagoras.sideC.y" fill="#344054" font-size="12">
            {{ pythagoras.sideC.text }}
          </text>
        </template>

        <!-- 相似三角形 -->
        <template v-else-if="kind === 'similar'">
          <polygon :points="similar.first" fill="#eef1ff" stroke="#3f5bff" stroke-width="2" />
          <polygon :points="similar.second" fill="#fff3e9" stroke="#ff8a3d" stroke-width="2" />
          <polyline :points="similar.rightAngleFirst" fill="none" stroke="#3f5bff" stroke-width="1.2" />
          <polyline :points="similar.rightAngleSecond" fill="none" stroke="#ff8a3d" stroke-width="1.2" />
          <text
            v-for="label in [...similar.firstLabels, ...similar.secondLabels]"
            :key="`${label.text}-${label.x}`"
            :x="label.x"
            :y="label.y"
            text-anchor="middle"
            fill="#344054"
            font-size="12"
          >
            {{ label.text }}
          </text>
          <text :x="similar.captionFirst.x" :y="similar.captionFirst.y" text-anchor="middle" fill="#2536b8" font-size="12.5" font-weight="600">
            {{ similar.captionFirst.text }}
          </text>
          <text :x="similar.captionSecond.x" :y="similar.captionSecond.y" text-anchor="middle" fill="#b54708" font-size="12.5" font-weight="600">
            {{ similar.captionSecond.text }}
          </text>
        </template>

        <!-- 垂径定理 -->
        <template v-else-if="kind === 'circle-chord'">
          <circle :cx="circleChord.cx" :cy="circleChord.cy" :r="circleChord.radius" fill="#fbfcff" stroke="#3f5bff" stroke-width="2" />
          <line
            :x1="circleChord.chord.x1"
            :y1="circleChord.chord.y1"
            :x2="circleChord.chord.x2"
            :y2="circleChord.chord.y2"
            stroke="#ff8a3d"
            stroke-width="2.6"
          />
          <line :x1="circleChord.cx" :y1="circleChord.cy" :x2="circleChord.rightEnd.x" :y2="circleChord.rightEnd.y" stroke="#12b76a" stroke-width="1.8" />
          <line :x1="circleChord.cx" :y1="circleChord.cy" :x2="circleChord.foot.x" :y2="circleChord.foot.y" stroke="#667085" stroke-width="1.6" stroke-dasharray="4 4" />
          <polyline :points="circleChord.rightAngle" fill="none" stroke="#667085" stroke-width="1.2" />
          <circle :cx="circleChord.cx" :cy="circleChord.cy" r="3.5" fill="#101828" />
          <text :x="circleChord.cx - 12" :y="circleChord.cy + 18" fill="#101828" font-size="12">O</text>
          <text :x="circleChord.leftEnd.x - 4" :y="circleChord.leftEnd.y - 8" fill="#b54708" font-size="12">A</text>
          <text :x="circleChord.rightEnd.x + 6" :y="circleChord.rightEnd.y - 8" fill="#b54708" font-size="12">B</text>
          <text :x="circleChord.labels.r.x" :y="circleChord.labels.r.y" fill="#087443" font-size="12">{{ circleChord.labels.r.text }}</text>
          <text :x="circleChord.labels.d.x" :y="circleChord.labels.d.y" fill="#667085" font-size="12">{{ circleChord.labels.d.text }}</text>
          <text :x="circleChord.labels.chord.x" :y="circleChord.labels.chord.y" text-anchor="middle" fill="#b54708" font-size="12">
            {{ circleChord.labels.chord.text }}
          </text>
        </template>

        <!-- 平行线 -->
        <template v-else-if="kind === 'parallel-lines'">
          <line x1="60" :y1="parallel.topY" x2="580" :y2="parallel.topY" stroke="#344054" stroke-width="2" />
          <line x1="60" :y1="parallel.bottomY" x2="580" :y2="parallel.bottomY" stroke="#344054" stroke-width="2" />
          <text x="66" :y="parallel.topY - 12" fill="#344054" font-size="12" font-weight="600">a</text>
          <text x="66" :y="parallel.bottomY - 12" fill="#344054" font-size="12" font-weight="600">b</text>
          <line
            :x1="parallel.lineStart.x"
            :y1="parallel.lineStart.y"
            :x2="parallel.lineEnd.x"
            :y2="parallel.lineEnd.y"
            stroke="#667085"
            stroke-width="2"
          />
          <path :d="activePair.p1.path" :fill="activePair.color" fill-opacity="0.16" :stroke="activePair.color" stroke-width="1.4" />
          <path :d="activePair.p2.path" :fill="activePair.color" fill-opacity="0.16" :stroke="activePair.color" stroke-width="1.4" />
          <text :x="activePair.p1.label.x" :y="activePair.p1.label.y" :fill="activePair.color" font-size="12" font-weight="700">
            {{ Array.isArray(activePair.value) ? activePair.value[0].toFixed(0) : activePair.value.toFixed(0) }}°
          </text>
          <text :x="activePair.p2.label.x" :y="activePair.p2.label.y" :fill="activePair.color" font-size="12" font-weight="700">
            {{ Array.isArray(activePair.value) ? activePair.value[1].toFixed(0) : activePair.value.toFixed(0) }}°
          </text>
          <circle :cx="parallel.p1.x" :cy="parallel.p1.y" r="3.2" fill="#101828" />
          <circle :cx="parallel.p2.x" :cy="parallel.p2.y" r="3.2" fill="#101828" />
          <text :x="parallel.p1.x + 10" :y="parallel.p1.y + 20" fill="#101828" font-size="12">P</text>
          <text :x="parallel.p2.x + 10" :y="parallel.p2.y + 20" fill="#101828" font-size="12">Q</text>
        </template>

        <!-- 三视图 -->
        <template v-else>
          <rect x="40" y="40" width="240" height="320" rx="14" fill="#fbfcff" stroke="#eef0f7" />
          <!-- 立体图形 -->
          <g v-if="solid === 'cube'" stroke="#101828" stroke-width="2" fill="#eef1ff">
            <polygon points="90,150 190,150 190,270 90,270" fill="#eef1ff" />
            <polygon points="90,150 130,110 230,110 190,150" fill="#dfe4ff" />
            <polygon points="190,150 230,110 230,230 190,270" fill="#e7ebff" />
          </g>
          <g v-else-if="solid === 'cylinder'" stroke="#101828" stroke-width="2" fill="#eef1ff">
            <path d="M110 150 L110 260 A 50 18 0 0 0 210 260 L210 150 Z" fill="#e7ebff" />
            <ellipse cx="160" cy="150" rx="50" ry="18" fill="#dfe4ff" />
          </g>
          <g v-else stroke="#101828" stroke-width="2" fill="#eef1ff">
            <path d="M160 105 L215 255 L105 255 Z" fill="#e7ebff" />
            <ellipse cx="160" cy="255" rx="55" ry="16" fill="#dfe4ff" />
          </g>
          <text x="160" y="330" text-anchor="middle" fill="#667085" font-size="12">
            {{ solidNames[solid] }}（立体示意）
          </text>

          <!-- 三视图 -->
          <g font-size="11" fill="#667085">
            <rect x="320" y="40" width="270" height="320" rx="14" fill="#fff" stroke="#eef0f7" />
            <text x="340" y="64" font-weight="700" fill="#344054">主视图</text>
            <text x="468" y="64" font-weight="700" fill="#344054">左视图</text>
            <text x="340" y="212" font-weight="700" fill="#344054">俯视图</text>

            <!-- 主视图 -->
            <g stroke="#3f5bff" stroke-width="2" fill="#eef1ff">
              <rect v-if="solid === 'cube'" x="348" y="86" width="64" height="64" />
              <rect v-else-if="solid === 'cylinder'" x="352" y="80" width="56" height="70" />
              <polygon v-else points="380,80 410,150 350,150" />
            </g>
            <!-- 左视图 -->
            <g stroke="#3f5bff" stroke-width="2" fill="#eef1ff">
              <rect v-if="solid === 'cube'" x="476" y="86" width="64" height="64" />
              <rect v-else-if="solid === 'cylinder'" x="480" y="80" width="56" height="70" />
              <polygon v-else points="508,80 538,150 478,150" />
            </g>
            <!-- 俯视图 -->
            <g stroke="#3f5bff" stroke-width="2" fill="#eef1ff">
              <rect v-if="solid === 'cube'" x="352" y="234" width="64" height="64" />
              <circle v-else-if="solid === 'cylinder'" cx="384" cy="266" r="32" />
              <circle v-else cx="384" cy="266" r="32" />
            </g>
            <circle v-if="solid === 'cone'" cx="384" cy="266" r="2.4" fill="#3f5bff" stroke="none" />
            <text x="340" y="322" fill="#98a2b3">虚线表示被遮挡的轮廓</text>
          </g>
        </template>
      </svg>
    </div>

    <aside class="figure__panel">
      <h4 class="figure__title">{{ spec.title || titles[kind] }}</h4>

      <div v-if="kind === 'three-view'" class="figure__solids">
        <button
          v-for="item in (['cube', 'cylinder', 'cone'] as const)"
          :key="item"
          type="button"
          class="chip"
          :class="{ 'chip--active': solid === item }"
          @click="solid = item"
        >
          {{ solidNames[item] }}
        </button>
      </div>

      <div v-if="kind === 'parallel-lines'" class="figure__solids">
        <button type="button" class="chip" :class="{ 'chip--active': highlight === 'corresponding' }" @click="highlight = 'corresponding'">
          同位角
        </button>
        <button type="button" class="chip" :class="{ 'chip--active': highlight === 'alternate' }" @click="highlight = 'alternate'">
          内错角
        </button>
        <button type="button" class="chip" :class="{ 'chip--active': highlight === 'consecutive' }" @click="highlight = 'consecutive'">
          同旁内角
        </button>
      </div>

      <div class="figure__controls">
        <label v-for="item in spec.params ?? []" :key="item.key" class="param">
          <span class="param__row">
            <span>{{ item.label }}</span>
            <strong>{{ (params[item.key] ?? item.value).toFixed(1) }}</strong>
          </span>
          <input v-model.number="params[item.key]" type="range" :min="item.min" :max="item.max" :step="item.step" />
        </label>
      </div>

      <div class="figure__side">
        <div class="figure__info">
          <div v-for="row in info" :key="row.label" class="figure__info-row">
            <span>{{ row.label }}</span>
            <strong>{{ row.value }}</strong>
          </div>
        </div>

        <p class="figure__hint">{{ hint }}</p>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.figure {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.figure__stage {
  background: #fff;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 6px;
  min-width: 0;
}

.figure__stage svg {
  display: block;
  width: 100%;
  height: auto;
}

.figure__panel {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
  gap: 10px 20px;
  align-items: start;
  background: #fbfcff;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 16px;
}

.figure__title {
  grid-column: 1 / -1;
  font-size: 13.5px;
  font-weight: 700;
  color: var(--ink);
  line-height: 1.4;
}

.figure__solids {
  grid-column: 1 / -1;
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.figure__side {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.figure__controls {
  grid-column: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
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
  gap: 10px;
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

.chip {
  border: 1px solid var(--line);
  background: #fff;
  color: var(--ink-2);
  border-radius: 999px;
  padding: 5px 12px;
  font-size: 12px;
  cursor: pointer;
  font-weight: 600;
}

.chip--active {
  background: var(--brand);
  border-color: var(--brand);
  color: #fff;
}

.figure__info {
  border-top: 1px dashed var(--line);
  padding-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.figure__info-row {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-size: 12px;
  color: var(--muted);
}

.figure__info-row strong {
  color: var(--ink);
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.figure__hint {
  font-size: 11.5px;
  color: var(--muted);
  line-height: 1.6;
  margin: 0;
}

@media (max-width: 760px) {
  .figure__panel {
    grid-template-columns: minmax(0, 1fr);
  }
  .figure__side {
    grid-column: 1;
  }
}
</style>
