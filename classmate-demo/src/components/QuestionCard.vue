<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import type { Question } from '@/services/types'
import MathText from './MathText.vue'
import { useCatalog } from '@/composables/useCatalog'

const props = withDefaults(
  defineProps<{
    question: Question
    compact?: boolean
  }>(),
  { compact: false },
)

const router = useRouter()
const { nameOf } = useCatalog()

const difficultyText = computed(() => ['', '基础', '中档', '压轴'][props.question.difficulty])
const typeText = computed(
  () => ({ choice: '选择题', fill: '填空题', solve: '解答题' })[props.question.type],
)

/** 整张卡就是入口：不再单独占一个「查看分步讲解」按钮 */
function open() {
  void router.push(`/question/${props.question.id}`)
}
</script>

<template>
  <article
    class="qcard"
    :class="{ 'qcard--compact': compact }"
    role="link"
    tabindex="0"
    @click="open"
    @keydown.enter="open"
  >
    <div class="qcard__tags">
      <span class="tag tag--gray">{{ typeText }}</span>
      <span class="tag tag--outline">难度 {{ difficultyText }}</span>
      <span class="tag tag--accent">{{ question.source }}</span>
      <span v-if="question.origin" class="qcard__origin">{{ question.origin }}</span>
    </div>

    <div class="qcard__stem">
      <MathText :text="question.stem" />
    </div>

    <ul v-if="question.options && !compact" class="qcard__options">
      <li v-for="option in question.options" :key="option.key">
        <span class="qcard__option-key">{{ option.key }}</span>
        <MathText :text="option.text" />
      </li>
    </ul>

    <div class="qcard__foot">
      <div class="qcard__points">
        <span v-for="id in question.knowledgePointIds" :key="id" class="tag">{{ nameOf(id) }}</span>
      </div>
      <span class="qcard__hint">点卡片看分步讲解 →</span>
    </div>
  </article>
</template>

<style scoped>
.qcard {
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: #fff;
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  cursor: pointer;
  transition: border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease;
}

.qcard:hover,
.qcard:focus-visible {
  border-color: #ccd4ff;
  box-shadow: var(--shadow);
  outline: none;
}

.qcard--compact {
  padding: 13px 15px;
  gap: 7px;
}

.qcard__tags {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.qcard__origin {
  font-size: 11.5px;
  color: var(--muted);
}

.qcard__stem {
  font-size: 14.5px;
  line-height: 1.75;
  color: var(--ink);
}

.qcard__options {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 6px 14px;
  font-size: 14px;
  color: var(--ink-2);
}

.qcard__options li {
  display: flex;
  gap: 8px;
  align-items: baseline;
}

.qcard__option-key {
  font-weight: 700;
  color: var(--brand-deep);
}

.qcard__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  border-top: 1px dashed var(--line);
  padding-top: 10px;
}

.qcard__points {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.qcard__hint {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--brand);
  white-space: nowrap;
}
</style>
