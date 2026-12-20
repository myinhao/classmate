<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '@/services/api'
import type { Question } from '@/services/types'
import MathText from '@/components/MathText.vue'
import { useCatalog } from '@/composables/useCatalog'
import { usePageCommands } from '@/core/command/usePageCommands'
import { dispatch } from '@/core/command/registry'
import { useReviewQueue } from '@/core/reviewQueue'
import { notify } from '@/core/ui'

const route = useRoute()
const question = ref<Question | null>(null)
const related = ref<Question[]>([])
const visibleSteps = ref(0)
const showAnswer = ref(false)
const added = ref(false)
const { findPoint, nameOf } = useCatalog()
const { queue, enqueue, remove } = useReviewQueue()

async function load(id: string) {
  question.value = (await api.getQuestion(id)) ?? null
  visibleSteps.value = 0
  showAnswer.value = false
  added.value = queue.value.some((item) => item.questionId === id)
  if (question.value) {
    const all = await api.getQuestions(question.value.knowledgePointIds[0])
    related.value = all.filter((item) => item.id !== question.value?.id).slice(0, 3)
  }
}

onMounted(() => load(String(route.params.id)))
watch(
  () => route.params.id,
  (id) => {
    if (id) load(String(id))
  },
)

const point = computed(() =>
  question.value ? findPoint(question.value.knowledgePointIds[0]) : undefined,
)

const steps = computed(() => question.value?.steps ?? [])
const allShown = computed(() => visibleSteps.value >= steps.value.length)

function nextStep() {
  if (!allShown.value) visibleSteps.value += 1
  if (allShown.value) showAnswer.value = true
}

function showAll() {
  visibleSteps.value = steps.value.length
  showAnswer.value = true
}

function reset() {
  visibleSteps.value = 0
  showAnswer.value = false
}

/** 写入本地复习队列，返回撤销函数 */
function addToReview() {
  const current = question.value
  if (!current || added.value) return
  const pointName = point.value?.name ?? nameOf(current.knowledgePointIds[0])
  enqueue([
    {
      questionId: current.id,
      knowledgePointId: current.knowledgePointIds[0] ?? '',
      knowledgePointName: pointName,
    },
  ])
  added.value = true
  notify(`已加入复习队列：${pointName}`)
  return () => {
    remove([current.id])
    added.value = false
  }
}

/** 步骤推进都要能撤销：先记快照，再由右下角「撤销」回退 */
function snapshot() {
  return { steps: visibleSteps.value, answer: showAnswer.value }
}

function nextStepWithUndo() {
  const before = snapshot()
  nextStep()
  return () => {
    visibleSteps.value = before.steps
    showAnswer.value = before.answer
  }
}

function showAllWithUndo() {
  const before = snapshot()
  showAll()
  return () => {
    visibleSteps.value = before.steps
    showAnswer.value = before.answer
  }
}

function resetWithUndo() {
  const before = snapshot()
  reset()
  return () => {
    visibleSteps.value = before.steps
    showAnswer.value = before.answer
  }
}

usePageCommands(() => [
  {
    id: 'quiz.step.next',
    title: '下一步',
    group: '页面 · 讲解',
    utterances: ['下一步', '继续', '接下来'],
    when: () => !allShown.value,
    run: () => nextStepWithUndo(),
  },
  {
    id: 'quiz.step.all',
    title: '展开全部步骤',
    group: '页面 · 讲解',
    utterances: ['展开全部', '直接看步骤'],
    when: () => visibleSteps.value < steps.value.length,
    run: () => showAllWithUndo(),
  },
  {
    id: 'quiz.step.reset',
    title: '重新隐藏步骤',
    group: '页面 · 讲解',
    utterances: ['重新隐藏', '回到开头'],
    when: () => visibleSteps.value > 0,
    run: () => resetWithUndo(),
  },
  {
    id: 'review.enqueue',
    title: '加入错题 / 复习队列',
    group: '页面 · 讲解',
    utterances: ['加入复习', '这题记下来'],
    confirm: 'always',
    when: () => Boolean(showAnswer.value) && !added.value,
    run: () => addToReview(),
  },
])

const difficultyText = computed(() => (question.value ? ['', '基础', '中档', '压轴'][question.value.difficulty] : ''))
</script>

