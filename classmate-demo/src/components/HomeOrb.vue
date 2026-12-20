<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { dispatch } from '@/core/command/registry'
import { notify, openAgent, openPalette, requestVoice, ui } from '@/core/ui'

/**
 * iPhone 式主入口：把「回首页 / 说话 / 命令面板 / 打断」四件事收在一个圆点上。
 * 短按归位、长按说话、上滑命令面板、说话中再按即打断。
 * 语音输入由 Agent 面板的 Web Speech API 负责，长按只负责打开面板并发起一次录音。
 */
const route = useRoute()
const router = useRouter()

const pressed = ref(false)
const longPressed = ref(false)
const hintVisible = ref(false)

let timer: number | undefined
let startX = 0
let startY = 0

const listening = computed(() => ui.orbPhase === 'listening')

function clearTimer() {
  if (timer) window.clearTimeout(timer)
  timer = undefined
}

function startVoice() {
  if (!ui.micOn) {
    notify('麦克风未开启，先点右下角麦克风；已为你打开对话', 'warn')
    openAgent()
    return
  }
  requestVoice()
  notify('正在听…说「看大纲」或「下一步」')
}

function endVoice() {
  if (ui.orbPhase !== 'listening') return
  ui.orbPhase = 'idle'
}

function onPointerDown(event: PointerEvent) {
  pressed.value = true
  longPressed.value = false
  startX = event.clientX
  startY = event.clientY
  clearTimer()
  timer = window.setTimeout(() => {
    longPressed.value = true
    startVoice()
  }, 320)
}

function onPointerMove(event: PointerEvent) {
  if (!pressed.value || longPressed.value) return
  const dy = event.clientY - startY
  const dx = Math.abs(event.clientX - startX)
  if (dy < -44 && dx < 56) {
    clearTimer()
    pressed.value = false
    openPalette()
  }
}

function onPointerUp() {
  clearTimer()
  const wasLongPress = longPressed.value
  pressed.value = false
  longPressed.value = false
  if (wasLongPress) {
    endVoice()
    return
  }
  if (listening.value) {
    ui.orbPhase = 'idle'
    notify('已打断')
    return
  }
  if (route.path !== '/') {
    void dispatch('nav.home')
    return
  }
  openPalette()
}

function onPointerCancel() {
  clearTimer()
  pressed.value = false
  longPressed.value = false
  if (listening.value) ui.orbPhase = 'idle'
}

function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter' && event.key !== ' ') return
  event.preventDefault()
  if (route.path !== '/') {
    void router.push('/')
    return
  }
  openPalette()
}

onUnmounted(clearTimer)
</script>

<template>
  <div class="orb-wrap" :class="{ 'orb-wrap--shift': ui.agentOpen }">
    <span v-if="ui.micOn && listening" class="orb__rec">
      <span class="orb__rec-dot pulse"></span>
      录音中
    </span>

    <button
      type="button"
      class="orb"
      :class="{ 'orb--listening': listening, 'orb--pressed': pressed }"
      aria-label="主入口：短按回首页，长按按住说话，上滑打开命令面板"
      :aria-pressed="listening"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerCancel"
      @pointerleave="hintVisible = false"
      @pointerenter="hintVisible = true"
      @keydown="onKeydown"
    >
      <span class="orb__mark">C</span>
      <span class="orb__wave" aria-hidden="true">
        <span></span><span></span><span></span><span></span>
      </span>
    </button>

    <span v-if="hintVisible" class="orb__hint">短按归位 · 长按说话 · 上滑命令</span>
  </div>
</template>

<style scoped>
.orb-wrap {
  position: fixed;
  right: 20px;
  bottom: 78px;
  z-index: 42;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  pointer-events: none;
}

.orb-wrap > * {
  pointer-events: auto;
}

@media (min-width: 961px) {
  .orb-wrap--shift {
    right: 360px;
  }
}

.orb {
  width: 58px;
  height: 58px;
  border-radius: 50%;
  border: none;
  cursor: pointer;
  display: grid;
  place-items: center;
  color: #fff;
  background: linear-gradient(140deg, var(--brand), #7b8cff);
  box-shadow: 0 16px 32px -16px rgba(37, 54, 184, 0.9);
  transition: transform 0.16s ease, box-shadow 0.16s ease;
  touch-action: none;
}

.orb:hover {
  transform: translateY(-2px);
  box-shadow: 0 20px 36px -16px rgba(37, 54, 184, 0.95);
}

.orb--pressed {
  transform: scale(0.95);
}

.orb--listening {
  background: linear-gradient(140deg, #f04438, #ff8a3d);
  box-shadow: 0 0 0 6px rgba(240, 68, 56, 0.16), 0 16px 32px -16px rgba(240, 68, 56, 0.9);
}

.orb__mark {
  font-size: 20px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.orb__wave {
  display: none;
  align-items: flex-end;
  gap: 2px;
  height: 16px;
}

.orb--listening .orb__mark {
  display: none;
}

.orb--listening .orb__wave {
  display: flex;
}

.orb__wave span {
  width: 3px;
  border-radius: 2px;
  background: #fff;
  animation: wave 0.9s infinite ease-in-out;
}

.orb__wave span:nth-child(1) {
  height: 7px;
  animation-delay: 0s;
}

.orb__wave span:nth-child(2) {
  height: 14px;
  animation-delay: 0.12s;
}

.orb__wave span:nth-child(3) {
  height: 10px;
  animation-delay: 0.24s;
}

.orb__wave span:nth-child(4) {
  height: 6px;
  animation-delay: 0.36s;
}

@keyframes wave {
  0%,
  100% {
    transform: scaleY(0.6);
  }
  50% {
    transform: scaleY(1);
  }
}

.orb__hint,
.orb__rec {
  font-size: 11.5px;
  line-height: 1.5;
  padding: 6px 10px;
  border-radius: 10px;
  background: rgba(16, 24, 40, 0.9);
  color: #fff;
  max-width: 230px;
  text-align: right;
}

.orb__rec {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: rgba(240, 68, 56, 0.94);
}

.orb__rec-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #fff;
}

@media (max-width: 640px) {
  .orb-wrap {
    bottom: 72px;
    right: 14px;
  }
  .orb {
    width: 52px;
    height: 52px;
  }
  .orb__hint {
    display: none;
  }
}
</style>
