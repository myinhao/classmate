<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { allCommands, dispatch } from '@/core/command/registry'
import type { CommandDef } from '@/core/command/types'
import { closePalette, ui } from '@/core/ui'

/**
 * 命令面板：与语音共用同一张命令表。
 * 语音不可用（浏览器不支持、没麦克风、教室太吵）时，这里是完全等价的兜底路径。
 */
const keyword = ref('')
const inputEl = ref<HTMLInputElement | null>(null)

const groups = computed(() => {
  const kw = keyword.value.trim()
  const list = allCommands.value.filter((def) => {
    if (!kw) return true
    return (
      def.title.includes(kw) ||
      def.id.includes(kw) ||
      (def.utterances ?? []).some((item) => item.includes(kw))
    )
  })
  const map = new Map<string, CommandDef[]>()
  list.forEach((def) => {
    const group = def.group ?? '其他'
    map.set(group, [...(map.get(group) ?? []), def])
  })
  return [...map.entries()]
})

watch(
  () => ui.paletteOpen,
  async (open) => {
    if (!open) return
    keyword.value = ''
    await nextTick()
    inputEl.value?.focus()
  },
)

function run(def: CommandDef) {
  closePalette()
  void dispatch(def.id, {}, 'palette')
}
</script>

<template>
  <Transition name="palette">
    <div v-if="ui.paletteOpen" class="palette" @click.self="closePalette">
      <div class="palette__panel" role="dialog" aria-modal="true" aria-label="命令面板">
        <div class="palette__head">
          <input
            ref="inputEl"
            v-model="keyword"
            type="search"
            class="palette__input"
            placeholder="输入命令，或说出你想做的事：看课程 / 下一步 / 记住了"
            @keydown.esc="closePalette"
          />
          <button type="button" class="palette__close" aria-label="关闭命令面板" @click="closePalette">关闭</button>
        </div>

        <p class="palette__note">
          语音通道本轮只注册了命令接口，尚未接入 ASR；面板与语音执行的是同一批命令。
        </p>

        <div class="palette__body">
          <section v-for="[group, list] in groups" :key="group" class="palette__group">
            <p class="palette__group-title">{{ group }}</p>
            <button
              v-for="def in list"
              :key="def.id"
              type="button"
              class="palette__item"
              @click="run(def)"
            >
              <span class="palette__title">{{ def.title }}</span>
              <span v-if="def.utterances?.length" class="palette__utter">说：{{ def.utterances[0] }}</span>
            </button>
          </section>
          <p v-if="!groups.length" class="palette__empty">没有匹配的命令，换个说法试试。</p>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.palette {
  position: fixed;
  inset: 0;
  z-index: 70;
  background: rgba(16, 24, 40, 0.42);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 88px 16px 24px;
  backdrop-filter: blur(2px);
}

.palette__panel {
  width: min(620px, 100%);
  max-height: calc(100vh - 140px);
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 18px;
  box-shadow: 0 34px 70px -30px rgba(16, 24, 40, 0.55);
  padding: 14px;
  overflow: hidden;
}

.palette__head {
  display: flex;
  gap: 8px;
  align-items: center;
}

.palette__input {
  flex: 1;
  min-width: 0;
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 10px 14px;
  font-size: 13.5px;
  font-family: inherit;
  outline: none;
  background: #fbfcff;
}

.palette__input:focus {
  border-color: #b9c4ff;
  background: #fff;
}

.palette__close {
  border: 1px solid var(--line);
  background: #fff;
  color: var(--ink-2);
  border-radius: 10px;
  padding: 9px 13px;
  font-size: 12.5px;
  font-family: inherit;
  cursor: pointer;
}

.palette__note {
  font-size: 11.5px;
  color: var(--muted);
  margin: 0;
  line-height: 1.6;
}

.palette__body {
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-right: 2px;
}

.palette__group-title {
  font-size: 11px;
  letter-spacing: 0.1em;
  color: var(--muted);
  margin: 0 0 4px;
  font-weight: 700;
}

.palette__item {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  border: none;
  border-radius: 10px;
  background: transparent;
  padding: 9px 10px;
  text-align: left;
  font-family: inherit;
  cursor: pointer;
  color: var(--ink);
}

.palette__item:hover {
  background: var(--brand-soft);
}

.palette__title {
  font-size: 13.5px;
  font-weight: 600;
}

.palette__utter {
  font-size: 11.5px;
  color: var(--muted);
  flex-shrink: 0;
}

.palette__empty {
  font-size: 12.5px;
  color: var(--muted);
  padding: 12px 4px;
}

.palette-enter-active,
.palette-leave-active {
  transition: opacity 0.16s ease;
}

.palette-enter-from,
.palette-leave-to {
  opacity: 0;
}

.palette-enter-active .palette__panel {
  transition: transform 0.18s ease;
}

.palette-enter-from .palette__panel {
  transform: translateY(-8px);
}
</style>
