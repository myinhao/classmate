<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/services/api'
import type { Lesson, ReviewItem, StudentProfile, Textbook } from '@/services/types'
import { textbookMeta } from '@/mock/textbook'
import { useCatalog } from '@/composables/useCatalog'

const router = useRouter()
const lessons = ref<Lesson[]>([])
const reviews = ref<ReviewItem[]>([])
const profile = ref<StudentProfile | null>(null)
const books = ref<Textbook[]>([])
const { nameOf } = useCatalog()

onMounted(async () => {
  const [lessonList, reviewList, me, bookList] = await Promise.all([
    api.getLessons(),
    api.getReviewItems(),
    api.getStudentProfile(),
    api.getTextbooks(),
  ])
  lessons.value = lessonList
  reviews.value = reviewList.filter((item) => !item.mastered)
  profile.value = me
  books.value = bookList
})

const pointTotal = computed(() =>
  books.value.reduce(
    (sum, book) => sum + book.chapters.reduce((acc, chapter) => acc + chapter.pointCount, 0),
    0,
  ),
)

const flows = [
  { step: '01', title: '看课程', desc: '七至九年级完整知识框架，挑选知识点精讲' },
  { step: '02', title: '拍照识题', desc: '上传作业照片，模拟 OCR 切题并匹配知识点' },
  { step: '03', title: 'Agent 搜题', desc: '按知识点联网搜题，并生成同类变式题' },
  { step: '04', title: '分步讲解', desc: '每一步都写清依据，配合函数图与 Manim 动画' },
  { step: '05', title: '复习巩固', desc: '错题按间隔重复进入复习队列' },
]

function openQuestion(id: string) {
  void router.push(`/question/${id}`)
}
</script>

