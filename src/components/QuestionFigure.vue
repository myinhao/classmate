<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type {
  FigureAngleSpec,
  FigureAxesSpec,
  FigureCircleSpec,
  FigureElement,
  FigureFunctionSpec,
  FigureLabelSpec,
  FigureMidpointSpec,
  FigurePointSpec,
  FigurePolygonSpec,
  FigureRegionSpec,
  FigureSegmentSpec,
  FigureVec,
  QuestionFigure,
} from '@/services/types'

/**
 * 题目题图渲染器（纯前端 SVG）。
 * 输入是题目的 figure 字段（见 services/types.ts 的 QuestionFigure），
 * 不做任何网络请求；分步讲解通过 activeStep 高亮对应元素的 id。
 *
 * 分步生长（figure.build）：按步骤揭示元素——线段用 stroke-dashoffset 遮罩生长，
 * 点/中点淡入并放大，当前步高亮元素脉冲；未揭示的元素不渲染。
 */
const props = withDefaults(
  defineProps<{
    spec: QuestionFigure
    /** 当前展示到第几步（0 基），-1 表示尚未开始讲解 */
    activeStep?: number
    /** 当前步骤标题，用于图下方提示 */
    activeTitle?: string
    /** 是否播放生长动画；关闭后（打印、截图）直接显示最终形态 */
    animate?: boolean
  }>(),
  { activeStep: -1, activeTitle: '', animate: true },
)

const W = 640
const H = 400
const PAD = 34

/** 取景范围：等比例模式下扩展取景框，保证圆不会变成椭圆、直角看起来是直角 */
const box = computed(() => {
  const base = props.spec.viewBox ?? { xMin: -5, yMin: -4, xMax: 5, yMax: 6 }
  let w = base.xMax - base.xMin
  let h = base.yMax - base.yMin
  const cx = (base.xMin + base.xMax) / 2
  const cy = (base.yMin + base.yMax) / 2
  if (props.spec.aspect === 'stretch') {
    return { xMin: base.xMin, xMax: base.xMax, yMin: base.yMin, yMax: base.yMax, w, h }
  }
  const target = (W - PAD * 2) / (H - PAD * 2)
  if (w / h > target) h = w / target
  else w = h * target
  return { xMin: cx - w / 2, xMax: cx + w / 2, yMin: cy - h / 2, yMax: cy + h / 2, w, h }
})

const scaleX = computed(() => (W - PAD * 2) / box.value.w)
const scaleY = computed(() => (H - PAD * 2) / box.value.h)
/** 圆半径换算按横向比例（等比例模式下横纵一致） */
const scale = scaleX

function sx(x: number) {
  return PAD + ((x - box.value.xMin) / box.value.w) * (W - PAD * 2)
}
function sy(y: number) {
  return H - PAD - ((y - box.value.yMin) / box.value.h) * (H - PAD * 2)
}
function pt(p: FigureVec): [number, number] {
  return [sx(p[0]), sy(p[1])]
}

/* ---------------- 分步构建（生长脚本） ---------------- */
const build = computed(() => (props.spec.build?.length ? props.spec.build : null))

/** 元素首次出现的步骤下标；未在 build.reveal 中登记的按「题目原图」处理（-1） */
const firstAppear = computed(() => {
  const map = new Map<string, number>()
  build.value?.forEach((step, index) => {
    step.reveal?.forEach((id) => {
      if (!map.has(id)) map.set(id, index)
    })
  })
  return map
})

function appearStep(id: string) {
  return firstAppear.value.get(id) ?? -1
}

/** 未到所属步骤的元素不渲染，避免提前泄露辅助线 */
function isVisible(id: string) {
  return !build.value || appearStep(id) <= props.activeStep
}

const visibleEl = (el: FigureElement) => isVisible(el.id)

