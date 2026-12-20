<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { api } from '@/services/api'
import type { Lesson, Textbook } from '@/services/types'
import { gradeOrder, textbookMeta } from '@/mock/textbook'

const books = ref<Textbook[]>([])
const lessons = ref<Lesson[]>([])
const grade = ref<'七年级' | '八年级' | '九年级'>('八年级')
const term = ref<'上册' | '下册'>('上册')
const keyword = ref('')
const expanded = ref<Record<string, boolean>>({})

onMounted(async () => {
  const [bookList, lessonList] = await Promise.all([api.getTextbooks(), api.getLessons()])
  books.value = bookList
  lessons.value = lessonList
})

const terms = computed(() => books.value.filter((book) => book.grade === grade.value))

const currentBook = computed(() => terms.value.find((book) => book.term === term.value) ?? terms.value[0])

const lessonByPoint = computed(() => {
  const map = new Map<string, Lesson>()
  lessons.value.forEach((lesson) => map.set(lesson.knowledgePointId, lesson))
  return map
})

/** 关键词搜索：跨全部册次搜索知识点 */
const searchResults = computed(() => {
  const kw = keyword.value.trim()
  if (!kw) return []
  return books.value.flatMap((book) =>
    book.chapters.flatMap((chapter) =>
      chapter.sections.flatMap((section) =>
        section.points
          .filter(
            (pointItem) =>
              pointItem.name.includes(kw) ||
              pointItem.sectionTitle.includes(kw) ||
              pointItem.tags.some((tag) => tag.includes(kw)),
          )
          .map((pointItem) => ({ point: pointItem, book, chapter })),
      ),
    ),
  )
})

const totalPoints = computed(() =>
  books.value.reduce((sum, book) => sum + book.chapters.reduce((acc, chapter) => acc + chapter.pointCount, 0), 0),
)

function toggle(chapterId: string) {
  expanded.value[chapterId] = !expanded.value[chapterId]
}

function isOpen(chapterId: string, index: number) {
  if (expanded.value[chapterId] !== undefined) return expanded.value[chapterId]
  return index === 0
}

function switchGrade(next: '七年级' | '八年级' | '九年级') {
  grade.value = next
  const hasTerm = books.value.some((book) => book.grade === next && book.term === term.value)
  if (!hasTerm) term.value = '上册'
}

function lessonOf(pointId: string) {
  return lessonByPoint.value.get(pointId)
}

const difficultyLabel = ['', '基础', '中档', '压轴']
</script>