<template>
  <main class="page stack">
    <section class="hero">
      <div class="hero__content">
        <p class="eyebrow">初中数学 · 深圳地区 · {{ textbookMeta.publisher }}</p>
        <h1 class="hero__title">把一个知识点讲透<br />把一类题刷会</h1>
        <p class="hero__desc">
          classmate 面向初中生的学习与提分工具。当前聚焦初中数学，优先服务深圳地区：课程按本地教材章节组织，
          刷题支持拍照识题与知识点出题，讲解配合函数图像和 Manim 动画。
        </p>
        <div class="row">
          <RouterLink to="/course" class="btn btn--primary btn--lg">从课程开始</RouterLink>
        </div>
        <p class="hero__note">当前为前端演示版本：所有数据为模拟数据，未接入后端、OCR 与题库服务。</p>
      </div>

      <div class="hero__art" aria-hidden="true">
        <svg viewBox="0 0 320 260">
          <defs>
            <linearGradient id="heroLine" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#7b8cff" />
              <stop offset="100%" stop-color="#3f5bff" />
            </linearGradient>
          </defs>
          <g stroke="rgba(255,255,255,0.18)" stroke-width="1">
            <line v-for="i in 7" :key="`v${i}`" :x1="20 + i * 40" y1="20" :x2="20 + i * 40" y2="240" />
            <line v-for="i in 6" :key="`h${i}`" x1="20" :y1="20 + i * 38" x2="300" :y2="20 + i * 38" />
          </g>
          <line x1="20" y1="200" x2="300" y2="200" stroke="rgba(255,255,255,0.5)" stroke-width="1.5" />
          <line x1="60" y1="20" x2="60" y2="240" stroke="rgba(255,255,255,0.5)" stroke-width="1.5" />
          <path d="M60 195 Q 150 195 175 60" fill="none" stroke="url(#heroLine)" stroke-width="3.4" stroke-linecap="round" />
          <path d="M20 150 L 250 60" fill="none" stroke="#ffb37a" stroke-width="2.6" stroke-linecap="round" />
          <circle cx="175" cy="60" r="4.5" fill="#ffb37a" />
          <text x="182" y="52" fill="rgba(255,255,255,0.86)" font-size="12">顶点</text>
          <text x="196" y="150" fill="rgba(255,255,255,0.86)" font-size="12">y = kx + b</text>
          <text x="96" y="228" fill="rgba(255,255,255,0.75)" font-size="12">a² + b² = c²</text>
        </svg>
      </div>
    </section>

    <section class="grid grid--4" v-if="profile">
      <div v-for="stat in profile.stats" :key="stat.label" class="card stat-card">
        <p class="stat-card__label">{{ stat.label }}</p>
        <p class="stat-card__value">{{ stat.value }}</p>
        <p class="stat-card__hint">{{ stat.hint }}</p>
      </div>
    </section>

    <details class="howto card">
      <summary class="howto__summary">
        <span class="section-title">怎么用</span>
        <span class="small muted">沿着 01 → 05 就能走完整个 demo，点这里展开</span>
      </summary>
      <ol class="howto__list">
        <li v-for="flow in flows" :key="flow.step" class="howto__item">
          <span class="howto__step">{{ flow.step }}</span>
          <div>
            <strong>{{ flow.title }}</strong>
            <p class="small muted">{{ flow.desc }}</p>
          </div>
        </li>
      </ol>
    </details>

    <section class="stack">
      <div class="card-head">
        <h2 class="section-title">继续学习</h2>
        <span class="small muted">最近更新的 3 节精讲，完整目录在「课程」</span>
      </div>
      <div class="grid grid--3">
        <RouterLink v-for="lesson in lessons.slice(0, 3)" :key="lesson.id" :to="`/lesson/${lesson.id}`" class="lesson-card">
          <div class="row" style="gap: 6px">
            <span class="tag tag--gray">{{ lesson.grade }}</span>
            <span class="tag tag--outline">{{ lesson.bookTitle }}</span>
          </div>
          <strong class="lesson-card__title">{{ lesson.title }}</strong>
          <span class="small muted">{{ lesson.subtitle }}</span>
          <span class="lesson-card__meta">{{ lesson.chapterTitle }} · {{ lesson.blocks.length }} 个学习模块</span>
        </RouterLink>
      </div>
    </section>

    <section class="split">
      <div class="card stack" style="gap: 14px">
        <div class="card-head" style="margin-bottom: 0">
          <h2 class="section-title">今日复习</h2>
          <span class="small muted">点任意一行看讲解</span>
        </div>
        <div class="list">
          <div
            v-for="item in reviews.slice(0, 3)"
            :key="item.id"
            class="list-row list-row--link"
            role="link"
            tabindex="0"
            :aria-label="`${item.knowledgePointName}，点这一行看讲解`"
            @click="openQuestion(item.questionId)"
            @keydown.enter="openQuestion(item.questionId)"
          >
            <span class="review-dot"></span>
            <div style="flex: 1; min-width: 0">
              <p class="strong small">{{ item.knowledgePointName }}</p>
              <p class="tiny muted">错于 {{ item.wrongAt }} · 第 {{ item.stage }} 轮复习 · 到期 {{ item.dueAt }}</p>
            </div>
            <span class="tiny muted">看讲解 →</span>
          </div>
        </div>
      </div>

      <aside class="card card--soft stack" style="gap: 12px">
        <h3 class="card-title">教材版本</h3>
        <p class="small">
          <strong>{{ textbookMeta.publisher }}</strong><br />
          {{ textbookMeta.edition }}<br />
          适用地区：{{ textbookMeta.region }}
        </p>
        <p class="tiny muted">{{ textbookMeta.note }}</p>
        <div class="row" style="gap: 6px">
          <span class="tag tag--gray">已收录 {{ books.length }} 册</span>
          <span class="tag tag--gray">{{ pointTotal }} 个知识点</span>
        </div>
        <p class="tiny muted">目录数据位于 <code class="mono">{{ textbookMeta.sourceFile }}</code>，可与版本切换。</p>
      </aside>
    </section>

    <section v-if="profile" class="card card--soft profile-strip">
      <div>
        <p class="strong">{{ profile.name }} · {{ profile.school }}</p>
        <p class="small muted">{{ profile.grade }} · 本周已完成 {{ profile.weeklyDone }} / {{ profile.weeklyGoal }} 节精讲</p>
      </div>
      <div class="profile-strip__bar">
        <div class="progress">
          <div class="progress__bar" :style="{ width: `${(profile.weeklyDone / profile.weeklyGoal) * 100}%` }"></div>
        </div>
        <span class="tiny muted">连续打卡 {{ profile.streakDays }} 天</span>
      </div>
      <p class="tiny muted">演示账号 · 数据全部为 mock</p>
    </section>
  </main>