/** 单个元素的生长时长与错峰间隔（毫秒） */
const NEW_DURATION = 460
const NEW_STAGGER = 130
/** 当前步动画已进行的毫秒数；动画结束后置为 Infinity 表示全部就位 */
const elapsed = ref(Number.POSITIVE_INFINITY)
let raf = 0

const reducedMotion =
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false

const easeOut = (t: number) => 1 - (1 - t) ** 3

/** 元素在当前步骤的生长进度 0~1，按 reveal 顺序错峰 */
function animP(id: string): number {
  if (!build.value || !props.animate || reducedMotion) return 1
  if (appearStep(id) !== props.activeStep) return 1
  const order = Math.max(0, build.value[props.activeStep]?.reveal?.indexOf(id) ?? 0)
  const t = (elapsed.value - order * NEW_STAGGER) / NEW_DURATION
  return easeOut(Math.min(1, Math.max(0, t)))
}

/** 点、区域等非线段的淡入样式；动画结束后不写内联 opacity，避免覆盖高亮淡化 */
function revealStyle(id: string) {
  const p = animP(id)
  return p < 1 ? { opacity: p } : undefined
}

function stopAnim() {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
}

function runAnim() {
  stopAnim()
  const reveal = build.value?.[props.activeStep]?.reveal ?? []
  if (!build.value || !props.animate || reducedMotion || props.activeStep < 0 || !reveal.length) {
    elapsed.value = Number.POSITIVE_INFINITY
    return
  }
  const total = NEW_DURATION + NEW_STAGGER * (reveal.length - 1)
  const start = performance.now()
  elapsed.value = 0
  const tick = (now: number) => {
    const passed = now - start
    elapsed.value = passed >= total ? Number.POSITIVE_INFINITY : passed
    raf = passed >= total ? 0 : requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)
}

watch(() => props.activeStep, runAnim, { immediate: true })
onBeforeUnmount(stopAnim)

/** 遮罩 id 前缀：同一页面可能出现多个题图 */
const uid = `qf-${Math.random().toString(36).slice(2, 9)}`

/** 线段在屏幕上的长度（px），用于 stroke-dashoffset 生长 */
function segLen(el: FigureSegmentSpec) {
  const a = pt(el.from)
  const b = pt(el.to)
  return Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
}

const stepLabel = computed(() => {
  if (!build.value || props.activeStep < 0) return ''
  return build.value[props.activeStep]?.label || props.activeTitle
})

/* ---------------- 分步高亮 ---------------- */
const activeIds = computed(() => {
  const fromBuild = build.value?.[props.activeStep]?.highlight
  const ids = fromBuild ?? props.spec.stepHighlights?.[props.activeStep]
  return new Set(ids ?? [])
})

function cls(el: FigureElement) {
  if (!activeIds.value.size) return ''
  if (activeIds.value.has(el.id)) return 'is-active'
  // 分步生长时其余元素只是退到背景，最终结论仍能看清整幅图
  return build.value ? 'is-dim is-dim--soft' : 'is-dim'
}

/* ---------------- 按类型分组（带类型收窄，模板里可直接访问字段） ---------------- */
const elements = computed(() => props.spec.elements)
const isAxes = (el: FigureElement): el is FigureAxesSpec => el.type === 'axes'
const isFunction = (el: FigureElement): el is FigureFunctionSpec => el.type === 'function'
const isCircle = (el: FigureElement): el is FigureCircleSpec => el.type === 'circle'
const isPolygon = (el: FigureElement): el is FigurePolygonSpec => el.type === 'polygon'
const isSegment = (el: FigureElement): el is FigureSegmentSpec => el.type === 'segment'
const isAngle = (el: FigureElement): el is FigureAngleSpec => el.type === 'angle'
const isPoint = (el: FigureElement): el is FigurePointSpec => el.type === 'point'
const isMidpoint = (el: FigureElement): el is FigureMidpointSpec => el.type === 'midpoint'
const isLabel = (el: FigureElement): el is FigureLabelSpec => el.type === 'label'
const isRegion = (el: FigureElement): el is FigureRegionSpec => el.type === 'region'

