<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import MathText from '@/components/MathText.vue'
import QuestionFigure from '@/components/QuestionFigure.vue'
import SolidFigure from '@/components/SolidFigure.vue'
import type { FigureHit, FigureVec, SketchItem, SketchTool, WorkbenchQuestion } from '@/services/types'
import { stepFormulasOf, workbenchQuestions } from '@/mock/workbench'

/**
 * #/workbench：几何题分步动态演示 + 考生自己作图。
 *
 * 版面按练习册组织：题干与图形是主体，右侧只列「步骤号 + 公式」。
 * 图形由 QuestionFigure 按 figure.build 逐步生长；切换步骤时右侧公式链同步，
 * 点任一条公式也能跳步。平面题走 SVG，立体题走 Three.js（数据驱动，当前演示题为平面几何）。
 *
 * 作图：开启后工具只管收点，吸附与命中测试由 QuestionFigure 完成；
 * 作图内容单独存一份（灰色系），不参与分步播放，切步骤、播放都会被保留。
 */
const current = ref<WorkbenchQuestion>(workbenchQuestions[0])
const activeStep = ref(0)
const playing = ref(false)

/** 自动播放每步停留时长（毫秒） */
const PLAY_INTERVAL = 2800

const steps = computed(() => current.value.steps)
const chain = computed(
  () =>
    stepFormulasOf(current.value) ??
    steps.value.map((step, index) => ({ label: `第 ${index + 1} 步`, tex: step.tex ?? '' })),
)
const stepTitle = computed(() => steps.value[activeStep.value]?.title.replace(/^第 \d+ 步：/, '') ?? '')
const isFirst = computed(() => activeStep.value <= 0)
const isLast = computed(() => activeStep.value >= steps.value.length - 1)

let timer = 0

function clearTimer() {
  window.clearTimeout(timer)
  timer = 0
}

function goStep(index: number) {
  activeStep.value = Math.min(steps.value.length - 1, Math.max(0, index))
}

function stopPlaying() {
  playing.value = false
  clearTimer()
}

function queueNext() {
  clearTimer()
  if (!playing.value) return
  timer = window.setTimeout(() => {
    if (!playing.value) return
    if (isLast.value) {
      stopPlaying()
      return
    }
    goStep(activeStep.value + 1)
    queueNext()
  }, PLAY_INTERVAL)
}

function togglePlay() {
  if (playing.value) {
    stopPlaying()
    return
  }
  if (!steps.value.length) return
  if (isLast.value) goStep(0)
  playing.value = true
  queueNext()
}

onBeforeUnmount(clearTimer)

/* ---------------- 考生作图 ---------------- */
const TOOLS: { key: SketchTool; label: string; hint: string }[] = [
  { key: 'line', label: '线段', hint: '依次点两个点' },
  { key: 'midpoint', label: '中点', hint: '点一条边取中点' },
  { key: 'point', label: '标点', hint: '点图上任意位置' },
  { key: 'highlight', label: '高亮', hint: '点一条线加灰色高亮' },
]

const sketchOn = ref(false)
const tool = ref<SketchTool>('line')
const sketch = ref<SketchItem[]>([])
const pending = ref<FigureVec | null>(null)
const hoverPoint = ref<FigureVec | null>(null)
let seq = 0

const nextId = () => `sk-${(seq += 1)}`
const samePoint = (a: FigureVec, b: FigureVec) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6
const midpointOf = (hit: FigureHit): FigureVec | null =>
  hit.from && hit.to ? [(hit.from[0] + hit.to[0]) / 2, (hit.from[1] + hit.to[1]) / 2] : null

function toggleSketch() {
  sketchOn.value = !sketchOn.value
  pending.value = null
  hoverPoint.value = null
}

function pickTool(key: SketchTool) {
  tool.value = key
  pending.value = null
}

function undoSketch() {
  if (pending.value) {
    pending.value = null
    return
  }
  sketch.value.pop()
}

function clearSketch() {
  sketch.value = []
  pending.value = null
}

function onFigureHit(hit: FigureHit) {
  if (!sketchOn.value) return
  if (tool.value === 'line') {
    if (!pending.value) {
      pending.value = hit.at
      return
    }
    if (!samePoint(pending.value, hit.at)) {
      sketch.value.push({ id: nextId(), kind: 'line', from: pending.value, to: hit.at })
    }
    pending.value = null
    return
  }
  if (tool.value === 'point') {
    sketch.value.push({ id: nextId(), kind: 'point', at: hit.at })
    return
  }
  if (tool.value === 'midpoint') {
    const at = midpointOf(hit)
    if (at) sketch.value.push({ id: nextId(), kind: 'point', at, midOf: [hit.from!, hit.to!] })
    return
  }
  if (hit.from && hit.to) {
    const exists = sketch.value.some(
      (item) =>
        item.kind === 'highlight' &&
        item.from &&
        item.to &&
        samePoint(item.from, hit.from!) &&
        samePoint(item.to, hit.to!),
    )
    if (!exists) sketch.value.push({ id: nextId(), kind: 'highlight', from: hit.from, to: hit.to })
  }
}

