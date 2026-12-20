<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/services/api'
import type { OcrTask, Question, ReviewItem } from '@/services/types'
import MathText from '@/components/MathText.vue'
import { useCatalog } from '@/composables/useCatalog'

const router = useRouter()
const task = ref<OcrTask | null>(null)
const questions = ref<Question[]>([])
const reviews = ref<ReviewItem[]>([])
const { nameOf } = useCatalog()

onMounted(async () => {
  const [latest, questionList, reviewList] = await Promise.all([
    api.getLatestOcrTask(),
    api.getQuestions(),
    api.getReviewItems(),
  ])
  task.value = latest
  questions.value = questionList
  reviews.value = reviewList
})

const pendingReviews = computed(() => reviews.value.filter((item) => !item.mastered))

function openSearch(pointId: string) {
  void router.push(`/search?point=${pointId}`)
}

function openQuestion(questionId: string) {
  void router.push(`/question/${questionId}`)
}

const topPoints = computed(() => {
  const counter = new Map<string, number>()
  questions.value.forEach((item) =>
    item.knowledgePointIds.forEach((id) => counter.set(id, (counter.get(id) ?? 0) + 1)),
  )
  return [...counter.entries()]
    .map(([id, count]) => ({ id, name: nameOf(id), count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
})
</script>

<template>
  <main class="page stack">
    <header class="stack" style="gap: 10px">
      <h1 class="page-title">把纸质作业变成可复习的题</h1>
      <p class="page-subtitle">演示版本：识别结果由 mock 数据提供，不调用真实 OCR 服务。</p>
    </header>

    <section class="grid grid--2 practice-hero">
      <RouterLink to="/practice/ocr" class="launch launch--upload">
        <span class="launch__icon">📷</span>
        <div>
          <h2 class="launch__title">拍照识题</h2>
        </div>
        <span class="launch__cta">开始识别 →</span>
      </RouterLink>

      <RouterLink to="/search" class="launch launch--agent">
        <span class="launch__icon">🤖</span>
        <div>
          <h2 class="launch__title">Agent 搜题 / 出题</h2>
        </div>
        <span class="launch__cta">去搜题 →</span>
      </RouterLink>
    </section>

    <section v-if="task" class="card stack">
      <div class="card-head" style="margin: 0">
        <div>
          <h2 class="section-title">最近一次识别</h2>
          <p class="small muted">{{ task.paperTitle }} · {{ task.createdAt }} · {{ task.fileName }}</p>
        </div>
      </div>

      <div class="row" style="gap: 8px">
        <span class="tag tag--success">已识别 {{ task.summary.total }} 题</span>
        <span class="tag tag--warn">错题 {{ task.summary.wrong }} 题</span>
        <span class="tag tag--gray">知识点 {{ task.summary.knowledgePoints.length }} 个</span>
      </div>

      <div class="ocr-preview">
        <img :src="task.imageUrl" :alt="task.paperTitle" />
        <div class="ocr-preview__list">
          <RouterLink
            v-for="item in task.questions"
            :key="item.id"
            :to="`/question/${item.id}`"
            class="ocr-preview__item"
          >
            <span class="ocr-preview__stem"><MathText :text="item.stem" /></span>
            <span class="tiny muted">置信度 {{ (item.confidence * 100).toFixed(0) }}%</span>
          </RouterLink>
        </div>
      </div>
    </section>

    <section class="split">
      <div class="card stack">
        <div class="card-head" style="margin: 0">
          <h2 class="section-title">知识点专项练习</h2>
        </div>
        <div class="list">
          <div
            v-for="item in topPoints"
            :key="item.id"
            class="list-row list-row--link"
            role="link"
            tabindex="0"
            :aria-label="`${item.name}，去出题`"
            @click="openSearch(item.id)"
            @keydown.enter="openSearch(item.id)"
          >
            <div style="flex: 1; min-width: 0">
              <p class="small strong">{{ item.name }}</p>
              <p class="tiny muted">{{ item.count }} 道题</p>
            </div>
            <span class="tiny muted">去出题 →</span>
          </div>
        </div>
      </div>

      <aside class="card card--soft stack">
        <h2 class="card-title">复习队列</h2>
        <p class="small muted">今日到期 {{ pendingReviews.filter((item) => item.dueAt <= '2026-12-21').length }} 项</p>
        <div class="list">
          <div
            v-for="item in pendingReviews.slice(0, 3)"
            :key="item.id"
            class="list-row list-row--link"
            role="link"
            tabindex="0"
            :aria-label="`${item.knowledgePointName}，查看讲解`"
            @click="openQuestion(item.questionId)"
            @keydown.enter="openQuestion(item.questionId)"
          >
            <div style="flex: 1; min-width: 0">
              <p class="small">{{ item.knowledgePointName }}</p>
              <p class="tiny muted">到期 {{ item.dueAt }}</p>
            </div>
            <span class="tiny muted">查看 →</span>
          </div>
        </div>
      </aside>
    </section>
  </main>
</template>

<style scoped>
.launch {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 24px;
  border-radius: var(--radius-lg);
  border: 1px solid var(--line);
  background: #fff;
  color: var(--ink);
  text-decoration: none;
  min-height: 190px;
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}

.launch:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow);
  text-decoration: none;
}

.launch--upload {
  background: linear-gradient(150deg, #eef1ff, #ffffff 70%);
  border-color: #d9dfff;
}

.launch--agent {
  background: linear-gradient(150deg, #fff3e9, #ffffff 70%);
  border-color: #ffe0c7;
}

.launch__icon {
  font-size: 24px;
}

.launch__title {
  font-size: 19px;
  font-weight: 750;
}

.launch__cta {
  margin-top: auto;
  font-size: 13px;
  font-weight: 700;
  color: var(--brand);
}

.list-row--link {
  color: var(--ink);
  border-radius: 10px;
  padding-left: 8px;
  padding-right: 8px;
  cursor: pointer;
  transition: background 0.15s ease;
}

.list-row--link:hover,
.list-row--link:focus-visible {
  background: #f8f9ff;
  outline: none;
}

.launch--agent .launch__cta {
  color: #b54708;
}

.ocr-preview {
  display: grid;
  grid-template-columns: 200px minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}

.ocr-preview img {
  width: 100%;
  border-radius: 12px;
  border: 1px solid var(--line);
}

.ocr-preview__list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ocr-preview__item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 10px;
  color: var(--ink);
  text-decoration: none;
  font-size: 13px;
}

.ocr-preview__item:hover {
  background: #f8f9ff;
  text-decoration: none;
}

.ocr-preview__stem {
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

@media (max-width: 760px) {
  .ocr-preview {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
