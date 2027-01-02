<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import MathText from '@/components/MathText.vue'
import QuestionFigure from '@/components/QuestionFigure.vue'
import SolidFigure from '@/components/SolidFigure.vue'
import type { WorkbenchMessage, WorkbenchQuestion } from '@/services/types'
import {
  buildAgentStepsMessage,
  matchWorkbenchQuestion,
  stepFormulasOf,
  workbenchQuestions,
} from '@/mock/workbench'

/**
 * AI 解题工作台（前端 demo，数据全部为 mock）。
 *
 * 布局：左侧 Agent 展示区（题解 + 解题模型），右侧 Agent 对话，中间分界线可左右拖动。
 * 建模：立体几何 → SolidFigure（Three.js，声明式 JSON）；平面几何 / 函数 → QuestionFigure（SVG）。
 * 分步生长：题图带 figure.build 时，切换步骤会让元素逐步长出来（可上一步/下一步/自动播放），
 * 右侧对话只列「步骤号 + 公式」并跟随当前步高亮。
 * 真实环境里「题干 → 题解 + 模型 JSON」由 Agent 生成，本页只负责渲染、联动与交互。
 */

const current = ref<WorkbenchQuestion>(workbenchQuestions[0])
const activeStep = ref(0)
const messages = ref<WorkbenchMessage[]>([])
const pending = ref(false)
const draft = ref('')
/** 用户自己输入的题干（与预置题干不同时，展示原话） */
const typedStem = ref('')

const chatScroll = ref<HTMLDivElement | null>(null)
const stepsScroll = ref<HTMLDivElement | null>(null)
const shell = ref<HTMLElement | null>(null)

const difficultyText = computed(() => ['', '基础', '中档', '压轴'][current.value.difficulty])
const steps = computed(() => current.value.steps)
const modelKindLabel = computed(() => (current.value.model.kind === '3d' ? 'Three.js 3D 模型' : 'SVG 2D 模型'))
/** 当前题目是否为分步生长型（题图带 build 脚本） */
const hasBuild = computed(() => current.value.model.kind === '2d' && !!current.value.model.spec.build?.length)
const playing = ref(false)
const shownStem = computed(() => typedStem.value || current.value.stem)
const stepTitle = computed(() => {
  const step = steps.value[activeStep.value]
  return step ? step.title.replace(/^第 \d+ 步：/, '') : '整体模型'
})

let replyTimer = 0
let playTimer = 0

/** 自动播放的每步停留时长（毫秒），比单个元素的生长动画更长，保证看得清 */
const PLAY_INTERVAL = 2600

function now() {
  return new Date().toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit' })
}

function scrollChat() {
  nextTick(() => {
    const el = chatScroll.value
    if (el) el.scrollTop = el.scrollHeight
  })
}

function pushMessage(message: Omit<WorkbenchMessage, 'id' | 'time'>) {
  messages.value.push({ id: `m-${messages.value.length}-${Date.now()}`, time: now(), ...message })
  scrollChat()
}

/** 只让当前题目的那条回复负责「步骤高亮」，切题时清掉旧列表 */
function clearStepFormulas() {
  messages.value.forEach((message) => {
    message.stepFormulas = undefined
  })
}

function welcome() {
  messages.value = []
  pushMessage({
    role: 'agent',
    text: '选一道题，左侧图形按步长出来。',
    tags: ['demo 模式', '全 mock 数据'],
    stepFormulas: stepFormulasOf(current.value),
  })
}