const axesSpec = computed(() => elements.value.find(isAxes))
const regions = computed(() => elements.value.filter(isRegion).filter(visibleEl))
const functions = computed(() => elements.value.filter(isFunction).filter(visibleEl))
const circles = computed(() => elements.value.filter(isCircle).filter(visibleEl))
const polygons = computed(() => elements.value.filter(isPolygon).filter(visibleEl))
const segments = computed(() => elements.value.filter(isSegment).filter(visibleEl))
const angles = computed(() => elements.value.filter(isAngle).filter(visibleEl))
const points = computed(() => elements.value.filter(isPoint).filter(visibleEl))
const midpoints = computed(() => elements.value.filter(isMidpoint).filter(visibleEl))
const labels = computed(() => elements.value.filter(isLabel).filter(visibleEl))

/* ---------------- 坐标系、网格与刻度 ---------------- */
function niceStep(pxPerUnit: number, minPx: number, maxPx: number, span: number) {
  const candidates = [2000, 1000, 500, 200, 100, 50, 25, 20, 10, 5, 2, 1, 0.5]
  for (const step of candidates) {
    const px = step * pxPerUnit
    if (px >= minPx && px <= maxPx) return step
  }
  return Math.max(1, Math.round(span / 8))
}

const frame = computed(() => {
  const b = box.value
  const spec = axesSpec.value
  const x0 = Math.max(b.xMin, spec?.xRange?.[0] ?? b.xMin)
  const x1 = Math.min(b.xMax, spec?.xRange?.[1] ?? b.xMax)
  const y0 = Math.max(b.yMin, spec?.yRange?.[0] ?? b.yMin)
  const y1 = Math.min(b.yMax, spec?.yRange?.[1] ?? b.yMax)
  const stepX = niceStep(scaleX.value, 44, 96, x1 - x0)
  const stepY = niceStep(scaleY.value, 34, 80, y1 - y0)
  const xs: number[] = []
  const ys: number[] = []
  for (let x = Math.ceil(x0 / stepX) * stepX; x <= x1 + 1e-9; x += stepX) xs.push(Number(x.toFixed(6)))
  for (let y = Math.ceil(y0 / stepY) * stepY; y <= y1 + 1e-9; y += stepY) ys.push(Number(y.toFixed(6)))
  const axisY = y0 <= 0 && y1 >= 0 ? 0 : y0
  const axisX = x0 <= 0 && x1 >= 0 ? 0 : x0
  return { x0, x1, y0, y1, xs, ys, stepX, stepY, axisX, axisY }
})

function fmt(v: number) {
  if (Math.abs(v) < 1e-9) return '0'
  return Number(v.toFixed(2)).toString()
}

/* ---------------- 函数曲线 ---------------- */
function evalFn(f: FigureFunctionSpec, x: number) {
  if (f.kind === 'linear') {
    return (f.linear?.a ?? 1) * x + (f.linear?.b ?? 0)
  }
  const q = f.quadratic
  if (!q) return 0
  if (q.form === 'vertex') return (q.a ?? 1) * (x - (q.h ?? 0)) ** 2 + (q.k ?? 0)
  return (q.a ?? 1) * x ** 2 + (q.b ?? 0) * x + (q.c ?? 0)
}

function curvePath(f: FigureFunctionSpec) {
  const b = box.value
  const domain = f.domain ?? [b.xMin, b.xMax]
  const from = Math.max(domain[0], b.xMin - 1)
  const to = Math.min(domain[1], b.xMax + 1)
  if (to <= from) return ''
  const n = 260
  const parts: string[] = []
  let drawing = false
  for (let i = 0; i <= n; i += 1) {
    const x = from + ((to - from) * i) / n
    const y = evalFn(f, x)
    if (y < b.yMin - b.h * 0.35 || y > b.yMax + b.h * 0.35) {
      drawing = false
      continue
    }
    const [px, py] = pt([x, y])
    parts.push(`${drawing ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`)
    drawing = true
  }
  return parts.join(' ')
}