<template>
  <main class="page stack">
    <header class="stack" style="gap: 10px">
      <p class="eyebrow">学习 / 知识管理</p>
      <h1 class="page-title">初中数学课程目录</h1>
      <p class="page-subtitle">
        按 {{ textbookMeta.publisher }} 六册章节整理，共 {{ books.length }} 册、{{ totalPoints }} 个知识点。
        带「精讲」标记的知识点已做成可交互课程页，其余知识点保留在目录中，便于后续补齐。
      </p>
      <div class="row">
        <span class="tag tag--accent">教材版本：{{ textbookMeta.publisher }}</span>
        <span class="tag tag--gray">地区：{{ textbookMeta.region }}</span>
        <span class="tag tag--outline">{{ textbookMeta.edition }}</span>
      </div>
    </header>

    <div class="toolbar card">
      <div class="row" style="gap: 8px">
        <button
          v-for="item in gradeOrder"
          :key="item"
          type="button"
          class="tab"
          :class="{ 'tab--active': grade === item }"
          @click="switchGrade(item)"
        >
          {{ item }}
        </button>
      </div>
      <div class="row" style="gap: 8px">
        <button
          v-for="item in (['上册', '下册'] as const)"
          :key="item"
          type="button"
          class="tab tab--sm"
          :class="{ 'tab--active': term === item }"
          @click="term = item"
        >
          {{ item }}
        </button>
      </div>
      <div class="toolbar__search">
        <input v-model="keyword" type="search" placeholder="搜索知识点，如「相似」「一次函数」" />
      </div>
    </div>

    <div v-if="keyword.trim()" class="stack">
      <p class="small muted">共找到 {{ searchResults.length }} 个知识点</p>
      <div class="card stack" style="gap: 0">
        <RouterLink
          v-for="item in searchResults"
          :key="item.point.id"
          :to="lessonOf(item.point.id) ? `/lesson/${lessonOf(item.point.id)?.id}` : '/course'"
          class="point-row point-row--link"
        >
          <div style="min-width: 0">
            <p class="strong small">{{ item.point.name }}</p>
            <p class="tiny muted">
              {{ item.book.grade }}{{ item.book.term }} · {{ item.chapter.title }} · {{ item.point.sectionTitle }}
            </p>
          </div>
          <span v-if="lessonOf(item.point.id)" class="tag tag--success">精讲</span>
          <span v-else class="tag tag--gray">暂无精讲</span>
        </RouterLink>
        <p v-if="!searchResults.length" class="small muted" style="padding: 16px 0">没有匹配的知识点，换个关键词试试。</p>
      </div>
    </div>

    <div v-else class="split">
      <section class="stack" style="gap: 14px">
        <div v-if="currentBook" class="card-head" style="margin: 0">
          <h2 class="section-title">{{ currentBook.title }} · {{ currentBook.chapters.length }} 章</h2>
          <span class="small muted">{{ currentBook.publisher }}</span>
        </div>

        <article v-for="(chapter, index) in currentBook?.chapters ?? []" :key="chapter.id" class="card chapter">
          <button type="button" class="chapter__head" @click="toggle(chapter.id)">
            <span class="chapter__index">{{ String(chapter.index).padStart(2, '0') }}</span>
            <span class="chapter__title">{{ chapter.title }}</span>
            <span class="tiny muted">{{ chapter.pointCount }} 个知识点</span>
            <span class="chapter__arrow" :class="{ 'chapter__arrow--open': isOpen(chapter.id, index) }">⌄</span>
          </button>

          <div v-if="isOpen(chapter.id, index)" class="chapter__body">
            <div v-for="section in chapter.sections" :key="section.id" class="section">
              <p class="section__title">{{ section.title }}</p>
              <div class="point-list">
                <div v-for="pointItem in section.points" :key="pointItem.id" class="point-row">
                  <div class="point-row__main">
                    <p class="point-row__name">{{ pointItem.name }}</p>
                    <div class="row" style="gap: 6px">
                      <span class="tag tag--outline">{{ difficultyLabel[pointItem.difficulty] }}</span>
                      <span
                        class="tag"
                        :class="pointItem.weight === '高频' ? 'tag--warn' : 'tag--gray'"
                      >
                        {{ pointItem.weight }}
                      </span>
                      <span class="tiny muted">{{ pointItem.tags.join(' · ') }}</span>
                    </div>
                  </div>
                  <RouterLink
                    v-if="lessonOf(pointItem.id)"
                    :to="`/lesson/${lessonOf(pointItem.id)?.id}`"
                    class="btn btn--soft btn--sm"
                  >
                    精讲课程
                  </RouterLink>
                  <span v-else class="tag tag--gray">精讲建设中</span>
                </div>
              </div>
            </div>
          </div>
        </article>
      </section>

      <aside class="stack" style="gap: 14px; position: sticky; top: 84px">
        <div class="card stack" style="gap: 10px">
          <h3 class="card-title">已上线的精讲课程</h3>
          <RouterLink v-for="lesson in lessons" :key="lesson.id" :to="`/lesson/${lesson.id}`" class="mini-lesson">
            <span class="mini-lesson__dot"></span>
            <span style="min-width: 0">
              <span class="mini-lesson__title">{{ lesson.title }}</span>
              <span class="mini-lesson__meta">{{ lesson.bookTitle }} · {{ lesson.chapterTitle }}</span>
            </span>
          </RouterLink>
        </div>

        <div class="card card--soft stack" style="gap: 8px">
          <h3 class="card-title">关于教材目录</h3>
          <p class="tiny muted">
            深圳初中数学使用北师大版教材，目录按六册章节与知识点整理；
            「数学活动」「综合与实践」等栏目未单列。
          </p>
          <p class="tiny muted">
            目录文件：<code class="mono">{{ textbookMeta.sourceFile }}</code><br />
            如需切换到其他版本，只改该文件，页面结构不变。
          </p>
        </div>
      </aside>
    </div>
  </main>
