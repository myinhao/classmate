<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '@/services/api'
import type { Lesson, Question } from '@/services/types'
import MathText from '@/components/MathText.vue'
import FunctionPlot from '@/components/FunctionPlot.vue'
import GeometryFigure from '@/components/GeometryFigure.vue'
import ManimPlayer from '@/components/ManimPlayer.vue'
import { useCatalog } from '@/composables/useCatalog'
import { usePageCommands } from '@/core/command/usePageCommands'

const route = useRoute()
const lesson = ref<Lesson | null>(null)
const related = ref<Question[]>([])
const loading = ref(true)
const { findPoint, nameOf } = useCatalog()

async function load(id: string) {
  loading.value = true
  lesson.value = (await api.getLesson(id)) ?? null
  if (lesson.value) {
    const list = await api.getQuestions(lesson.value.knowledgePointId)
    related.value = list.slice(0, 4)
  }
  loading.value = false
}

onMounted(() => load(String(route.params.lessonId)))
watch(
  () => route.params.lessonId,
  (id) => {
    if (id) load(String(id))
  },
)

const point = computed(() => (lesson.value ? findPoint(lesson.value.knowledgePointId) : undefined))

const blockTitles = computed(() => {
  if (!lesson.value) return []
  return lesson.value.blocks.map((block, index) => ({
    id: `block-${index}`,
    label:
      block.type === 'example'
        ? '例题精讲'
        : block.type === 'graph'
          ? '交互图像'
          : block.type === 'figure'
            ? '几何演示'
            : block.type === 'manim'
              ? 'Manim 演示'
              : block.title,
  }))
})