function functionLabelPos(f: FigureFunctionSpec): FigureVec {
  const b = box.value
  const domain = f.domain ?? [b.xMin, b.xMax]
  const x = Math.min(Math.max(domain[1], b.xMin), b.xMax)
  return [x, evalFn(f, x)]
}

/* ---------------- 角 ---------------- */
interface AngleGeom {
  arc: string
  right: string
  label: FigureVec
}

function angleGeom(a: FigureAngleSpec): AngleGeom {
  const r = a.radius ?? Math.min(box.value.w, box.value.h) * 0.07
  const a0 = Math.atan2(a.from[1] - a.vertex[1], a.from[0] - a.vertex[0])
  const a1 = Math.atan2(a.to[1] - a.vertex[1], a.to[0] - a.vertex[0])
  let delta = a1 - a0
  while (delta > Math.PI) delta -= Math.PI * 2
  while (delta < -Math.PI) delta += Math.PI * 2

  const steps = 24
  const arcPts: string[] = []
  for (let i = 0; i <= steps; i += 1) {
    const ang = a0 + (delta * i) / steps
    const [px, py] = pt([a.vertex[0] + r * Math.cos(ang), a.vertex[1] + r * Math.sin(ang)])
    arcPts.push(`${px.toFixed(1)} ${py.toFixed(1)}`)
  }

  const ux = Math.cos(a0) * r * 0.55
  const uy = Math.sin(a0) * r * 0.55
  const vx = Math.cos(a1) * r * 0.55
  const vy = Math.sin(a1) * r * 0.55
  const p1 = pt([a.vertex[0] + ux, a.vertex[1] + uy])
  const p2 = pt([a.vertex[0] + ux + vx, a.vertex[1] + uy + vy])
  const p3 = pt([a.vertex[0] + vx, a.vertex[1] + vy])

  return {
    arc: `M${arcPts.join(' L')}`,
    right: `M${p1[0].toFixed(1)} ${p1[1].toFixed(1)} L${p2[0].toFixed(1)} ${p2[1].toFixed(1)} L${p3[0].toFixed(1)} ${p3[1].toFixed(1)}`,
    label: [
      a.vertex[0] + r * 1.55 * Math.cos(a0 + delta / 2),
      a.vertex[1] + r * 1.55 * Math.sin(a0 + delta / 2),
    ],
  }
}

/* ---------------- 中点标记 ---------------- */
interface MidpointGeom {
  cx: number
  cy: number
  tick1: string
  tick2: string
  label: FigureVec
}

function midpointGeom(el: FigureMidpointSpec): MidpointGeom {
  const a = pt(el.from)
  const b = pt(el.to)
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const len = Math.hypot(dx, dy) || 1
  // 屏幕坐标下的单位法向量，用于画等分刻线
  const nx = (-dy / len) * 5
  const ny = (dx / len) * 5
  const tick = (ratio: number) => {
    const x = a[0] + dx * ratio
    const y = a[1] + dy * ratio
    return `M${(x - nx).toFixed(1)} ${(y - ny).toFixed(1)} L${(x + nx).toFixed(1)} ${(y + ny).toFixed(1)}`
  }
  return {
    cx: (a[0] + b[0]) / 2,
    cy: (a[1] + b[1]) / 2,
    tick1: tick(0.25),
    tick2: tick(0.75),
    label: [
      (el.from[0] + el.to[0]) / 2 + (el.labelOffset?.[0] ?? 0),
      (el.from[1] + el.to[1]) / 2 + (el.labelOffset?.[1] ?? 0),
    ],
  }
}

