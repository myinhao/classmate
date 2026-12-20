<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '@/services/api'
import type { AgentSearchTask, KnowledgePoint } from '@/services/types'
import QuestionCard from '@/components/QuestionCard.vue'
import { useCatalog } from '@/composables/useCatalog'
import { usePageCommands } from '@/core/command/usePageCommands'
import { dispatch } from '@/core/command/registry'

const route = useRoute()
const { points, findPoint } = useCatalog()

const query = ref('一次函数图象平移 与 待定系数法')
const pointKeyword = ref('一次函数的图象与性质')
const selectedPointId = ref('')
const showSuggest = ref(false)
const running = ref(false)
const visibleSteps = ref(0)
const task = ref<AgentSearchTask | null>(null)

const presets = ['一次函数图象平移', '相似三角形面积比', '垂径定理与弦长']

const suggestions = computed<KnowledgePoint[]>(() => {
  const kw = pointKeyword.value.trim()
  if (!kw) return []
  return points.value
    .filter((item) => item.name.includes(kw) || item.sectionTitle.includes(kw))
    .slice(0, 8)
})

function pickPoint(item: KnowledgePoint) {
  selectedPointId.value = item.id
  pointKeyword.value = item.name
  showSuggest.value = false
}

onMounted(() => {
  const fromQuery = String(route.query.point ?? '')
  if (fromQuery) {
    const hit = findPoint(fromQuery)
    if (hit) {
      selectedPointId.value = hit.id
      pointKeyword.value = hit.name
      query.value = `${hit.name} 同类题`
    }
  } else if (!selectedPointId.value && points.value.length) {
    const fallback = points.value.find((item) => item.name === '一次函数的图象与性质')
    if (fallback) selectedPointId.value = fallback.id
  }
  window.setTimeout(maybeAutoRun, 300)
})

watch(points, (list) => {
  if (!selectedPointId.value && list.length) {
    selectedPointId.value = list.find((item) => item.name === '一次函数的图象与性质')?.id ?? list[0].id
  }
  window.setTimeout(maybeAutoRun, 100)
})

const canRun = computed(() => Boolean(selectedPointId.value) && Boolean(query.value.trim()) && !running.value)

const autoStarted = ref(false)

/** 进入页面后自动跑一次，方便直接看到完整结果 */
function maybeAutoRun() {
  if (autoStarted.value || !selectedPointId.value) return
  autoStarted.value = true
  window.setTimeout(() => {
    if (!task.value && !running.value) void run()
  }, 400)
}

async function run() {
  if (!canRun.value) return
  running.value = true
  visibleSteps.value = 0
  task.value = null
  const result = await api.runAgentSearch(query.value, selectedPointId.value, (index) => {
    visibleSteps.value = index
  })
  task.value = result
  visibleSteps.value = result.trace.length
  running.value = false
}

const selectedPoint = computed(() => findPoint(selectedPointId.value))
const totalDuration = computed(() =>
  task.value ? (task.value.trace.reduce((sum, step) => sum + step.duration, 0) / 1000).toFixed(1) : '0',
)

function usePreset(preset: string) {
  query.value = preset
}

usePageCommands(() => [
  {
    id: 'search.run',
    title: '重新检索并出题',
    group: '页面 · 搜题',
    utterances: ['重新搜', '再检索一次', '出三道相似三角形的题'],
    when: () => canRun.value,
    run: () => {
      void run()
    },
  },
  {
    id: 'search.preset',
    title: '用示例需求',
    group: '页面 · 搜题',
    utterances: ['用第一个示例', '用第二个示例'],
    run: (args) => {
      const index = Number(args.index ?? -1)
      if (index >= 0 && index < presets.length) query.value = presets[index]
    },
  },
])
</script>