</template>

<style scoped>
.hero {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 0.65fr);
  gap: 24px;
  align-items: center;
  padding: 40px;
  border-radius: 28px;
  color: #fff;
  background:
    radial-gradient(900px 420px at 88% -10%, rgba(255, 138, 61, 0.35), transparent 60%),
    linear-gradient(135deg, #101a4d 0%, #2a3ba8 52%, #3f5bff 100%);
  box-shadow: 0 30px 60px -40px rgba(28, 44, 148, 0.85);
  overflow: hidden;
}

.hero__content {
  display: flex;
  flex-direction: column;
  gap: 16px;
  position: relative;
  z-index: 1;
}

.hero .eyebrow {
  color: #c7d2ff;
}

.hero__title {
  font-size: 40px;
  line-height: 1.22;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.hero__desc {
  color: rgba(255, 255, 255, 0.82);
  font-size: 15px;
  max-width: 620px;
}

.hero .btn {
  background: #fff;
  color: var(--brand-deep);
  border-color: transparent;
}

.hero .btn--primary {
  background: var(--accent);
  color: #fff;
}

.hero .btn--primary:hover {
  background: #ff7a2f;
}

.hero__note {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
}

.hero__art {
  position: relative;
  z-index: 0;
}

.hero__art svg {
  width: 100%;
  height: auto;
}

.howto {
  padding: 0;
  overflow: hidden;
}

.howto__summary {
  display: flex;
  align-items: baseline;
  gap: 10px;
  flex-wrap: wrap;
  padding: 16px 20px;
  cursor: pointer;
  list-style: none;
}

.howto__summary::-webkit-details-marker {
  display: none;
}

.howto__summary::after {
  content: '⌄';
  margin-left: auto;
  color: var(--muted);
  transition: transform 0.18s ease;
}

.howto[open] .howto__summary::after {
  transform: rotate(180deg);
}

.howto__list {
  list-style: none;
  margin: 0;
  padding: 0 20px 18px;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
}

.howto__item {
  display: flex;
  gap: 8px;
  align-items: flex-start;
  padding: 12px 14px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: #fbfcff;
}

.howto__item strong {
  font-size: 13.5px;
}

.howto__step {
  font-family: var(--mono);
  font-size: 12px;
  color: var(--brand);
  font-weight: 700;
  flex-shrink: 0;
}

.list-row--link {
  color: var(--ink);
  text-decoration: none;
  border-radius: 10px;
  padding-left: 8px;
  padding-right: 8px;
  cursor: pointer;
  transition: background 0.15s ease;
}

.list-row--link:hover,
.list-row--link:focus-visible {
  background: #f8f9ff;
  text-decoration: none;
  outline: none;
}

.stat-card {
  padding: 18px 20px;
}

.stat-card__label {
  font-size: 12.5px;
  color: var(--muted);
}

.stat-card__value {
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -0.02em;
  margin-top: 4px;
}

.stat-card__hint {
  font-size: 11.5px;
  color: var(--muted);
  margin-top: 2px;
}

.lesson-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 18px;
  background: #fff;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  color: var(--ink);
  text-decoration: none;
  transition: transform 0.18s ease, box-shadow 0.18s ease;
}

.lesson-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow);
  text-decoration: none;
}

.lesson-card__title {
  font-size: 15.5px;
}

.lesson-card__meta {
  font-size: 11.5px;
  color: var(--muted);
  border-top: 1px dashed var(--line);
  padding-top: 8px;
  margin-top: 2px;
}

.review-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--accent);
  flex-shrink: 0;
}

.profile-strip {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr) auto;
  gap: 20px;
  align-items: center;
}

.profile-strip__bar {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

@media (max-width: 1000px) {
  .howto__list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .hero {
    grid-template-columns: minmax(0, 1fr);
    padding: 30px;
  }
  .hero__art {
    display: none;
  }
  .profile-strip {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 640px) {
  .hero__title {
    font-size: 30px;
  }
  .howto__list {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