<template>
  <main class="page page--narrow stack">
    <p v-if="!question" class="muted">题目加载中…</p>

    <template v-else>
      <header class="stack" style="gap: 8px">
        <div class="row small muted">
          <RouterLink to="/practice">刷题</RouterLink>
          <span>/</span>
          <span>题目讲解</span>
        </div>
        <div class="row" style="gap: 8px">
          <span class="tag tag--gray">{{ question.source }}</span>
          <span class="tag tag--outline">难度 {{ difficultyText }}</span>
          <span v-if="question.origin" class="tiny muted">{{ question.origin }}</span>
        </div>
      </header>

      <div class="split">
        <div class="stack">
          <section class="card stack">
            <h1 class="question__stem"><MathText :text="question.stem" /></h1>

            <ul v-if="question.options" class="options">
              <li v-for="option in question.options" :key="option.key">
                <span class="options__key">{{ option.key }}</span>
                <MathText :text="option.text" />
              </li>
            </ul>

            <div class="row" style="gap: 6px">
              <span v-for="id in question.knowledgePointIds" :key="id" class="tag">{{ nameOf(id) }}</span>
            </div>

            <div class="row">
              <button
                type="button"
                class="btn btn--primary btn--sm"
                :disabled="allShown"
                @click="dispatch('quiz.step.next')"
              >
                {{ visibleSteps === 0 ? '开始分步讲解' : allShown ? '讲解已完成' : '显示下一步' }}
              </button>
              <button
                type="button"
                class="btn btn--ghost btn--sm"
                :disabled="allShown"
                @click="dispatch('quiz.step.all')"
              >
                展开全部步骤
              </button>
              <span class="tiny muted">「重新隐藏」已交给右下角的撤销</span>
            </div>

            <div class="progress">
              <div class="progress__bar" :style="{ width: `${(visibleSteps / Math.max(steps.length, 1)) * 100}%` }"></div>
            </div>
          </section>

          <section v-for="(step, index) in steps.slice(0, visibleSteps)" :key="step.title" class="card step">
            <p class="step__kicker">第 {{ index + 1 }} 步</p>
            <h2 class="step__title">{{ step.title.replace(/^第 \d+ 步：/, '') }}</h2>
            <p class="step__text"><MathText :text="step.body" /></p>
            <div v-if="step.tex" class="step__tex">
              <MathText :text="`$${step.tex}$`" display />
            </div>
          </section>

          <p v-if="!visibleSteps" class="notice notice--muted">
            建议先自己动笔做一遍，再点击「开始分步讲解」逐步核对思路。
          </p>

          <section v-if="showAnswer" class="card answer-card">
            <p class="answer-card__label">标准答案</p>
            <p class="answer-card__body"><MathText :text="question.answer" /></p>
            <div class="row" style="margin-top: 10px">
              <button
                type="button"
                class="btn btn--soft btn--sm"
                :disabled="added"
                @click="dispatch('review.enqueue')"
              >
                {{ added ? '已加入复习队列' : '加入错题 / 复习队列' }}
              </button>
            </div>
            <p v-if="added" class="tiny muted" style="margin-top: 6px">
              已写入本地复习队列，可在「复习」页看到；误点用右下角撤销回退。
            </p>
          </section>
        </div>

        <aside class="stack q-aside">
          <div v-if="point" class="card stack" style="gap: 8px">
            <p class="tiny muted">对应知识点</p>
            <p class="strong small">{{ point.name }}</p>
            <p class="tiny muted">{{ point.sectionTitle }} · {{ point.chapterTitle }}</p>
            <div class="row" style="gap: 6px">
              <span class="tag tag--gray">{{ point.weight }}</span>
              <span class="tag tag--outline">{{ point.difficulty === 1 ? '基础' : point.difficulty === 2 ? '中档' : '压轴' }}</span>
            </div>
            <RouterLink
              v-if="point.lessonId"
              :to="`/lesson/${point.lessonId}`"
              class="btn btn--soft btn--sm"
            >
              回到精讲课程
            </RouterLink>
            <RouterLink v-else to="/course" class="small">查看教材目录 →</RouterLink>
          </div>

          <div class="card stack" style="gap: 8px">
            <p class="tiny muted">同类题</p>
            <RouterLink v-for="item in related" :key="item.id" :to="`/question/${item.id}`" class="related">
              <span class="related__stem"><MathText :text="item.stem" /></span>
            </RouterLink>
            <p v-if="!related.length" class="tiny muted">暂无同类题。</p>
          </div>

          <div class="card card--soft">
            <p class="tiny muted">讲解结构说明</p>
            <p class="small">
              每一步包含「思路标题 + 文字依据 + 公式」，由后端题目数据中的
              <code class="mono">steps</code> 字段驱动，前端按顺序逐步展示。
            </p>
          </div>
        </aside>
      </div>
    </template>
  </main>
</template>

<style scoped>
.question__stem {
  font-size: 19px;
  font-weight: 700;
  line-height: 1.7;
}

.options {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 8px 16px;
}

.options li {
  display: flex;
  gap: 8px;
  align-items: baseline;
  font-size: 14.5px;
}

.options__key {
  font-weight: 800;
  color: var(--brand-deep);
}

.step {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.step__kicker {
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: var(--brand);
}

.step__title {
  font-size: 16px;
  font-weight: 750;
}

.step__text {
  font-size: 14.5px;
  color: var(--ink-2);
  line-height: 1.85;
}

.step__tex {
  background: #f7f8fd;
  border-radius: 10px;
  padding: 10px 14px;
}

.answer-card {
  background: var(--success-soft);
  border-color: #c6f0d8;
}

.answer-card__label {
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  color: #087443;
}

.answer-card__body {
  font-size: 15px;
  color: #087443;
  margin-top: 4px;
}

.related {
  display: block;
  padding: 8px 10px;
  border: 1px solid var(--line);
  border-radius: 8px;
  color: var(--ink-2);
  font-size: 12.5px;
  text-decoration: none;
}

.related:hover {
  background: #f8f9ff;
  text-decoration: none;
}

.related__stem {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.q-aside {
  position: sticky;
  top: 84px;
}

@media (max-width: 960px) {
  .q-aside {
    position: static;
  }
}
</style>