/** 使用滚动定位而不是 hash 锚点：避免与 hash 路由冲突 */
function scrollToBlock(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

usePageCommands(() => [
  {
    id: 'teach.block.goto',
    title: '跳到某个内容块',
    group: '页面 · 课程',
    utterances: ['跳到例题', '看 Manim', '回到概念'],
    run: (args) => {
      const index = Number(args.index ?? -1)
      if (index >= 0 && index < (lesson.value?.blocks.length ?? 0)) scrollToBlock(`block-${index}`)
    },
  },
])
</script>

<template>
  <main class="page">
    <p v-if="loading" class="muted">课程加载中…</p>

    <div v-else-if="!lesson" class="card stack">
      <h1 class="page-title">课程不存在</h1>
      <p class="muted">该知识点的精讲课程尚未上线。</p>
      <RouterLink to="/course" class="btn btn--primary" style="align-self: flex-start">返回课程目录</RouterLink>
    </div>

    <div v-else class="stack">
      <header class="stack" style="gap: 10px">
        <div class="row small muted">
          <RouterLink to="/course">课程目录</RouterLink>
          <span>/</span>
          <span>{{ lesson.bookTitle }}</span>
          <span>/</span>
          <span>{{ lesson.chapterTitle }}</span>
        </div>
        <h1 class="page-title">{{ lesson.title }}</h1>
        <p class="page-subtitle">{{ lesson.subtitle }}</p>
        <div class="row">
          <span class="tag">{{ lesson.grade }}</span>
          <span class="tag tag--gray">{{ lesson.bookTitle }}</span>
          <span v-if="point" class="tag tag--outline">{{ point.sectionTitle }}</span>
          <span class="tag tag--success">北师大版</span>
          <span class="tiny muted">更新于 {{ lesson.updatedAt }}</span>
        </div>
      </header>

      <div class="split">
        <div class="stack">
          <article class="card lesson-objectives">
            <h2 class="card-title">本节学习目标</h2>
            <ol>
              <li v-for="objective in lesson.objectives" :key="objective">{{ objective }}</li>
            </ol>
          </article>

          <section
            v-for="(block, index) in lesson.blocks"
            :id="`block-${index}`"
            :key="index"
            class="card block"
          >
            <p class="block__kicker">{{ String(index + 1).padStart(2, '0') }} / {{ lesson.blocks.length }}</p>

            <template v-if="block.type === 'concept'">
              <h2 class="block__title">{{ block.title }}</h2>
              <div class="concept-list">
                <div v-for="item in block.items" :key="item.title" class="concept">
                  <h3 class="concept__title">{{ item.title }}</h3>
                  <p class="concept__body"><MathText :text="item.body" /></p>
                </div>
              </div>
            </template>

            <template v-else-if="block.type === 'formula'">
              <h2 class="block__title">{{ block.title }}</h2>
              <div class="grid grid--2">
                <div v-for="item in block.items" :key="item.tex" class="formula-card">
                  <MathText :text="`$${item.tex}$`" display />
                  <p class="tiny muted">{{ item.caption }}</p>
                </div>
              </div>
            </template>

            <template v-else-if="block.type === 'graph'">
              <h2 class="block__title">{{ block.title }}</h2>
              <FunctionPlot :spec="block.spec" />
            </template>

            <template v-else-if="block.type === 'figure'">
              <h2 class="block__title">{{ block.title }}</h2>
              <GeometryFigure :spec="block.spec" />
            </template>

            <template v-else-if="block.type === 'manim'">
              <h2 class="block__title">{{ block.title }}</h2>
              <ManimPlayer :clip="block.clip" />
            </template>

            <template v-else-if="block.type === 'example'">
              <h2 class="block__title">{{ block.title }}：{{ block.example.title }}</h2>
              <div class="example-question">
                <MathText :text="block.example.question" />
              </div>
              <ol class="steps">
                <li v-for="step in block.example.steps" :key="step.title" class="step">
                  <span class="step__index"></span>
                  <div class="step__body">
                    <p class="step__title">{{ step.title }}</p>
                    <p class="step__text"><MathText :text="step.body" /></p>
                    <div v-if="step.tex" class="step__tex">
                      <MathText :text="`$${step.tex}$`" display />
                    </div>
                  </div>
                </li>
              </ol>
              <div class="answer">
                <p class="answer__label">答案</p>
                <p><MathText :text="block.example.answer" /></p>
              </div>
              <p v-if="block.example.tip" class="notice" style="margin-top: 12px">
                <span>💡</span>
                <span><MathText :text="block.example.tip" /></span>
              </p>
            </template>

            <template v-else-if="block.type === 'note'">
              <h2 class="block__title">{{ block.title }}</h2>
              <p class="notice notice--warn">{{ block.body }}</p>
            </template>
          </section>

          <section v-if="related.length" class="card stack">
            <div class="card-head" style="margin: 0">
              <h2 class="section-title">本节相关练习</h2>
              <RouterLink to="/search" class="small">去 Agent 出题 →</RouterLink>
            </div>
            <div class="stack" style="gap: 10px">
              <RouterLink
                v-for="item in related"
                :key="item.id"
                :to="`/question/${item.id}`"
                class="related"
              >
                <span class="related__stem"><MathText :text="item.stem" /></span>
                <span class="tag tag--gray">{{ item.source }}</span>
              </RouterLink>
            </div>
          </section>
        </div>

        <aside class="stack lesson-aside">
          <details class="card toc-collapse">
            <summary class="toc-collapse__summary">
              <span class="tiny muted">本节目录</span>
              <span class="small strong">{{ blockTitles.length }} 个内容块</span>
            </summary>
            <div class="stack" style="gap: 2px; padding-top: 6px">
              <button
                v-for="item in blockTitles"
                :key="item.id"
                type="button"
                class="toc__link"
                @click="scrollToBlock(item.id)"
              >
                {{ item.label }}
              </button>
            </div>
          </details>
          <div v-if="point" class="card stack" style="gap: 8px">
            <p class="tiny muted">所属知识点</p>
            <p class="strong small">{{ point.name }}</p>
            <div class="row" style="gap: 6px">
              <span class="tag tag--gray">{{ point.weight }}</span>
              <span class="tag tag--outline">{{ point.tags.join(' · ') }}</span>
            </div>
            <p class="tiny muted">{{ lesson.bookTitle }} · {{ lesson.chapterTitle }}</p>
          </div>
          <div class="card card--soft stack" style="gap: 8px">
            <p class="tiny muted">配套能力</p>
            <p class="small">交互函数图像、几何示意图与 Manim 动画均来自组件化实现，后续接入后端时只需替换数据来源。</p>
            <p class="tiny muted">技术说明与后端替换点见命令面板里的「demo 说明」。</p>
          </div>
        </aside>
      </div>
    </div>
  </main>
</template>

<style scoped>
.lesson-objectives ol {
  margin: 10px 0 0;
  padding-left: 20px;
  color: var(--ink-2);
  font-size: 14px;
  line-height: 1.8;
}

.block {
  display: flex;
  flex-direction: column;
  gap: 12px;
  scroll-margin-top: 90px;
}

.block__kicker {
  font-family: var(--mono);
  font-size: 11.5px;
  color: var(--brand);
  letter-spacing: 0.06em;
}

.block__title {
  font-size: 18px;
  font-weight: 750;
}

.concept-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.concept {
  border-left: 3px solid var(--brand-soft);
  padding-left: 14px;
}

.concept__title {
  font-size: 14px;
  font-weight: 700;
  margin-bottom: 4px;
}

.concept__body {
  font-size: 14px;
  color: var(--ink-2);
  line-height: 1.85;
}

.example-question {
  background: #fbfcff;
  border: 1px dashed #cfd6ff;
  border-radius: var(--radius);
  padding: 16px 18px;
  font-size: 14.5px;
  line-height: 1.8;
}

.steps {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.step {
  display: flex;
  gap: 12px;
}

.step__index {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 2px solid var(--brand);
  margin-top: 7px;
  flex-shrink: 0;
}

.step__body {
  min-width: 0;
}

.step__title {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--ink);
}

.step__text {
  font-size: 14px;
  color: var(--ink-2);
  line-height: 1.8;
  margin-top: 2px;
}

.step__tex {
  margin-top: 6px;
  background: #f7f8fd;
  border-radius: 10px;
  padding: 8px 14px;
}

.answer {
  background: var(--success-soft);
  border-radius: var(--radius);
  padding: 14px 16px;
  display: flex;
  gap: 12px;
  align-items: baseline;
  font-size: 14px;
  color: #087443;
}

.answer__label {
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.1em;
  flex-shrink: 0;
}

.related {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: 10px;
  color: var(--ink);
  text-decoration: none;
  font-size: 13.5px;
}

.related:hover {
  background: #f8f9ff;
  text-decoration: none;
}

.related__stem {
  min-width: 0;
}

.lesson-aside {
  position: sticky;
  top: 84px;
}

.toc-collapse {
  padding: 0;
  overflow: hidden;
}

.toc-collapse__summary {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding: 14px 18px;
  cursor: pointer;
  list-style: none;
}

.toc-collapse__summary::-webkit-details-marker {
  display: none;
}

.toc-collapse__summary > .small {
  margin-left: auto;
}

.toc-collapse__summary::after {
  content: '⌄';
  color: var(--muted);
  transition: transform 0.18s ease;
}

.toc-collapse[open] .toc-collapse__summary::after {
  transform: rotate(180deg);
}

.toc-collapse[open] .toc-collapse__summary {
  border-bottom: 1px dashed var(--line);
  margin-bottom: 6px;
}

.toc-collapse .stack {
  padding: 0 18px 14px;
}

.toc__link {
  font-size: 13px;
  color: var(--ink-2);
  padding: 3px 0;
  text-align: left;
  border: none;
  background: none;
  cursor: pointer;
}

.toc__link:hover {
  color: var(--brand);
}

@media (max-width: 960px) {
  .lesson-aside {
    position: static;
  }
}
</style>
