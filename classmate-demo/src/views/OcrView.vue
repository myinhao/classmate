<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { api } from '@/services/api'
import type { OcrStatus, OcrTask } from '@/services/types'
import MathText from '@/components/MathText.vue'
import { useCatalog } from '@/composables/useCatalog'
import { usePageCommands } from '@/core/command/usePageCommands'
import { dispatch } from '@/core/command/registry'
import { useReviewQueue } from '@/core/reviewQueue'
import { notify } from '@/core/ui'

const { nameOf } = useCatalog()
const { enqueue, remove } = useReviewQueue()
const route = useRoute()
const router = useRouter()

const fileInput = ref<HTMLInputElement | null>(null)
const previewUrl = ref<string>('')
const demoTask = ref<OcrTask | null>(null)
const phase = ref<'idle' | 'running' | 'done'>('idle')
const progress = ref(0)
const currentStage = ref<OcrStatus | null>(null)
const task = ref<OcrTask | null>(null)
const stored = ref<Record<string, boolean>>({})
const selected = ref<Record<string, boolean>>({})
const toast = ref('')

onMounted(async () => {
  demoTask.value = await api.getLatestOcrTask()
  // 支持 #/practice/ocr?auto=1 直接演示完整识别流程（方便给同学演示时省略点击）
  if (route.query.auto === '1') start()
})

const stages = computed(() => demoTask.value?.stages ?? [])

const stageState = (key: OcrStatus) => {
  if (phase.value === 'done') return 'done'
  if (currentStage.value === key) return 'active'
  const order = stages.value.map((item) => item.key)
  const currentIndex = currentStage.value ? order.indexOf(currentStage.value) : -1
  return order.indexOf(key) < currentIndex ? 'done' : 'pending'
}

function pickFile() {
  fileInput.value?.click()
}

function onFileChange(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value)
  previewUrl.value = URL.createObjectURL(file)
  toast.value = `已选择照片：${file.name}（演示环境不会真的上传）`
}

async function start() {
  if (phase.value === 'running') return
  phase.value = 'running'
  progress.value = 0
  currentStage.value = stages.value[0]?.key ?? null
  task.value = null
  stored.value = {}
  selected.value = {}
  const result = await api.runOcrTask((stage, value) => {
    currentStage.value = stage
    progress.value = value
  })
  task.value = result
  currentStage.value = 'done'
  progress.value = 100
  phase.value = 'done'
  notify('识别完成：4 题已结构化，勾选后批量入库')
}

const selectedCount = computed(() =>
  task.value ? task.value.questions.filter((item) => selected.value[item.id] && !stored.value[item.id]).length : 0,
)

const allStored = computed(() =>
  Boolean(task.value) && task.value!.questions.every((item) => stored.value[item.id]),
)

function toggleSelect(id: string) {
  selected.value[id] = !selected.value[id]
}

/** 勾选入库：一次写入题库与复习队列，并返回可撤销的快照 */
function commitSelected() {
  const ids = (task.value?.questions ?? [])
    .filter((item) => selected.value[item.id] && !stored.value[item.id])
    .map((item) => item.id)
  return commit(ids)
}

function commitAll() {
  return commit((task.value?.questions ?? []).filter((item) => !stored.value[item.id]).map((item) => item.id))
}

/** 批量入库：有勾选就只入库勾选的，没有勾选就当作「全部入库」 */
function commitBatch() {
  return selectedCount.value ? commitSelected() : commitAll()
}

function commit(ids: string[]) {
  const items = (task.value?.questions ?? []).filter((item) => ids.includes(item.id))
  if (!items.length) {
    notify('没有需要入库的题目', 'warn')
    return
  }
  items.forEach((item) => {
    stored.value[item.id] = true
    selected.value[item.id] = false
  })
  enqueue(
    items.map((item) => ({
      questionId: item.id,
      knowledgePointId: item.knowledgePointIds[0] ?? '',
      knowledgePointName: nameOf(item.knowledgePointIds[0]),
    })),
  )
  toast.value = `已入库 ${items.length} 题，并写入复习队列（可在「复习」页看到）`
  return () => {
    items.forEach((item) => {
      stored.value[item.id] = false
    })
    remove(items.map((item) => item.id))
  }
}

function openQuestion(id: string) {
  void router.push(`/question/${id}`)
}

const statusLabel: Record<string, string> = {
  queued: '排队中',
  uploading: '上传中',
  recognizing: '识别中',
  structuring: '结构化中',
  done: '已完成',
  failed: '失败',
}