/* ---------------- 区域 ---------------- */
function regionGeom(r: FigureRegionSpec) {
  const b = box.value
  const q = r.quadrant
  if (q) {
    const rects: Record<number, FigureVec[]> = {
      1: [[Math.max(0, b.xMin), Math.max(0, b.yMin)], [b.xMax, Math.max(0, b.yMin)], [b.xMax, b.yMax], [Math.max(0, b.xMin), b.yMax]],
      2: [[b.xMin, Math.max(0, b.yMin)], [Math.min(0, b.xMax), Math.max(0, b.yMin)], [Math.min(0, b.xMax), b.yMax], [b.xMin, b.yMax]],
      3: [[b.xMin, b.yMin], [Math.min(0, b.xMax), b.yMin], [Math.min(0, b.xMax), Math.min(0, b.yMax)], [b.xMin, Math.min(0, b.yMax)]],
      4: [[Math.max(0, b.xMin), b.yMin], [b.xMax, b.yMin], [b.xMax, Math.min(0, b.yMax)], [Math.max(0, b.xMin), Math.min(0, b.yMax)]],
    }
    const pts = rects[q]
    return { pts, labelAt: r.labelAt ?? centroid(pts) }
  }
  const pts = r.points ?? []
  return { pts, labelAt: r.labelAt ?? centroid(pts) }
}

function centroid(points: FigureVec[]): FigureVec {
  if (!points.length) return [0, 0]
  return [
    points.reduce((s, p) => s + p[0], 0) / points.length,
    points.reduce((s, p) => s + p[1], 0) / points.length,
  ]
}

function pointsAttr(list: FigureVec[]) {
  return list.map((p) => pt(p).join(',')).join(' ')
}
</script>

