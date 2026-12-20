<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { allCommands, dispatch, undoDepth, undoLast } from '@/core/command/registry'
import { isConfident, matchCommand } from '@/core/command/match'
import type { CommandArgs, CommandDef } from '@/core/command/types'
import { closeAgent, openAgent, ui } from '@/core/ui'

/**
 * Agent 对话面板：输入 / 语音 → 意图匹配 → dispatch(commandId)。
 * 与命令面板读同一张注册表，所以按钮、面板、对话三条入口行为一致。
 * 低置信度只复述并给候选，不猜着执行；写状态的动作先确认再执行，回执里可撤销。
 */

interface Bubble {
  id: number
  role: 'user' | 'agent'
  text: string
  tone?: 'ok' | 'warn' | 'muted'
  candidates?: { id: string; title: string }[]
  pending?: CommandDef
  undoable?: boolean
}

interface SpeechResultEvent {
  results?: { 0?: { 0?: { transcript?: string } } }
}

interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  start: () => void
  stop: () => void
  onresult: ((event: SpeechResultEvent) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
}

const RecognitionCtor = (
  window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition }
).SpeechRecognition ??
  (window as unknown as { webkitSpeechRecognition?: new () => Recognition }).webkitSpeechRecognition
const speechSupported = Boolean(RecognitionCtor)

const draft = ref('')
const bubbles = ref<Bubble[]>([])
const listening = ref(false)
const narrow = ref(false)
const inputEl = ref<HTMLInputElement | null>(null)
const railEl = ref<HTMLButtonElement | null>(null)
const logEl = ref<HTMLElement | null>(null)
let seq = 0
let recognition: Recognition | null = null
let media: MediaQueryList | null = null

function push(bubble: Omit<Bubble, 'id'>) {
  bubbles.value.push({ ...bubble, id: (seq += 1) })
  void nextTick(() => {
    if (logEl.value) logEl.value.scrollTop = logEl.value.scrollHeight
  })
}

function receipt(def: CommandDef, undoable: boolean) {
  push({ role: 'agent', tone: 'ok', text: `已执行：${def.title}`, undoable })
}

async function run(def: CommandDef, args: CommandArgs = {}) {
  if (def.when && !def.when()) {
    push({ role: 'agent', tone: 'warn', text: `「${def.title}」现在不能执行` })
    return
  }
  const before = undoDepth()
  await dispatch(def.id, args, 'tap')
  receipt(def, undoDepth() > before)
}

async function submit() {
  const text = draft.value.trim()
  if (!text) return
  draft.value = ''
  push({ role: 'user', text })

  const ranked = matchCommand(text, allCommands.value)
  if (!isConfident(ranked)) {
    const options = (ranked.length ? ranked.map((item) => item.def) : allCommands.value.filter((def) => def.group === '导航')).slice(0, 3)
    push({
      role: 'agent',
      tone: 'muted',
      text: `没听准：「${text}」`,
      candidates: options.map((def) => ({ id: def.id, title: def.title })),
    })
    return
  }

  const def = ranked[0].def
  if (def.confirm && def.confirm !== 'never') {
    push({ role: 'agent', tone: 'warn', text: `「${def.title}」会改变学习记录，确认后执行`, pending: def })
    return
  }
  await run(def)
}

async function confirmPending(bubble: Bubble) {
  if (!bubble.pending) return
  const def = bubble.pending
  bubble.pending = undefined
  bubble.tone = 'muted'
  bubble.text = `已确认：${def.title}`
  await run(def)
}

function undoFrom(bubble: Bubble) {
  if (!undoLast()) return
  bubble.undoable = false
  bubble.text = `${bubble.text} · 已撤销`
}

function pickCandidate(id: string) {
  const def = allCommands.value.find((item) => item.id === id)
  if (def) void run(def)
}

function expand() {
  openAgent()
}

function collapse() {
  closeAgent()
}

function stopVoice() {
  recognition?.stop()
  recognition = null
  listening.value = false
  ui.micOn = false
  ui.orbPhase = 'idle'
}

function toggleVoice() {
  if (!speechSupported) return
  if (listening.value) {
    stopVoice()
    return
  }
  recognition = new (RecognitionCtor as new () => Recognition)()
  recognition.lang = 'zh-CN'
  recognition.continuous = false
  recognition.interimResults = false
  recognition.onresult = (event) => {
    const text = event.results?.[0]?.[0]?.transcript?.trim()
    if (!text) return
    draft.value = text
    void submit()
  }
  recognition.onerror = () => {
    push({ role: 'agent', tone: 'warn', text: '没听清，请再说一次或用输入框' })
    stopVoice()
  }
  recognition.onend = () => {
    listening.value = false
    ui.micOn = false
  }
  listening.value = true
  ui.micOn = true
  ui.orbPhase = 'listening'
  try {
    recognition.start()
  } catch {
    push({ role: 'agent', tone: 'warn', text: '麦克风启动失败，请用输入框' })
    stopVoice()
  }
}