usePageCommands(() => [
  {
    id: 'ocr.start',
    title: '开始识别 / 重新识别',
    group: '页面 · 识题',
    utterances: ['开始识别', '重新识别', '识别这张照片'],
    when: () => phase.value !== 'running',
    run: () => {
      void start()
    },
  },
  {
    id: 'ocr.commit',
    title: '批量入库',
    group: '页面 · 识题',
    utterances: ['批量入库', '第 2 题入库'],
    confirm: 'always',
    when: () => phase.value === 'done' && !allStored.value,
    run: (args) => {
      const id = String(args.questionId ?? '')
      if (!id) return commitBatch()
      const hit = task.value?.questions.find((item) => item.id === id)
      if (!hit || stored.value[id]) return
      return commit([id])
    },
  },
  {
    id: 'ocr.commitAll',
    title: '全部入库',
    group: '页面 · 识题',
    utterances: ['全部入库'],
    confirm: 'always',
    when: () => phase.value === 'done' && !allStored.value,
    run: () => commitAll(),
  },
  {
    id: 'ocr.review',
    title: '去复习队列',
    group: '页面 · 识题',
    utterances: ['去复习队列', '看看复习计划'],
    when: () => phase.value === 'done',
    run: () => router.push('/review'),
  },
])
</script>

<template>
  <main class="page page--narrow stack">
    <header class="stack" style="gap: 8px">
      <div class="row small muted">
        <RouterLink to="/practice">刷题</RouterLink>
        <span>/</span>
        <span>拍照识题</span>
      </div>
      <h1 class="page-title">拍照识题</h1>
      <p class="page-subtitle">
        上传作业或试卷照片，经历「OCR 文字识别 → 题目结构化 → 知识点匹配 → 入库 → 复习」的完整流程。
        演示版的识别结果是固定 mock，页面流程与真实后端一致。
      </p>
    </header>

    <div class="ocr-layout">
      <section class="card stack">
        <div class="card-head" style="margin: 0">
          <h2 class="section-title">1. 选择照片</h2>
          <span class="tag tag--gray">支持 JPG / PNG</span>
        </div>

        <button type="button" class="upload" aria-label="拍照或选择作业图片" @click="pickFile">
          <img v-if="previewUrl" :src="previewUrl" alt="待识别作业照片" />
          <img v-else-if="demoTask" :src="demoTask.imageUrl" alt="示例作业照片" />
          <span class="upload__badge">{{ previewUrl ? '已选择你的照片' : '示例作业照片' }}</span>
          <span class="upload__cta">拍照 / 选择图片</span>
        </button>
        <input ref="fileInput" type="file" accept="image/*" hidden @change="onFileChange" />

        <div class="row" style="gap: 10px">
          <button type="button" class="btn btn--primary" :disabled="phase === 'running'" @click="dispatch('ocr.start')">
            {{ phase === 'running' ? '识别中…' : phase === 'done' ? '重新识别' : '开始识别' }}
          </button>
          <span class="tiny muted">{{ previewUrl ? '当前使用你选择的图片' : '当前使用内置示例照片' }}</span>
        </div>

        <p v-if="toast" class="notice">{{ toast }}</p>

        <div v-if="phase !== 'idle'" class="stack" style="gap: 8px">
          <div class="row row--between">
            <span class="small strong">{{ statusLabel[currentStage ?? 'queued'] }}</span>
            <span class="tiny muted">{{ progress }}%</span>
          </div>
          <div class="progress">
            <div class="progress__bar" :style="{ width: `${progress}%` }"></div>
          </div>
        </div>
      </section>

      <aside class="card stack" style="gap: 12px">
        <h2 class="section-title">识别流程</h2>
        <ol class="stages">
          <li v-for="stage in stages" :key="stage.key" class="stage" :class="`stage--${stageState(stage.key)}`">
            <span class="stage__dot">
              <span v-if="stageState(stage.key) === 'done'">✓</span>
              <span v-else-if="stageState(stage.key) === 'active'" class="pulse">●</span>
              <span v-else>○</span>
            </span>
            <span class="stage__body">
              <span class="stage__label">{{ stage.label }}</span>
              <span class="stage__detail">{{ stage.detail }}</span>
            </span>
          </li>
        </ol>
        <div class="notice notice--muted">
          <span>说明</span>
          <span>
            真实接入时：照片经对象存储上传后创建任务，前端轮询或订阅任务状态；
            接口约定见 <code class="mono">src/services/api.ts</code> 的 <code class="mono">runOcrTask</code>。
          </span>
        </div>
      </aside>
    </div>

    <section v-if="phase === 'done' && task" class="stack">
      <div class="card stack">
        <div class="card-head" style="margin: 0">
          <div>
            <h2 class="section-title">2. 识别结果</h2>
            <p class="small muted">{{ task.paperTitle }} · {{ task.createdAt }}</p>
          </div>
          <div class="row" style="gap: 8px">
            <button
              type="button"
              class="btn btn--ghost btn--sm"
              :disabled="allStored"
              @click="dispatch('ocr.commit')"
            >
              {{ selectedCount ? `批量入库（${selectedCount}）` : '全部入库' }}
            </button>
            <RouterLink to="/review" class="btn btn--primary btn--sm">去复习队列</RouterLink>
          </div>
        </div>

        <div class="grid grid--3" style="gap: 10px">
          <div class="metric">
            <span class="metric__value">{{ task.summary.total }}</span>
            <span class="metric__label">识别题目</span>
          </div>
          <div class="metric">
            <span class="metric__value">{{ task.summary.correct }}</span>
            <span class="metric__label">判定正确</span>
          </div>
          <div class="metric">
            <span class="metric__value metric__value--warn">{{ task.summary.wrong }}</span>
            <span class="metric__label">需要订正</span>
          </div>
        </div>

        <div class="row" style="gap: 8px">
          <span class="tiny muted">知识点分布：</span>
          <span v-for="item in task.summary.knowledgePoints" :key="item.id" class="tag tag--gray">
            {{ item.name }} × {{ item.count }}
          </span>
        </div>
      </div>

      <article
        v-for="(item, index) in task.questions"
        :key="item.id"
        class="card question"
        role="link"
        tabindex="0"
        :aria-label="`第 ${index + 1} 题，查看分步讲解`"
        @click="openQuestion(item.id)"
        @keydown.enter="openQuestion(item.id)"
      >
        <div class="row row--between" style="align-items: flex-start">
          <div class="row" style="gap: 8px">
            <span class="question__no">第 {{ index + 1 }} 题</span>
            <span class="tag tag--outline">置信度 {{ (item.confidence * 100).toFixed(0) }}%</span>
          </div>
          <label v-if="!stored[item.id]" class="pick" @click.stop>
            <input type="checkbox" :checked="selected[item.id]" @change="toggleSelect(item.id)" />
            <span>选择</span>
          </label>
          <span v-else class="tag tag--success">已入库</span>
        </div>

        <p class="question__stem"><MathText :text="item.stem" /></p>

        <details class="question__raw" @click.stop>
          <summary @click.stop>OCR 原文</summary>
          <p class="mono">{{ item.rawText }}</p>
        </details>

        <div class="row" style="gap: 6px" @click.stop>
          <span v-for="id in item.knowledgePointIds" :key="id" class="tag">{{ nameOf(id) }}</span>
        </div>

        <p class="question__go">点卡片任意位置查看分步讲解 →</p>
      </article>
    </section>
  </main>
