<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/services/api'
import type { Question, ReviewItem, StudentProfile } from '@/services/types'
import MathText from '@/components/MathText.vue'
import { usePageCommands } from '@/core/command/usePageCommands'
import { dispatch } from '@/core/command/registry'
import { useReviewQueue } from '@/core/reviewQueue'

const TODAY = '2026-12-21'

const router = useRouter()
const items = ref<ReviewItem[]>([])
const questions = ref<Question[]>([])
const profile = ref<StudentProfile | null>(null)
const toast = ref('')
const { queue } = useReviewQueue()

onMounted(async () => {
  const [reviewList, questionList, me] = await Promise.all([
    api.getReviewItems(),
    api.getQuestions(),
    api.getStudentProfile(),
  ])
  items.value = reviewList
  questions.value = questionList
  profile.value = me
})

/** 队列 = 后端 mock 项 + 本地「入库 / 加入复习」写入的项 */
const allItems = computed(() => [...items.value, ...queue.value])

const questionMap = computed(() => new Map(questions.value.map((item) => [item.id, item])))

const due = computed(() => allItems.value.filter((item) => !item.mastered && item.dueAt <= TODAY))
const later = computed(() => allItems.value.filter((item) => !item.mastered && item.dueAt > TODAY))
const mastered = computed(() => allItems.value.filter((item) => item.mastered))

function addDays(days: number): string {
  const base = new Date(`${TODAY}T00:00:00`)
  base.setDate(base.getDate() + days)
  return base.toISOString().slice(0, 10)
}

async function answer(item: ReviewItem, remembered: boolean) {
  await api.submitReviewResult(item.id, remembered)
  const target = allItems.value.find((entry) => entry.id === item.id)
  if (!target) return
  if (remembered) {
    target.stage += 1
    if (target.stage > 3) {
      target.mastered = true
      toast.value = `「${target.knowledgePointName}」已完成 3 轮复习，标记为已掌握`
    } else {
      target.dueAt = addDays(target.stage === 2 ? 3 : 7)
      toast.value = `已记录：下一次复习安排到 ${target.dueAt}`
    }
  } else {
    target.stage = 1
    target.dueAt = addDays(1)
    toast.value = '已放回队列，明天再复习一次'
  }
}

/** 打分写 SRS 状态：先拍快照，再由右下角「撤销」回退 */
function grade(itemId: string, remembered: boolean) {
  const item = allItems.value.find((entry) => entry.id === itemId) ?? due.value[0]
  if (!item) return
  const before = { stage: item.stage, dueAt: item.dueAt, mastered: item.mastered }
  void answer(item, remembered)
  return () => {
    Object.assign(item, before)
    toast.value = '已撤销上一次复习评分'
  }
}

function openQuestion(questionId: string) {
  void router.push(`/question/${questionId}`)
}

const stageText = (stage: number) => ['', '第 1 轮 · 1 天后', '第 2 轮 · 3 天后', '第 3 轮 · 7 天后'][stage] ?? ''

usePageCommands(() => [
  {
    id: 'review.grade.ok',
    title: '记住了',
    group: '页面 · 复习',
    utterances: ['记住了', '会了', '这题会了'],
    confirm: 'voice',
    when: () => due.value.length > 0,
    run: (args) => grade(String(args.itemId ?? ''), true),
  },
  {
    id: 'review.grade.fail',
    title: '还没掌握',
    group: '页面 · 复习',
    utterances: ['还没掌握', '不会', '再练一次'],
    confirm: 'voice',
    when: () => due.value.length > 0,
    run: (args) => grade(String(args.itemId ?? ''), false),
  },
])
</script>

<template>
  <main class="page stack">
    <header class="stack" style="gap: 10px">
      <h1 class="page-title">错题与间隔重复复习</h1>
      <p class="page-subtitle">演示中所有操作只在前端生效，不会写入后端。</p>
    </header>

    <section v-if="profile" class="grid grid--4">
      <div v-for="stat in profile.stats" :key="stat.label" class="card stat">
        <p class="tiny muted">{{ stat.label }}</p>
        <p class="stat__value">{{ stat.value }}</p>
      </div>
    </section>

    <p v-if="toast" class="notice">{{ toast }}</p>

    <section class="split">
      <div class="stack">
        <div class="card stack">
          <div class="card-head" style="margin: 0">
            <h2 class="section-title">今日待复习</h2>
            <span class="tag tag--warn">{{ due.length }} 项到期</span>
          </div>

          <div v-if="!due.length" class="notice notice--muted">今天没有到期复习。</div>

          <article
            v-for="item in due"
            :key="item.id"
            class="review"
            role="link"
            tabindex="0"
            :aria-label="`${item.knowledgePointName}，点卡片看讲解`"
            @click="openQuestion(item.questionId)"
            @keydown.enter="openQuestion(item.questionId)"
          >
            <div class="row row--between" style="align-items: flex-start">
              <div style="min-width: 0">
                <p class="small strong">{{ item.knowledgePointName }}</p>
                <p class="tiny muted">错于 {{ item.wrongAt }} · {{ stageText(item.stage) }}</p>
              </div>
              <span class="tag tag--gray">第 {{ item.stage }} 轮</span>
            </div>

            <p v-if="questionMap.get(item.questionId)" class="review__stem">
              <MathText :text="questionMap.get(item.questionId)!.stem" />
            </p>

            <div class="row" @click.stop>
              <button
                type="button"
                class="btn btn--soft btn--sm"
                @click="dispatch('review.grade.ok', { itemId: item.id })"
              >
                记住了
              </button>
              <button
                type="button"
                class="btn btn--ghost btn--sm"
                @click="dispatch('review.grade.fail', { itemId: item.id })"
              >
                还没掌握
              </button>
            </div>
          </article>
        </div>

        <div v-if="later.length" class="card stack">
          <h2 class="section-title">后续安排</h2>
          <div class="list">
            <div v-for="item in later" :key="item.id" class="list-row">
              <div style="flex: 1; min-width: 0">
                <p class="small">{{ item.knowledgePointName }}</p>
                <p class="tiny muted">{{ stageText(item.stage) }}</p>
              </div>
              <span class="tag tag--outline">{{ item.dueAt }}</span>
            </div>
          </div>
        </div>
      </div>

      <aside class="stack">
        <div class="card stack">
          <h2 class="card-title">已掌握</h2>
          <div class="list">
            <div v-for="item in mastered" :key="item.id" class="list-row">
              <span class="tag tag--success">✓</span>
              <div style="flex: 1; min-width: 0">
                <p class="small">{{ item.knowledgePointName }}</p>
                <p class="tiny muted">最近复习 {{ item.dueAt }}</p>
              </div>
            </div>
            <p v-if="!mastered.length" class="tiny muted">暂无</p>
          </div>
        </div>
      </aside>
    </section>
  </main>
</template>

<style scoped>
.stat {
  padding: 16px 18px;
}

.stat__value {
  font-size: 22px;
  font-weight: 800;
  color: var(--ink);
  margin: 2px 0;
}

.review {
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  cursor: pointer;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}

.review:hover,
.review:focus-visible {
  border-color: #ccd4ff;
  box-shadow: var(--shadow);
  outline: none;
}

.review__stem {
  font-size: 13.5px;
  color: var(--ink-2);
  line-height: 1.75;
  background: #fbfcff;
  border-radius: 10px;
  padding: 10px 12px;
}
</style>