/** 选中/识别到题目后：左侧切换模型，右侧补一条 Agent 回复 */
function applyQuestion(
  question: WorkbenchQuestion,
  options: { echo?: string; matched?: boolean } = {},
) {
  if (pending.value) return
  pending.value = true
  stopPlaying()
  const echo = options.echo
  pushMessage({ role: 'user', text: echo || question.stem })
  window.clearTimeout(replyTimer)
  replyTimer = window.setTimeout(() => {
    current.value = question
    activeStep.value = 0
    typedStem.value = echo && echo !== question.stem ? echo : ''
    pending.value = false
    clearStepFormulas()
    pushMessage({
      role: 'agent',
      text: buildAgentStepsMessage(question),
      tags: [question.category, question.model.kind === '3d' ? '3D 模型' : '2D 模型'],
      stepFormulas: stepFormulasOf(question),
      demo:
        options.matched === false
          ? `未命中关键词，兜底模板「${question.title}」（演示）`
          : echo
            ? `演示：按关键词匹配模板「${question.title}」`
            : undefined,
    })
    scrollActiveStep()
  }, 620)
}

function selectPreset(question: WorkbenchQuestion) {
  if (pending.value) return
  applyQuestion(question, {})
}

function send() {
  const text = draft.value.trim()
  if (!text || pending.value) return
  const { question, matched } = matchWorkbenchQuestion(text)
  draft.value = ''
  applyQuestion(question, { echo: text, matched })
}

/** 输入框回车发送，Shift+回车换行 */
function onComposerKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault()
    send()
  }
}

function resetChat() {
  window.clearTimeout(replyTimer)
  stopPlaying()
  pending.value = false
  draft.value = ''
  typedStem.value = ''
  current.value = workbenchQuestions[0]
  activeStep.value = 0
  welcome()
}

function goStep(index: number) {
  const max = steps.value.length - 1
  activeStep.value = Math.min(max, Math.max(0, index))
  scrollActiveStep()
}

/* ---------------- 自动播放（逐步生长，不一次性画完） ---------------- */
function clearPlayTimer() {
  window.clearTimeout(playTimer)
  playTimer = 0
}

function stopPlaying() {
  playing.value = false
  clearPlayTimer()
}