function onFigureHover(hit: FigureHit | null) {
  hoverPoint.value = hit ? hit.at : null
}
</script>

<template>
  <main class="wb" aria-label="等腰三角形三线合一 · 分步演示">
    <div class="wb__grid">
      <section class="problem">
        <p class="problem__stem"><MathText :text="current.stem" /></p>

        <div class="tools">
          <div v-if="sketchOn" class="tools__group">
            <button
              v-for="item in TOOLS"
              :key="item.key"
              type="button"
              class="tools__btn"
              :class="{ 'tools__btn--on': tool === item.key }"
              :aria-pressed="tool === item.key"
              :title="item.hint"
              @click="pickTool(item.key)"
            >
              {{ item.label }}
            </button>
            <span class="tools__sep"></span>
            <button type="button" class="tools__btn" :disabled="!sketch.length && !pending" @click="undoSketch">
              撤销
            </button>
            <button type="button" class="tools__btn" :disabled="!sketch.length" @click="clearSketch">清空</button>
          </div>
          <span v-else class="tools__spacer"></span>

          <button
            type="button"
            class="tools__toggle"
            :class="{ 'tools__toggle--on': sketchOn }"
            :aria-pressed="sketchOn"
            :title="sketchOn ? '关闭作图，回到演示' : '在图上自己作图'"
            @click="toggleSketch"
          >
            <svg class="tools__icon" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M2.6 13.4 L3.6 10.3 L10.9 3 L13 5.1 L5.7 12.4 Z" />
              <path d="M10.2 3.7 L12.3 5.8" />
            </svg>
            作图
          </button>
        </div>

        <div class="problem__figure">
          <SolidFigure
            v-if="current.model.kind === '3d'"
            :key="current.id"
            :spec="current.model.spec"
            :active-step="activeStep"
          />
          <QuestionFigure
            v-else
            :key="current.id"
            :spec="current.model.spec"
            :active-step="activeStep"
            :active-title="stepTitle"
            :sketch="sketch"
            :sketch-tool="sketchOn ? tool : null"
            :sketch-pending="pending"
            :sketch-hover="hoverPoint"
            @hit="onFigureHit"
            @hover="onFigureHover"
          />
        </div>

        <div class="problem__nav">
          <button type="button" class="nav-btn" :disabled="isFirst" @click="goStep(activeStep - 1)">上一步</button>
          <button
            type="button"
            class="nav-btn nav-btn--play"
            :aria-pressed="playing"
            :aria-label="playing ? '暂停' : '播放'"
            @click="togglePlay"
          >
            <svg viewBox="0 0 12 12" aria-hidden="true" class="nav-btn__icon">
              <template v-if="playing">
                <rect x="2" y="2" width="2.6" height="8" rx="0.8" />
                <rect x="7.4" y="2" width="2.6" height="8" rx="0.8" />
              </template>
              <path v-else d="M3 1.8 L10 6 L3 10.2 Z" />
            </svg>
            {{ playing ? '暂停' : '播放' }}
          </button>
          <button type="button" class="nav-btn" :disabled="isLast" @click="goStep(activeStep + 1)">下一步</button>
        </div>
      </section>

      <aside class="solution" aria-label="解题步骤">
        <button
          v-for="(item, index) in chain"
          :key="index"
          type="button"
          class="solution__row"
          :class="{
            'solution__row--now': activeStep === index,
            'solution__row--done': activeStep > index,
            'solution__row--todo': activeStep < index,
          }"
          :title="item.label"
          :aria-current="activeStep === index ? 'step' : undefined"
          @click="goStep(index)"
        >
          <span class="solution__idx">{{ index + 1 }}</span>
          <span class="solution__tex"><MathText :text="`$${item.tex}$`" /></span>
        </button>
      </aside>
    </div>
  </main>
</template>

<style scoped>
.wb {
  width: 100%;
  max-width: 1080px;
  margin: 0 auto;
  padding: 40px 32px 64px;
  flex: 1;
  display: flex;
  align-items: center;
}

.wb__grid {
  width: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 268px;
  gap: 72px;
  align-items: start;
}