<template>
  <figure class="qf">
    <svg :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="spec.caption || '题目图形'">
      <defs>
        <marker
          id="qf-arrow"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M0 0 L10 5 L0 10 z" fill="#98a2b3" />
        </marker>

        <!-- 生长遮罩：白色描边用 stroke-dashoffset 从起点推到终点，
             既能让实线「画」出来，也能保留虚线本身的 dash 样式 -->
        <mask
          v-for="el in build ? segments : []"
          :key="`mask-${el.id}`"
          :id="`${uid}-m-${el.id}`"
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          :width="W"
          :height="H"
        >
          <line
            :x1="sx(el.from[0])"
            :y1="sy(el.from[1])"
            :x2="sx(el.to[0])"
            :y2="sy(el.to[1])"
            stroke="#fff"
            :stroke-width="Math.max(14, (el.width ?? 1.8) + 10)"
            stroke-linecap="round"
            :stroke-dasharray="`${segLen(el)} ${segLen(el)}`"
            :stroke-dashoffset="segLen(el) * (1 - animP(el.id))"
          />
        </mask>
      </defs>

      <!-- 1. 区域高亮（最底层） -->
      <g v-for="el in regions" :key="el.id" class="el" :class="cls(el)" :style="revealStyle(el.id)">
        <polygon
          :points="pointsAttr(regionGeom(el).pts)"
          :fill="el.fill || 'rgba(63,91,255,0.10)'"
          :stroke="el.color || 'transparent'"
          stroke-width="1"
        />
        <text
          v-if="el.label"
          :x="sx(regionGeom(el).labelAt[0])"
          :y="sy(regionGeom(el).labelAt[1])"
          class="lbl lbl--soft"
          text-anchor="middle"
        >
          {{ el.label }}
        </text>
      </g>

      <!-- 2. 网格与坐标轴 -->
      <g v-if="axesSpec" class="axes">
        <template v-if="axesSpec.grid !== false">
          <line
            v-for="x in frame.xs"
            :key="`gx${x}`"
            :x1="sx(x)"
            :y1="sy(frame.y0)"
            :x2="sx(x)"
            :y2="sy(frame.y1)"
            stroke="#eef0f7"
            stroke-width="1"
          />
          <line
            v-for="y in frame.ys"
            :key="`gy${y}`"
            :x1="sx(frame.x0)"
            :y1="sy(y)"
            :x2="sx(frame.x1)"
            :y2="sy(y)"
            stroke="#eef0f7"
            stroke-width="1"
          />
        </template>

        <line
          :x1="sx(frame.x0)"
          :y1="sy(frame.axisY)"
          :x2="sx(frame.x1)"
          :y2="sy(frame.axisY)"
          stroke="#98a2b3"
          stroke-width="1.4"
          marker-end="url(#qf-arrow)"
        />
        <line
          :x1="sx(frame.axisX)"
          :y1="sy(frame.y1)"
          :x2="sx(frame.axisX)"
          :y2="sy(frame.y0)"
          stroke="#98a2b3"
          stroke-width="1.4"
          marker-end="url(#qf-arrow)"
        />

        <g v-for="x in frame.xs" :key="`tx${x}`">
          <line :x1="sx(x)" :y1="sy(frame.axisY) - 3" :x2="sx(x)" :y2="sy(frame.axisY) + 3" stroke="#98a2b3" stroke-width="1" />
          <text
            v-if="axesSpec.ticks !== false && Math.abs(x) > 1e-9"
            :x="sx(x)"
            :y="sy(frame.axisY) + 15"
            class="lbl lbl--soft"
            text-anchor="middle"
          >
            {{ fmt(x) }}
          </text>
        </g>
        <g v-for="y in frame.ys" :key="`ty${y}`">
          <line :x1="sx(frame.axisX) - 3" :y1="sy(y)" :x2="sx(frame.axisX) + 3" :y2="sy(y)" stroke="#98a2b3" stroke-width="1" />
          <text
            v-if="axesSpec.ticks !== false && Math.abs(y) > 1e-9"
            :x="sx(frame.axisX) - 8"
            :y="sy(y) + 4"
            class="lbl lbl--soft"
            text-anchor="end"
          >
            {{ fmt(y) }}
          </text>
        </g>
        <text :x="sx(frame.x1) - 4" :y="sy(frame.axisY) - 8" class="lbl lbl--soft" text-anchor="end">x</text>
        <text :x="sx(frame.axisX) + 8" :y="sy(frame.y1) + 12" class="lbl lbl--soft">y</text>
        <text :x="sx(frame.axisX) - 8" :y="sy(frame.axisY) + 15" class="lbl lbl--soft" text-anchor="end">O</text>
      </g>

      <!-- 3. 函数图像 -->
      <g v-for="el in functions" :key="el.id" class="el" :class="cls(el)" :style="revealStyle(el.id)">
        <path
          :d="curvePath(el)"
          fill="none"
          :stroke="el.color || 'var(--brand)'"
          stroke-width="2.4"
          :stroke-dasharray="el.dashed ? '6 5' : undefined"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <text
          v-if="el.label"
          :x="sx(functionLabelPos(el)[0]) - 6"
          :y="sy(functionLabelPos(el)[1]) - 8"
          class="lbl lbl--strong"
          text-anchor="end"
        >
          {{ el.label }}
        </text>
      </g>

      <!-- 4. 圆 -->
      <g v-for="el in circles" :key="el.id" class="el" :class="cls(el)" :style="revealStyle(el.id)">
        <circle
          :cx="sx(el.center[0])"
          :cy="sy(el.center[1])"
          :r="el.r * scale"
          :fill="el.fill || 'none'"
          :stroke="el.color || '#344054'"
          stroke-width="1.8"
          :stroke-dasharray="el.dashed ? '6 5' : undefined"
        />
        <text
          v-if="el.label"
          :x="sx(el.center[0] + el.r * 0.7)"
          :y="sy(el.center[1] + el.r * 0.7)"
          class="lbl"
        >
          {{ el.label }}
        </text>
      </g>

      <!-- 5. 多边形 -->
      <g v-for="el in polygons" :key="el.id" class="el" :class="cls(el)" :style="revealStyle(el.id)">
        <polygon
          :points="pointsAttr(el.points)"
          :fill="el.fill || 'none'"
          :stroke="el.color || '#344054'"
          stroke-width="1.8"
          :stroke-dasharray="el.dashed ? '6 5' : undefined"
          stroke-linejoin="round"
        />
        <text
          v-if="el.label"
          :x="sx(centroid(el.points)[0] + (el.labelOffset?.[0] ?? 0))"
          :y="sy(centroid(el.points)[1] + (el.labelOffset?.[1] ?? 0))"
          class="lbl lbl--strong"
          text-anchor="middle"
        >
          {{ el.label }}
        </text>
      </g>

      <!-- 6. 线段与辅助线（新增线段用遮罩 + stroke-dashoffset 生长） -->
      <g v-for="el in segments" :key="el.id" class="el" :class="cls(el)">
        <line
          :x1="sx(el.from[0])"
          :y1="sy(el.from[1])"
          :x2="sx(el.to[0])"
          :y2="sy(el.to[1])"
          :stroke="el.color || '#344054'"
          :stroke-width="el.width ?? 1.8"
          :stroke-dasharray="el.dashed ? '6 5' : undefined"
          :marker-end="el.arrow ? 'url(#qf-arrow)' : undefined"
          :mask="build ? `url(#${uid}-m-${el.id})` : undefined"
          stroke-linecap="round"
        />
        <text
          v-if="el.label && animP(el.id) >= 1"
          :x="sx((el.from[0] + el.to[0]) / 2 + (el.labelOffset?.[0] ?? 0))"
          :y="sy((el.from[1] + el.to[1]) / 2 + (el.labelOffset?.[1] ?? 0.18))"
          class="lbl lbl--strong"
          text-anchor="middle"
        >
          {{ el.label }}
        </text>
      </g>

      <!-- 7. 角 -->
      <g v-for="el in angles" :key="el.id" class="el" :class="cls(el)">
        <path
          :d="el.right ? angleGeom(el).right : angleGeom(el).arc"
          fill="none"
          :stroke="el.color || 'var(--accent)'"
          stroke-width="1.6"
          :opacity="animP(el.id)"
        />
        <text
          v-if="el.label"
          :x="sx(angleGeom(el).label[0])"
          :y="sy(angleGeom(el).label[1]) + 4"
          class="lbl lbl--angle"
          text-anchor="middle"
          :opacity="animP(el.id)"
        >
          {{ el.label }}
        </text>
      </g>

      <!-- 8. 中点标记（点 + 两半的等分刻线） -->
      <g v-for="el in midpoints" :key="el.id" class="el" :class="cls(el)">
        <path
          :d="midpointGeom(el).tick1"
          fill="none"
          :stroke="el.color || '#ff8a3d'"
          stroke-width="1.6"
          stroke-linecap="round"
          :opacity="animP(el.id)"
        />
        <path
          :d="midpointGeom(el).tick2"
          fill="none"
          :stroke="el.color || '#ff8a3d'"
          stroke-width="1.6"
          stroke-linecap="round"
          :opacity="animP(el.id)"
        />
        <circle
          :cx="midpointGeom(el).cx"
          :cy="midpointGeom(el).cy"
          :r="4 * (0.4 + 0.6 * animP(el.id))"
          fill="#fff"
          :stroke="el.color || '#ff8a3d'"
          stroke-width="1.8"
          :opacity="0.35 + 0.65 * animP(el.id)"
        />
        <text
          v-if="el.label"
          :x="sx(midpointGeom(el).label[0])"
          :y="sy(midpointGeom(el).label[1]) + 4"
          class="lbl lbl--strong"
          :opacity="animP(el.id)"
        >
          {{ el.label }}
        </text>
      </g>

      <!-- 9. 点 -->
      <g v-for="el in points" :key="el.id" class="el" :class="cls(el)">
        <circle
          :cx="sx(el.at[0])"
          :cy="sy(el.at[1])"
          :r="4 * (0.4 + 0.6 * animP(el.id))"
          :fill="el.hollow ? '#fff' : el.color || 'var(--brand-deep)'"
          :stroke="el.color || 'var(--brand-deep)'"
          stroke-width="1.6"
          :opacity="0.35 + 0.65 * animP(el.id)"
        />
        <text
          v-if="el.label"
          :x="sx(el.at[0] + (el.labelOffset?.[0] ?? 0))"
          :y="sy(el.at[1] + (el.labelOffset?.[1] ?? 0)) + 4"
          class="lbl lbl--strong"
          :opacity="animP(el.id)"
        >
          {{ el.label }}
        </text>
      </g>

      <!-- 10. 文字标注 -->
      <g v-for="el in labels" :key="el.id" class="el" :class="cls(el)">
        <text
          :x="sx(el.at[0])"
          :y="sy(el.at[1])"
          class="lbl"
          :class="{ 'lbl--strong': el.bold }"
          :text-anchor="el.anchor || 'middle'"
          :font-size="el.size || 13"
          :fill="el.color || '#344054'"
          :opacity="animP(el.id)"
        >
          {{ el.text }}
        </text>
      </g>
    </svg>

    <figcaption class="qf__cap">
      <span v-if="spec.caption">{{ spec.caption }}</span>
      <span v-if="build && activeStep >= 0" class="qf__step">
        <span class="qf__dot"></span>
        {{ activeStep + 1 }} / {{ build.length }} · {{ stepLabel }}
      </span>
      <span v-else-if="activeTitle" class="qf__step">
        <span class="qf__dot"></span>
        {{ activeTitle }}
      </span>
      <span v-else class="qf__hint">图形随步骤联动</span>
    </figcaption>

    <ul v-if="spec.legend?.length" class="qf__legend">
      <li v-for="item in spec.legend" :key="item.text">
        <span class="qf__swatch" :style="{ background: item.color }"></span>{{ item.text }}
      </li>
    </ul>
  </figure>