watch(
  () => ui.agentOpen,
  async (open) => {
    await nextTick()
    if (open) inputEl.value?.focus()
    else railEl.value?.focus()
  },
)

watch(
  () => ui.micOn,
  (on) => {
    if (!on && listening.value) stopVoice()
  },
)

// 主入口长按 → 这里发起一次语音输入
watch(
  () => ui.voiceRequest,
  () => {
    if (!speechSupported) {
      push({ role: 'agent', tone: 'warn', text: '此浏览器不支持语音识别，请用输入框' })
      return
    }
    if (!listening.value) toggleVoice()
  },
)

onMounted(() => {
  media = window.matchMedia('(max-width: 960px)')
  narrow.value = media.matches
  media.addEventListener('change', onMediaChange)
})

onBeforeUnmount(() => {
  media?.removeEventListener('change', onMediaChange)
  stopVoice()
})

function onMediaChange(event: MediaQueryListEvent) {
  narrow.value = event.matches
}
</script>

<template>
  <button
    v-if="!ui.agentOpen"
    ref="railEl"
    type="button"
    class="agent-rail"
    aria-label="展开 Agent 对话"
    aria-expanded="false"
    aria-controls="agent-log"
    @click="expand"
  >
    Agent
  </button>

  <aside
    v-else
    class="agent"
    :class="{ 'agent--overlay': narrow }"
    :role="narrow ? 'dialog' : 'complementary'"
    :aria-modal="narrow ? 'true' : undefined"
    aria-label="Agent 对话"
    @keydown.esc="collapse"
  >
    <header class="agent__head">
      <span class="agent__title">Agent</span>
      <button
        type="button"
        class="agent__collapse"
        aria-label="收起 Agent 对话"
        aria-expanded="true"
        aria-controls="agent-log"
        @click="collapse"
      >
        收起
      </button>
    </header>

    <div
      id="agent-log"
      ref="logEl"
      class="agent__log"
      role="log"
      aria-live="polite"
      aria-relevant="additions"
      aria-label="对话记录"
    >
      <p class="agent__hint">说「看大纲」「下一步」「记住了」，或直接输入。</p>

      <div v-for="bubble in bubbles" :key="bubble.id" class="agent__row" :class="`agent__row--${bubble.role}`">
        <p class="agent__text" :class="bubble.tone ? `agent__text--${bubble.tone}` : ''">{{ bubble.text }}</p>

        <div v-if="bubble.candidates?.length" class="agent__chips">
          <button
            v-for="item in bubble.candidates"
            :key="item.id"
            type="button"
            class="agent__chip"
            @click="pickCandidate(item.id)"
          >
            {{ item.title }}
          </button>
        </div>

        <div v-if="bubble.pending" class="agent__actions">
          <button type="button" class="agent__confirm" @click="confirmPending(bubble)">确认执行</button>
        </div>

        <div v-if="bubble.undoable" class="agent__actions">
          <button type="button" class="agent__undo" @click="undoFrom(bubble)">撤销</button>
        </div>
      </div>
    </div>

    <form class="agent__composer" @submit.prevent="submit">
      <input
        ref="inputEl"
        v-model="draft"
        type="text"
        class="agent__input"
        :placeholder="listening ? '正在听…' : '说一句话'"
        aria-label="对 Agent 说一句话"
      />
      <button
        type="button"
        class="agent__mic"
        :class="{ 'agent__mic--on': listening }"
        :disabled="!speechSupported"
        :aria-pressed="listening"
        :title="speechSupported ? (listening ? '停止录音' : '开始语音输入') : '此浏览器不支持语音识别'"
        @click="toggleVoice"
      >
        {{ listening ? '录音中' : '麦克风' }}
      </button>
      <button type="submit" class="agent__send" :disabled="!draft.trim()">发送</button>
    </form>

    <p v-if="!speechSupported" class="agent__note">此浏览器不支持语音识别，请用输入框。</p>
  </aside>
</template>

<style scoped>
.agent {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  width: 340px;
  z-index: 45;
  display: flex;
  flex-direction: column;
  background: #fff;
  border-left: 1px solid var(--line);
  box-shadow: -18px 0 40px -36px rgba(16, 24, 40, 0.45);
}