/* ---------------- 左：题干 + 图形 ---------------- */
.problem__stem {
  font-size: 18px;
  line-height: 2;
  color: var(--ink);
  letter-spacing: 0.01em;
}

.problem__stem :deep(.katex) {
  font-size: 1em;
}

.problem__figure {
  margin: 36px 0 8px;
}

/* ---------------- 作图工具条 ---------------- */
.tools {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 20px;
  min-height: 30px;
}

.tools__group {
  display: flex;
  align-items: center;
  gap: 2px;
  flex-wrap: wrap;
}

.tools__spacer {
  flex: 1;
}

.tools__btn {
  border: 0;
  background: none;
  padding: 5px 10px;
  border-radius: 8px;
  font-size: 14px;
  color: var(--muted);
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}

.tools__btn:hover:not(:disabled) {
  background: #f3f4f8;
  color: var(--ink);
}

.tools__btn:disabled {
  color: #c3c8d4;
  cursor: default;
}

.tools__btn--on {
  background: #eceef4;
  color: var(--ink);
  font-weight: 600;
}

.tools__sep {
  width: 1px;
  height: 14px;
  background: #e2e5ec;
  margin: 0 6px;
}

.tools__toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: 0 0 auto;
  border: 1px solid #e3e6ee;
  background: #fff;
  padding: 6px 12px;
  border-radius: 999px;
  font-size: 14px;
  color: var(--muted);
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.tools__toggle:hover {
  border-color: #cfd4e0;
  color: var(--ink);
}

.tools__toggle--on {
  background: #eef0f4;
  border-color: #dfe3eb;
  color: var(--ink);
  font-weight: 600;
}

.tools__icon {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.4;
  stroke-linejoin: round;
  stroke-linecap: round;
}

/* 去卡片化：图形直接落在页面上 */
.problem__figure :deep(.qf) {
  border: 0;
  border-radius: 0;
  background: none;
  padding: 0;
  --qf-accent: #3f5bff;
  --qf-accent-weak: rgba(63, 91, 255, 0.42);
}

.problem__figure :deep(.qf svg) {
  max-height: 420px;
}

.problem__figure :deep(.qf__cap) {
  justify-content: center;
  margin-top: 14px;
  font-size: 14px;
  color: #667085;
}

.problem__figure :deep(.qf__step) {
  color: #667085;
  font-weight: 500;
}

.problem__figure :deep(.qf__legend) {
  display: none;
}

.problem__nav {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
}

.nav-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  border: 0;
  background: none;
  padding: 9px 16px;
  border-radius: 10px;
  font-size: 14px;
  color: var(--muted);
  cursor: pointer;
  transition: color 0.15s ease, background 0.15s ease;
}

.nav-btn:hover:not(:disabled) {
  color: var(--ink);
  background: #f3f4f8;
}

.nav-btn:disabled {
  color: #c3c8d4;
  cursor: default;
}

.nav-btn--play {
  color: var(--brand);
  font-weight: 600;
}

.nav-btn--play:hover:not(:disabled) {
  color: var(--brand);
  background: #f1f3ff;
}

.nav-btn__icon {
  width: 12px;
  height: 12px;
  fill: currentColor;
}

/* ---------------- 右：公式链 ---------------- */
.solution {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-top: 6px;
}

.solution__row {
  display: grid;
  grid-template-columns: 20px minmax(0, 1fr);
  gap: 14px;
  align-items: baseline;
  width: 100%;
  border: 0;
  background: none;
  text-align: left;
  padding: 10px 0;
  cursor: pointer;
  transition: color 0.15s ease;
}

.solution__idx {
  font-size: 14px;
  line-height: 1.8;
  color: #b3b9c6;
  font-variant-numeric: tabular-nums;
  transition: color 0.15s ease;
}

.solution__tex {
  font-size: 15px;
  line-height: 1.9;
  color: var(--muted);
  transition: color 0.15s ease;
}

.solution__row:hover .solution__tex {
  color: var(--ink-2);
}

.solution__row--todo .solution__tex {
  color: #98a2b3;
}

.solution__row--done .solution__tex {
  color: var(--ink-2);
}

.solution__row--now .solution__idx {
  color: var(--brand);
  font-weight: 700;
}

.solution__row--now .solution__tex {
  color: var(--ink);
  font-size: 16.5px;
  font-weight: 600;
}

@media (max-width: 900px) {
  .wb {
    padding: 32px 20px 64px;
  }
  .wb__grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 32px;
  }
  .problem__stem {
    font-size: 17px;
  }
  .problem__figure :deep(.qf svg) {
    max-height: 320px;
  }
  .solution {
    border-top: 1px solid #eef0f5;
    padding-top: 16px;
  }
}
</style>