</template>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  padding: 14px 16px;
}

.toolbar__search {
  flex: 1;
  min-width: 220px;
}

.toolbar__search input {
  width: 100%;
  border: 1px solid var(--line);
  border-radius: 999px;
  padding: 9px 16px;
  font-size: 13.5px;
  font-family: inherit;
  outline: none;
  background: #fbfcff;
}

.toolbar__search input:focus {
  border-color: #b9c4ff;
  background: #fff;
}

.tab {
  border: 1px solid var(--line);
  background: #fff;
  color: var(--ink-2);
  padding: 7px 16px;
  border-radius: 999px;
  font-size: 13.5px;
  font-weight: 600;
  cursor: pointer;
}

.tab--sm {
  padding: 5px 13px;
  font-size: 12.5px;
}

.tab--active {
  background: var(--brand);
  border-color: var(--brand);
  color: #fff;
}

.chapter {
  padding: 0;
  overflow: hidden;
}

.chapter__head {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 16px 20px;
  background: none;
  border: none;
  cursor: pointer;
  text-align: left;
}

.chapter__index {
  font-family: var(--mono);
  font-size: 12px;
  color: var(--brand);
  background: var(--brand-soft);
  border-radius: 8px;
  padding: 3px 8px;
  font-weight: 700;
}

.chapter__title {
  font-size: 15.5px;
  font-weight: 700;
  flex: 1;
}

.chapter__arrow {
  color: var(--muted);
  transition: transform 0.2s ease;
}

.chapter__arrow--open {
  transform: rotate(180deg);
}

.chapter__body {
  border-top: 1px solid var(--line);
  padding: 6px 20px 16px;
}

.section {
  padding: 10px 0;
  border-bottom: 1px dashed var(--line);
}

.section:last-child {
  border-bottom: none;
}

.section__title {
  font-size: 13px;
  font-weight: 700;
  color: var(--ink-2);
  margin-bottom: 6px;
}

.point-list {
  display: flex;
  flex-direction: column;
}

.point-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 10px;
  border-radius: 10px;
  color: var(--ink);
  text-decoration: none;
}

.point-row:hover {
  background: #f8f9ff;
  text-decoration: none;
}

.point-row__main {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.point-row__name {
  font-size: 13.5px;
}

.point-row--link {
  border-bottom: 1px dashed var(--line);
  border-radius: 0;
}

.point-row--link:last-of-type {
  border-bottom: none;
}

.mini-lesson {
  display: flex;
  gap: 8px;
  align-items: flex-start;
  padding: 8px 0;
  color: var(--ink);
  text-decoration: none;
  border-bottom: 1px dashed var(--line);
}

.mini-lesson:last-child {
  border-bottom: none;
}

.mini-lesson:hover {
  text-decoration: none;
  color: var(--brand);
}

.mini-lesson__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--brand);
  margin-top: 7px;
  flex-shrink: 0;
}

.mini-lesson__title {
  display: block;
  font-size: 13px;
  font-weight: 600;
}

.mini-lesson__meta {
  display: block;
  font-size: 11.5px;
  color: var(--muted);
}

@media (max-width: 960px) {
  aside {
    position: static !important;
  }
}
</style>