function queueNext() {
  clearPlayTimer()
  if (!playing.value) return
  playTimer = window.setTimeout(() => {
    if (!playing.value) return
    if (activeStep.value >= steps.value.length - 1) {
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
  // 播完后再点播放，从头开始
  if (activeStep.value >= steps.value.length - 1) goStep(0)
  playing.value = true
  queueNext()
}

function scrollActiveStep() {
  nextTick(() => {
    const container = stepsScroll.value
    if (!container) return
    const active = container.querySelector<HTMLElement>(`[data-step="${activeStep.value}"]`)
    active?.scrollIntoView({ block: 'nearest' })
  })
}

/* ---------------- 可拖拽分栏 ---------------- */
const LEFT_MIN = 520
const RIGHT_MIN = 340
const DIVIDER = 10
const leftWidth = ref(0)
const dragging = ref(false)
let dragStartX = 0
let dragStartLeft = 0

function totalWidth() {
  return shell.value?.clientWidth ?? 0
}

function clampLeft(width: number) {
  const total = totalWidth()
  if (!total) return width
  const max = Math.max(LEFT_MIN, total - RIGHT_MIN - DIVIDER)
  return Math.min(Math.max(width, LEFT_MIN), max)
}

function initSplit() {
  const total = totalWidth()
  if (!total) return
  leftWidth.value = clampLeft(Math.round(total * 0.68))
}

function onDividerDown(event: PointerEvent) {
  const divider = event.currentTarget as HTMLElement
  divider.setPointerCapture(event.pointerId)
  dragging.value = true
  dragStartX = event.clientX
  dragStartLeft = leftWidth.value || totalWidth() * 0.68
}

function onDividerMove(event: PointerEvent) {
  if (!dragging.value) return
  leftWidth.value = clampLeft(dragStartLeft + (event.clientX - dragStartX))
}

function onDividerUp(event: PointerEvent) {
  if (!dragging.value) return
  dragging.value = false
  const divider = event.currentTarget as HTMLElement
  if (divider.hasPointerCapture(event.pointerId)) divider.releasePointerCapture(event.pointerId)
}

function onDividerKeydown(event: KeyboardEvent) {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  const delta = event.key === 'ArrowLeft' ? -32 : 32
  leftWidth.value = clampLeft((leftWidth.value || totalWidth() * 0.68) + delta)
}

function onWindowResize() {
  if (!leftWidth.value) return
  leftWidth.value = clampLeft(leftWidth.value)
}

onMounted(() => {
  welcome()
  initSplit()
  window.addEventListener('resize', onWindowResize)
})

onBeforeUnmount(() => {
  window.clearTimeout(replyTimer)
  clearPlayTimer()
  window.removeEventListener('resize', onWindowResize)
})
</script>

<template>
  <main class="wb-page">
    <div class="wb-topbar">
      <div>
        <p class="eyebrow">AI 解题工作台</p>
        <h1 class="wb-topbar__title" title="右边对话选预置题或直接输入题干；左边自动生成「分步题解 + 解题模型」，立体几何为可旋转的 Three.js 视图。">
          题目交给 Agent，模型同步长出来
        </h1>
      </div>
      <div class="row" style="gap: 6px">
        <span class="tag tag--accent">前端 demo · mock 数据</span>
        <button type="button" class="btn btn--ghost btn--sm" @click="resetChat">清空对话</button>
      </div>
    </div>

    <div ref="shell" class="wb-shell" :class="{ 'wb-shell--dragging': dragging }">
      <!-- 左：Agent 展示区（题解 + 模型） -->
      <section
        class="wb-left"
        :style="leftWidth ? { flex: `0 0 ${leftWidth}px`, width: `${leftWidth}px` } : undefined"
      >
        <header class="wb-left__head">
          <div class="wb-left__titles">
            <p class="tiny muted">当前题目 · {{ current.category }}</p>
            <h2 class="wb-left__title">{{ current.title }}</h2>
            <div class="row" style="gap: 6px">
              <span class="tag">{{ current.category }}</span>
              <span class="tag tag--outline">{{ modelKindLabel }}</span>
              <span class="tag tag--gray">难度 {{ difficultyText }}</span>
            </div>
          </div>
          <div class="wb-left__now">
            <p class="tiny muted">模型高亮</p>
            <p class="wb-left__now-title">{{ stepTitle }}</p>
            <p class="tiny muted">第 {{ activeStep + 1 }} / {{ steps.length }} 步</p>
          </div>
        </header>

        <div class="wb-stem">
          <MathText :text="shownStem" />
          <p v-if="typedStem" class="tiny muted wb-stem__note" :title="`演示环境：模型与题解取自最接近的预置模板「${current.title}」。`">
            演示：按关键词匹配模板
          </p>
        </div>

        <div class="wb-body">
          <section class="card wb-model">
            <div class="wb-model__head">
              <div>
                <h3 class="wb-model__title" :title="current.model.hint || current.capability">解题模型</h3>
              </div>
              <span class="tag tag--gray">{{ hasBuild ? '分步生长' : current.capability.split(' · ')[0] }}</span>
            </div>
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
          </section>

          <section class="card wb-steps">
            <div class="wb-steps__head">
              <h3 class="wb-model__title" title="切换步骤时，左侧图形按 build.reveal 逐个生长；播放可自动走完所有步骤。">
                分步题解
              </h3>
              <div class="row" style="gap: 4px">
                <button type="button" class="btn btn--ghost btn--sm" :disabled="activeStep === 0" @click="goStep(activeStep - 1)">
                  上一步
                </button>
                <button
                  type="button"
                  class="btn btn--soft btn--sm wb-play"
                  :aria-pressed="playing"
                  :disabled="!steps.length"
                  @click="togglePlay"
                >
                  <span class="wb-play__icon" :class="{ 'wb-play__icon--pause': playing }"></span>
                  {{ playing ? '暂停' : '播放' }}
                </button>
                <button
                  type="button"
                  class="btn btn--ghost btn--sm"
                  :disabled="activeStep >= steps.length - 1"
                  @click="goStep(activeStep + 1)"
                >
                  下一步
                </button>
              </div>
            </div>

            <div ref="stepsScroll" class="wb-steps__list">
              <button
                v-for="(step, index) in steps"
                :key="step.title"
                type="button"
                class="wb-step"
                :class="{ 'wb-step--active': activeStep === index }"
                :data-step="index"
                :aria-pressed="activeStep === index"
                @click="goStep(index)"
              >
                <span class="wb-step__idx">{{ index + 1 }}</span>
                <span class="wb-step__main">
                  <span class="wb-step__title">{{ step.title.replace(/^第 \d+ 步：/, '') }}</span>
                  <span v-if="step.body" class="wb-step__body"><MathText :text="step.body" /></span>
                  <span v-if="step.tex" class="wb-step__tex"><MathText :text="`$${step.tex}$`" /></span>
                </span>
              </button>
            </div>

            <div class="wb-steps__answer">
              <span class="tiny muted">答案</span>
              <span class="wb-steps__answer-text"><MathText :text="current.answer" /></span>
            </div>
          </section>
        </div>
      </section>

      <!-- 中间分界线 -->
      <div
        class="wb-divider"
        :class="{ 'wb-divider--active': dragging }"
        role="separator"
        aria-orientation="vertical"
        aria-label="拖动调整左右栏宽度"
        tabindex="0"
        @pointerdown.prevent="onDividerDown"
        @pointermove="onDividerMove"
        @pointerup="onDividerUp"
        @pointercancel="onDividerUp"
        @keydown="onDividerKeydown"
      >
        <span class="wb-divider__grip"></span>
      </div>

      <!-- 右：Agent 对话 -->
      <aside class="wb-right">
        <header class="wb-right__head">
          <div class="row" style="gap: 8px">
            <span class="wb-avatar">AI</span>
            <div>
              <p class="strong small">解题 Agent</p>
              <p class="tiny muted">
                <span class="pulse wb-dot"></span>
                {{ pending ? '正在建模…' : '在线 · mock 推理' }}
              </p>
            </div>
          </div>
          <span class="tag tag--outline">对话</span>
        </header>

        <div ref="chatScroll" class="wb-chat" aria-live="polite">
          <div v-for="message in messages" :key="message.id" class="wb-msg" :class="`wb-msg--${message.role}`">
            <span v-if="message.role === 'agent'" class="wb-avatar wb-avatar--sm">AI</span>
            <div class="wb-msg__bubble">
              <div v-if="message.text" class="wb-msg__text"><MathText :text="message.text" /></div>
              <!-- 分步生长题：对话只列步骤号 + 公式，当前步跟随左侧图形高亮 -->
              <div v-if="message.stepFormulas" class="wb-formulas">
                <button
                  v-for="(formula, index) in message.stepFormulas"
                  :key="formula.label + index"
                  type="button"
                  class="wb-formula"
                  :class="{ 'wb-formula--now': activeStep === index, 'wb-formula--done': activeStep > index }"
                  :aria-current="activeStep === index ? 'step' : undefined"
                  @click="goStep(index)"
                >
                  <span class="wb-formula__idx">{{ index + 1 }}</span>
                  <span class="wb-formula__tex"><MathText :text="`$${formula.tex}$`" /></span>
                </button>
              </div>
              <p v-if="message.demo" class="wb-msg__demo">{{ message.demo }}</p>
              <div class="wb-msg__meta">
                <span>{{ message.time }}</span>
                <span v-for="tag in message.tags" :key="tag" class="wb-msg__tag">{{ tag }}</span>
              </div>
            </div>
          </div>

          <div v-if="pending" class="wb-msg wb-msg--agent">
            <span class="wb-avatar wb-avatar--sm">AI</span>
            <div class="wb-msg__bubble wb-msg__bubble--typing">
              <span class="wb-typing"><i></i><i></i><i></i></span>
              正在建模…
            </div>
          </div>
        </div>

        <div class="wb-presets">
          <p class="tiny muted wb-presets__label">预置题目</p>
          <div class="wb-presets__grid">
            <button
              v-for="question in workbenchQuestions"
              :key="question.id"
              type="button"
              class="wb-preset"
              :disabled="pending"
              @click="selectPreset(question)"
            >
              <span class="wb-preset__cat">{{ question.category }}</span>
              <span class="wb-preset__title">{{ question.title }}</span>
              <span class="wb-preset__meta">{{ question.model.kind === '3d' ? '3D' : '2D' }} · {{ question.steps.length }} 步</span>
            </button>
          </div>
        </div>

        <div class="wb-composer">
          <textarea
            v-model="draft"
            class="wb-composer__input"
            rows="2"
            placeholder="直接输入题目，例如：正方体棱长 2，求截面 A₁BD 的面积"
            @keydown="onComposerKeydown"
          ></textarea>
          <div class="wb-composer__foot">
            <span class="tiny muted">Enter 发送 · Shift + Enter 换行</span>
            <button type="button" class="btn btn--primary btn--sm" :disabled="pending || !draft.trim()" @click="send">
              {{ pending ? '建模中…' : '发送' }}
            </button>
          </div>
        </div>
      </aside>
    </div>
  </main>
</template>

<style scoped>
.wb-page {
  width: 100%;
  max-width: 1560px;
  margin: 0 auto;
  padding: 20px 24px 24px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  flex: 1;
}

.wb-topbar {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.wb-topbar__title {
  font-size: 22px;
  font-weight: 750;
  letter-spacing: -0.01em;
  margin-top: 2px;
}

/* ---------------- 分栏 ---------------- */
.wb-shell {
  display: flex;
  align-items: stretch;
  height: calc(100vh - 202px);
  min-height: 620px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
}

.wb-shell--dragging {
  user-select: none;
  cursor: col-resize;
}

.wb-left {
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1 1 auto;
  min-width: 520px;
  padding: 16px 16px 14px;
  overflow: hidden;
  container-type: inline-size;
}

.wb-left__head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  align-items: flex-start;
}

.wb-left__title {
  font-size: 18px;
  font-weight: 750;
  margin: 2px 0 6px;
}

.wb-left__now {
  text-align: right;
  border-left: 2px solid var(--accent);
  padding-left: 10px;
}

.wb-left__now-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--accent);
}

.wb-stem {
  border: 1px solid var(--line);
  background: linear-gradient(160deg, #ffffff 0%, #f8f9ff 100%);
  border-radius: var(--radius);
  padding: 12px 14px;
  font-size: 14.5px;
  line-height: 1.75;
}

.wb-stem__note {
  margin-top: 6px;
}

.wb-body {
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(250px, 1fr);
  gap: 12px;
  flex: 1;
  min-height: 0;
}

.wb-model {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px;
  min-height: 0;
}

.wb-model__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.wb-model__title {
  font-size: 14.5px;
  font-weight: 750;
}

/* 三维模型撑满剩余高度；二维图居中显示 */
.wb-model > figure {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.wb-steps {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px;
  min-height: 0;
}

.wb-steps__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.wb-steps__list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-right: 4px;
}

/* 播放/暂停：图标为主，文字只占两个字 */
.wb-play {
  gap: 5px;
}

.wb-play__icon {
  width: 0;
  height: 0;
  border-left: 6px solid currentColor;
  border-top: 4px solid transparent;
  border-bottom: 4px solid transparent;
}

.wb-play__icon--pause {
  width: 7px;
  height: 8px;
  border: 0;
  background: linear-gradient(90deg, currentColor 0 35%, transparent 35% 65%, currentColor 65% 100%);
}

/* 对话里的「步骤号 + 公式」列表 */
.wb-formulas {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.wb-formula {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  text-align: left;
  padding: 4px 7px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--ink-2);
  cursor: pointer;
  font-family: inherit;
  transition: background 0.15s ease, border-color 0.15s ease;
}

.wb-formula:hover {
  background: #f7f8ff;
}

.wb-formula__idx {
  flex: 0 0 auto;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: #f2f4f7;
  color: var(--muted);
  font-size: 10px;
  font-weight: 700;
}

.wb-formula--done .wb-formula__idx {
  background: var(--success-soft);
  color: #087443;
}

.wb-formula--now {
  background: var(--brand-soft);
  border-color: #b9c4ff;
}

.wb-formula--now .wb-formula__idx {
  background: var(--brand);
  color: #fff;
}

.wb-formula__tex {
  font-size: 12.5px;
  line-height: 1.5;
}

.wb-step {
  display: flex;
  gap: 10px;
  text-align: left;
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: #fff;
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease, box-shadow 0.15s ease;
  font-family: inherit;
}

.wb-step:hover {
  border-color: #cfd6ff;
  background: #fbfcff;
}

.wb-step--active {
  border-color: #b9c4ff;
  background: var(--brand-soft);
  box-shadow: 0 8px 20px -18px var(--brand);
}

.wb-step__idx {
  flex: 0 0 auto;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: #f2f4f7;
  color: var(--muted);
  font-size: 11.5px;
  font-weight: 700;
}

.wb-step--active .wb-step__idx {
  background: var(--brand);
  color: #fff;
}

.wb-step__main {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.wb-step__title {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--ink);
}

.wb-step__body {
  font-size: 12.5px;
  color: var(--ink-2);
  line-height: 1.7;
}

.wb-step__tex {
  font-size: 12.5px;
  color: var(--brand-deep);
  background: rgba(255, 255, 255, 0.72);
  border-radius: 6px;
  padding: 2px 6px;
  align-self: flex-start;
}

.wb-steps__answer {
  display: flex;
  align-items: baseline;
  gap: 8px;
  border-top: 1px dashed var(--line);
  padding-top: 8px;
}

.wb-steps__answer-text {
  font-size: 13.5px;
  font-weight: 700;
  color: #087443;
}

/* ---------------- 分界线 ---------------- */
.wb-divider {
  flex: 0 0 10px;
  width: 10px;
  cursor: col-resize;
  display: grid;
  place-items: center;
  background: #fbfcff;
  border-left: 1px solid var(--line);
  border-right: 1px solid var(--line);
  touch-action: none;
  transition: background 0.15s ease;
}

.wb-divider:hover,
.wb-divider--active {
  background: var(--brand-soft);
}

.wb-divider__grip {
  width: 4px;
  height: 44px;
  border-radius: 999px;
  background: #d7dbe7;
  transition: background 0.15s ease;
}

.wb-divider:hover .wb-divider__grip,
.wb-divider--active .wb-divider__grip {
  background: var(--brand);
}

.wb-divider:focus-visible {
  outline: 2px solid var(--brand);
  outline-offset: -2px;
}

/* ---------------- 右侧对话 ---------------- */
.wb-right {
  flex: 1 1 auto;
  min-width: 340px;
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: #fff;
}

.wb-right__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--line);
  background: linear-gradient(180deg, #fbfcff, #fff);
}

.wb-avatar {
  width: 30px;
  height: 30px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  background: linear-gradient(140deg, var(--brand), #7b8cff);
  color: #fff;
  font-size: 12px;
  font-weight: 800;
  flex: 0 0 auto;
}

.wb-avatar--sm {
  width: 24px;
  height: 24px;
  border-radius: 8px;
  font-size: 10px;
}

.wb-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--success);
  margin-right: 4px;
}