</template>

<style scoped>
.ocr-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 16px;
  align-items: start;
}

.upload {
  position: relative;
  display: block;
  width: 100%;
  border: 1.5px dashed #cdd5f5;
  border-radius: var(--radius);
  background: #fbfcff;
  padding: 12px;
  cursor: pointer;
  transition: border-color 0.18s ease, background 0.18s ease;
  font-family: inherit;
  text-align: left;
}

.upload:hover {
  border-color: var(--brand);
  background: #f7f8ff;
}

.upload:focus-visible {
  outline: 2px solid #b9c4ff;
  outline-offset: 2px;
}

.upload img {
  width: 100%;
  max-height: 420px;
  object-fit: contain;
  border-radius: 10px;
  display: block;
  background: #fff;
}

.upload__badge {
  position: absolute;
  left: 22px;
  top: 22px;
  font-size: 11px;
  color: var(--muted);
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid var(--line);
  border-radius: 999px;
  padding: 3px 10px;
}

.upload__cta {
  position: absolute;
  right: 20px;
  bottom: 20px;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--brand-deep);
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid #d6dcff;
  border-radius: 999px;
  padding: 6px 14px;
}

.stages {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.stage {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  font-size: 13px;
}

.stage__dot {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 11px;
  border: 1px solid var(--line);
  color: var(--muted);
  flex-shrink: 0;
  margin-top: 1px;
}

.stage--active .stage__dot {
  border-color: var(--brand);
  color: var(--brand);
  background: var(--brand-soft);
}

.stage--done .stage__dot {
  border-color: var(--success);
  color: #fff;
  background: var(--success);
}

.stage__body {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.stage__label {
  font-weight: 600;
  color: var(--ink-2);
}

.stage__detail {
  font-size: 11.5px;
  color: var(--muted);
  line-height: 1.5;
}

.stage--pending .stage__label {
  color: var(--muted);
}

.metric {
  background: #fbfcff;
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
}

.metric__value {
  font-size: 24px;
  font-weight: 800;
  color: var(--brand-deep);
}

.metric__value--warn {
  color: #b54708;
}

.metric__label {
  font-size: 11.5px;
  color: var(--muted);
}

.question {
  display: flex;
  flex-direction: column;
  gap: 10px;
  cursor: pointer;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}

.question:hover,
.question:focus-visible {
  border-color: #ccd4ff;
  box-shadow: var(--shadow);
  outline: none;
}

.question__no {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--brand-deep);
}

.question__stem {
  font-size: 14.5px;
  line-height: 1.8;
}

.question__raw summary {
  font-size: 12px;
  color: var(--muted);
  cursor: pointer;
}

.question__raw p {
  margin: 6px 0 0;
  font-size: 12px;
  color: var(--ink-2);
  background: #f7f8fa;
  border-radius: 8px;
  padding: 8px 10px;
  line-height: 1.6;
}

.question__go {
  font-size: 12px;
  font-weight: 600;
  color: var(--brand);
}

.pick {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--muted);
  cursor: pointer;
  flex-shrink: 0;
}

.pick input {
  accent-color: var(--brand);
  cursor: pointer;
}

@media (max-width: 900px) {
  .ocr-layout {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
