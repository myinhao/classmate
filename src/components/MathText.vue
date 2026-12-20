<script setup lang="ts">
import katex from 'katex'
import { computed } from 'vue'

const props = withDefaults(defineProps<{ text: string; display?: boolean }>(), { display: false })

function escapeHtml(input: string): string {
  return input.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** 把文本按 $...$ 切分，数学片段交给 KaTeX 渲染，其余部分转义后原样输出 */
const html = computed(() => {
  const segments = props.text.split(/\$([^$]*)\$/g)
  return segments
    .map((segment, index) => {
      if (index % 2 === 1) {
        return katex.renderToString(segment, {
          throwOnError: false,
          displayMode: props.display,
          strict: false,
          output: 'html',
        })
      }
      return escapeHtml(segment).replace(/\n/g, '<br />')
    })
    .join('')
})
</script>

<template>
  <span class="math-text" :class="{ 'math-block': display }" v-html="html" />
</template>