.wb-chat {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: #fcfcff;
}

.wb-msg {
  display: flex;
  gap: 8px;
  align-items: flex-start;
}

.wb-msg--user {
  flex-direction: row-reverse;
}

.wb-msg__bubble {
  max-width: 86%;
  padding: 10px 12px;
  border-radius: 12px;
  background: #fff;
  border: 1px solid var(--line);
  font-size: 13px;
  line-height: 1.7;
  color: var(--ink-2);
  box-shadow: var(--shadow-sm);
}

.wb-msg--agent .wb-msg__bubble {
  border-top-left-radius: 4px;
}

.wb-msg--user .wb-msg__bubble {
  background: var(--brand);
  border-color: var(--brand);
  color: #fff;
  border-top-right-radius: 4px;
}

.wb-msg--user .wb-msg__meta {
  color: rgba(255, 255, 255, 0.7);
}

.wb-msg__text {
  word-break: break-word;
}

.wb-msg__demo {
  margin-top: 6px;
  font-size: 11.5px;
  color: var(--warn);
  background: var(--warn-soft);
  border-radius: 6px;
  padding: 4px 7px;
  line-height: 1.6;
}

.wb-msg__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  margin-top: 6px;
  font-size: 10.5px;
  color: var(--muted);
}

.wb-msg__tag {
  background: #f2f4f7;
  border-radius: 999px;
  padding: 0 7px;
  color: var(--ink-2);
}