</template>

<style scoped>
.qf {
  margin: 0;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: linear-gradient(180deg, #fbfcff, #ffffff);
  padding: 10px 12px 8px;
}

.qf svg {
  display: block;
  width: 100%;
  height: auto;
}

.el {
  transition: opacity 0.25s ease, filter 0.25s ease;
}

.el.is-dim {
  opacity: 0.32;
}

.el.is-dim--soft {
  opacity: 0.5;
}

/* 当前步高亮：橙色描边脉冲，视线自然落到本步线段/角上 */
.el.is-active {
  animation: qf-pulse 1.6s ease-in-out infinite;
}

@keyframes qf-pulse {
  0%,
  100% {
    filter: drop-shadow(0 0 1px rgba(255, 138, 61, 0.45));
  }
  50% {
    filter: drop-shadow(0 0 7px rgba(255, 138, 61, 0.75));
  }
}

@media (prefers-reduced-motion: reduce) {
  .el {
    transition: none;
  }
  .el.is-active {
    animation: none;
    filter: drop-shadow(0 0 3px rgba(255, 138, 61, 0.55));
  }
}

.lbl {
  font-size: 12.5px;
  fill: var(--ink-2);
  font-family: var(--font);
}

.lbl--soft {
  font-size: 11px;
  fill: #98a2b3;
}

.lbl--strong {
  font-size: 12.5px;
  font-weight: 700;
  fill: var(--ink);
}

.lbl--angle {
  font-size: 12px;
  font-weight: 700;
  fill: var(--accent);
}

.qf__cap {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  align-items: center;
  justify-content: space-between;
  margin-top: 4px;
  font-size: 11.5px;
  color: var(--muted);
}

.qf__step {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--accent);
  font-weight: 700;
}

.qf__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent);
}

.qf__hint {
  color: #98a2b3;
}

.qf__legend {
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: 6px 14px;
  margin: 6px 0 0;
  padding: 0;
  font-size: 11.5px;
  color: var(--muted);
}

.qf__legend li {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.qf__swatch {
  width: 10px;
  height: 3px;
  border-radius: 2px;
}
</style>