<template>
  <main class="page stack">
    <header class="stack" style="gap: 10px">
      <p class="eyebrow">刷题管理 / Agent 能力</p>
      <h1 class="page-title">按知识点搜题与出题</h1>
      <p class="page-subtitle">
        选定教材知识点后，Agent 会拆解检索意图、联网搜集同类题、去重分层，再生成变式题与分步解析。
        演示版不真正联网：检索轨迹、题源与生成结果均为 mock。
      </p>
    </header>

    <div class="search-layout">
      <section class="card stack">
        <label class="field">
          <span class="field__label">目标知识点</span>
          <div class="combo">
            <input
              v-model="pointKeyword"
              type="text"
              placeholder="输入知识点，如「相似」"
              @focus="showSuggest = true"
              @input="showSuggest = true; selectedPointId = ''"
            />
            <div v-if="showSuggest && suggestions.length" class="combo__list">
              <button
                v-for="item in suggestions"
                :key="item.id"
                type="button"
                class="combo__item"
                @click="pickPoint(item)"
              >
                <span>{{ item.name }}</span>
                <span class="tiny muted">{{ item.sectionTitle }}</span>
              </button>
            </div>
          </div>
          <span v-if="selectedPoint" class="tiny muted">
            已选：{{ selectedPoint.name }} · {{ selectedPoint.sectionTitle }} ·
            {{ selectedPoint.weight }}
          </span>
          <span v-else class="tiny" style="color: var(--danger)">请从下拉列表中选择一个知识点</span>
        </label>

        <label class="field">
          <span class="field__label">检索需求（可写多个关键词）</span>
          <textarea v-model="query" rows="3" placeholder="例如：一次函数图象平移、待定系数法、深圳中考真题"></textarea>
        </label>

        <div class="row" style="gap: 6px">
          <span class="tiny muted">试试：</span>
          <button v-for="preset in presets" :key="preset" type="button" class="chip" @click="usePreset(preset)">
            {{ preset }}
          </button>
        </div>

        <div class="row">
          <button type="button" class="btn btn--primary" :disabled="!canRun" @click="dispatch('search.run')">
            {{ running ? 'Agent 正在检索…' : '重新检索并出题' }}
          </button>
          <span v-if="running" class="tiny muted">正在联网检索与生成，请稍候…</span>
        </div>

        <div class="notice notice--muted">
          <span>接口</span>
          <span>
            真实实现为 <code class="mono">POST /agent/search</code>，返回 <code class="mono">trace</code> 与
            <code class="mono">results / generated</code>，前端只负责按轨迹回放。
          </span>
        </div>
      </section>

      <aside class="card stack">
        <div class="card-head" style="margin: 0">
          <h2 class="section-title">Agent 轨迹</h2>
          <span v-if="task" class="tag tag--gray">耗时 {{ totalDuration }}s</span>
        </div>

        <p v-if="!task && !running" class="small muted">点击左侧按钮后，这里会显示 Agent 的思考与检索过程。</p>

        <ol v-if="task" class="trace">
          <li v-for="(step, index) in task.trace.slice(0, visibleSteps)" :key="step.label" class="trace__item">
            <span class="trace__dot">{{ index + 1 }}</span>
            <div class="trace__body">
              <p class="trace__label">
                {{ step.label }}
                <span class="tiny muted">{{ (step.duration / 1000).toFixed(1) }}s</span>
              </p>
              <p class="trace__detail">{{ step.detail }}</p>
              <div v-if="step.sources" class="trace__sources">
                <a
                  v-for="source in step.sources"
                  :key="source.url"
                  :href="source.url"
                  target="_blank"
                  rel="noreferrer"
                  class="trace__source"
                >
                  🔗 {{ source.title }}
                </a>
                <span class="tiny muted">（演示：链接指向平台首页，未抓取具体试卷）</span>
              </div>
            </div>
          </li>
        </ol>

        <p v-if="running" class="small muted">
          <span class="pulse">●</span>
          Agent 正在处理第 {{ Math.min(visibleSteps + 1, 4) }} 步…
        </p>
      </aside>
    </div>

    <section v-if="task" class="stack">
      <div class="card-head" style="margin: 0">
        <h2 class="section-title">检索结果 · {{ task.results.length }} 道</h2>
        <span class="tag tag--gray">来源：本地题库 + 联网检索（mock）</span>
      </div>
      <div class="stack" style="gap: 12px">
        <QuestionCard v-for="item in task.results" :key="item.id" :question="item" />
      </div>
    </section>

    <section v-if="task && task.generated.length" class="stack">
      <div class="card-head" style="margin: 0">
        <h2 class="section-title">Agent 生成变式 · {{ task.generated.length }} 道</h2>
        <span class="tag tag--accent">由模型生成，需人工校验</span>
      </div>
      <div class="stack" style="gap: 12px">
        <QuestionCard v-for="item in task.generated" :key="item.id" :question="item" />
      </div>
    </section>
  </main>
</template>

<style scoped>
.search-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
  gap: 16px;
  align-items: start;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field__label {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--ink-2);
}

.field input,
.field textarea {
  width: 100%;
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 10px 14px;
  font-size: 13.5px;
  font-family: inherit;
  outline: none;
  background: #fbfcff;
  color: var(--ink);
  resize: vertical;
}

.field input:focus,
.field textarea:focus {
  border-color: #b9c4ff;
  background: #fff;
}

.combo {
  position: relative;
}

.combo__list {
  position: absolute;
  z-index: 5;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 12px;
  box-shadow: var(--shadow);
  max-height: 260px;
  overflow-y: auto;
  padding: 4px;
}

.combo__item {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  text-align: left;
  border: none;
  background: none;
  padding: 8px 10px;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
  color: var(--ink);
}

.combo__item:hover {
  background: var(--brand-soft);
}

.chip {
  border: 1px solid var(--line);
  background: #fff;
  color: var(--ink-2);
  border-radius: 999px;
  padding: 4px 11px;
  font-size: 12px;
  cursor: pointer;
}

.chip:hover {
  border-color: var(--brand);
  color: var(--brand);
}

.trace {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.trace__item {
  display: flex;
  gap: 10px;
}

.trace__dot {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--brand-soft);
  color: var(--brand-deep);
  font-size: 11.5px;
  font-weight: 700;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.trace__body {
  min-width: 0;
}

.trace__label {
  font-size: 13px;
  font-weight: 700;
  display: flex;
  gap: 8px;
  align-items: baseline;
}

.trace__detail {
  font-size: 12.5px;
  color: var(--muted);
  line-height: 1.6;
  margin-top: 2px;
}

.trace__sources {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 6px;
}

.trace__source {
  font-size: 12px;
  color: var(--brand);
}

@media (max-width: 900px) {
  .search-layout {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