.wb-msg--user .wb-msg__tag {
  background: rgba(255, 255, 255, 0.18);
  color: #fff;
}

.wb-msg__bubble--typing {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--muted);
  font-size: 12.5px;
}

.wb-typing {
  display: inline-flex;
  gap: 3px;
}

.wb-typing i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--brand);
  animation: wb-bounce 1.1s infinite ease-in-out;
}

.wb-typing i:nth-child(2) {
  animation-delay: 0.15s;
}

.wb-typing i:nth-child(3) {
  animation-delay: 0.3s;
}

@keyframes wb-bounce {
  0%,
  100% {
    opacity: 0.3;
    transform: translateY(0);
  }
  50% {
    opacity: 1;
    transform: translateY(-3px);
  }
}

.wb-presets {
  border-top: 1px solid var(--line);
  padding: 10px 14px 4px;
}

.wb-presets__label {
  margin-bottom: 6px;
}

.wb-presets__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}

.wb-preset {
  display: flex;
  flex-direction: column;
  gap: 1px;
  text-align: left;
  padding: 7px 9px;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: #fff;
  cursor: pointer;
  font-family: inherit;
  transition: border-color 0.15s ease, background 0.15s ease;
}

.wb-preset:hover:not(:disabled) {
  border-color: #cfd6ff;
  background: #fbfcff;
}