.agent--overlay {
  left: 0;
  width: auto;
  z-index: 65;
  border-left: none;
}

.agent__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 13px 14px 11px;
  border-bottom: 1px solid var(--line);
}

.agent__title {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--ink-2);
}

.agent__collapse {
  border: 1px solid var(--line);
  background: #fff;
  border-radius: 999px;
  padding: 4px 11px;
  font-size: 12px;
  font-family: inherit;
  color: var(--ink-2);
  cursor: pointer;
}

.agent__collapse:hover {
  border-color: var(--brand);
  color: var(--brand);
}

.agent__log {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 14px 16px;
}

.agent__hint {
  margin: 0;
  font-size: 12px;
  color: var(--muted);
  line-height: 1.6;
}

.agent__row {
  display: flex;
  flex-direction: column;
  gap: 6px;
  align-items: flex-start;
}

.agent__row--user {
  align-items: flex-end;
}

.agent__text {
  margin: 0;
  max-width: 100%;
  padding: 8px 11px;
  border-radius: 12px;
  background: #f4f5fa;
  color: var(--ink);
  font-size: 13px;
  line-height: 1.6;
  word-break: break-word;
}

.agent__row--user .agent__text {
  background: var(--brand);
  color: #fff;
}

.agent__text--ok {
  background: var(--success-soft);
  color: #087443;
}

.agent__text--warn {
  background: var(--warn-soft);
  color: #93370d;
}

.agent__text--muted {
  background: #f7f8fa;
  color: var(--muted);
}

.agent__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.agent__chip {
  border: 1px solid var(--line);
  background: #fff;
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 12px;
  font-family: inherit;
  color: var(--ink-2);
  cursor: pointer;
}

.agent__chip:hover {
  border-color: var(--brand);
  color: var(--brand);
}

.agent__actions {
  display: flex;
  gap: 6px;
}

.agent__confirm,
.agent__undo {
  border-radius: 999px;
  padding: 5px 12px;
  font-size: 12px;
  font-family: inherit;
  cursor: pointer;
}

.agent__confirm {
  border: 1px solid var(--brand);
  background: var(--brand);
  color: #fff;
}

.agent__undo {
  border: 1px solid var(--line);
  background: #fff;
  color: var(--ink-2);
}

.agent__composer {
  display: flex;
  gap: 6px;
  padding: 10px 12px 14px;
  border-top: 1px solid var(--line);
}

.agent__input {
  flex: 1;
  min-width: 0;
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 9px 12px;
  font-size: 13px;
  font-family: inherit;
  outline: none;
  background: #fbfcff;
  color: var(--ink);
}

.agent__input:focus {
  border-color: #b9c4ff;
  background: #fff;
}

.agent__mic,
.agent__send {
  border-radius: 12px;
  padding: 9px 11px;
  font-size: 12.5px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  white-space: nowrap;
  border: 1px solid var(--line);
  background: #fff;
  color: var(--ink-2);
}

.agent__send {
  border-color: var(--brand);
  background: var(--brand);
  color: #fff;
}

.agent__send:disabled,
.agent__mic:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.agent__mic--on {
  border-color: #f6c9c5;
  background: var(--danger-soft);
  color: #b42318;
}

.agent__note {
  margin: 0;
  padding: 0 12px 12px;
  font-size: 11.5px;
  color: var(--muted);
}

.agent-rail {
  position: fixed;
  right: 0;
  top: 96px;
  z-index: 45;
  width: 38px;
  height: 96px;
  display: grid;
  place-items: center;
  border: 1px solid var(--line);
  border-right: none;
  border-radius: 12px 0 0 12px;
  background: #fff;
  color: var(--brand-deep);
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.1em;
  writing-mode: vertical-rl;
  cursor: pointer;
  box-shadow: -10px 0 24px -20px rgba(16, 24, 40, 0.5);
}

.agent__collapse:focus-visible,
.agent__chip:focus-visible,
.agent__confirm:focus-visible,
.agent__undo:focus-visible,
.agent__send:focus-visible,
.agent__mic:focus-visible,
.agent-rail:focus-visible {
  outline: 2px solid var(--brand);
  outline-offset: 2px;
}

@media (max-width: 960px) {
  .agent {
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    width: auto;
    z-index: 65;
    border-left: none;
  }

  .agent-rail {
    top: auto;
    bottom: 78px;
    right: 16px;
    width: 46px;
    height: 46px;
    border-radius: 50%;
    border-right: 1px solid var(--line);
    writing-mode: horizontal-tb;
  }
}
</style>
