<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import MathText from '@/components/MathText.vue'
import QuestionFigure from '@/components/QuestionFigure.vue'
import SolidFigure from '@/components/SolidFigure.vue'
import type { WorkbenchQuestion } from '@/services/types'
import { stepFormulasOf, workbenchQuestions } from '@/mock/workbench'

/**
 * #/workbench：几何题分步动态演示。
 *
 * 版面按练习册组织：题干与图形是主体，右侧只列「步骤号 + 公式」。
 * 图形由 QuestionFigure 按 figure.build 逐步生长；切换步骤时右侧公式链同步，
 * 点任一条公式也能跳步。平面题走 SVG，立体题走 Three.js（数据驱动，当前演示题为平面几何）。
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
</script>

<template>
  <main class="wb" aria-label="等腰三角形三线合一 · 分步演示">
    <div class="wb__grid">
      <section class="problem">
        <p class="problem__stem"><MathText :text="current.stem" /></p>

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