.wb-preset:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.wb-preset__cat {
  font-size: 10px;
  color: var(--brand);
  font-weight: 700;
  letter-spacing: 0.04em;
}

.wb-preset__title {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--ink);
}

.wb-preset__meta {
  font-size: 10px;
  color: var(--muted);
}

.wb-composer {
  border-top: 1px solid var(--line);
  padding: 10px 14px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.wb-composer__input {
  width: 100%;
  resize: none;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  padding: 9px 11px;
  font-family: inherit;
  font-size: 13px;
  line-height: 1.6;
  color: var(--ink);
  background: #fff;
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.wb-composer__input:focus {
  border-color: #b9c4ff;
  box-shadow: 0 0 0 3px rgba(63, 91, 255, 0.1);
}

.wb-composer__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

/* 左侧面板变窄时，模型与题解上下排布（容器查询，跟随拖拽实时生效） */
@container (max-width: 760px) {
  .wb-body {
    display: flex;
    flex-direction: column;
    overflow-y: auto;
    min-height: 0;
  }
  .wb-body > .wb-model {
    flex: 0 0 auto;
    min-height: 340px;
  }
  .wb-body > .wb-steps {
    flex: 0 0 auto;
  }
  .wb-steps__list {
    max-height: 280px;
  }
}

@media (max-width: 1100px) {
  .wb-shell {
    height: auto;
    min-height: 0;
    flex-direction: column;
  }
  .wb-left {
    min-width: 0;
    width: 100% !important;
    flex: 1 1 auto !important;
    padding: 14px;
  }
  .wb-divider {
    display: none;
  }
  .wb-right {
    min-width: 0;
    width: 100%;
    height: 560px;
    border-top: 1px solid var(--line);
  }
  .wb-body {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(300px, auto) minmax(200px, auto);
  }
  .wb-model {
    min-height: 360px;
  }
  .wb-steps__list {
    max-height: 320px;
  }
}

@media (max-width: 640px) {
  .wb-page {
    padding: 14px 12px 18px;
  }
  .wb-presets__grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .wb-topbar__title {
    font-size: 19px;
  }
}
</style>
