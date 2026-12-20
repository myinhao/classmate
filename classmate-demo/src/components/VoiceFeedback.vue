<script setup lang="ts">
import { canUndo, lastUndoLabel } from '@/core/command/registry'
import { ui } from '@/core/ui'

/**
 * 反馈条：把「听到 → 做到 → 可撤销」压成一条，避免语音/命令执行后界面无回声。
 * 不在这里放撤销按钮——撤销是安全键，固定在右下角，避免出现第二个入口。
 */
</script>

<template>
  <Transition name="toast">
    <div
      v-if="ui.feedback"
      class="voice-toast"
      :class="`voice-toast--${ui.tone}`"
      role="status"
      aria-live="polite"
    >
      <span class="voice-toast__dot"></span>
      <span class="voice-toast__text">{{ ui.feedback }}</span>
      <span v-if="canUndo" class="voice-toast__undo">可撤销：{{ lastUndoLabel }}</span>
    </div>
  </Transition>
</template>

<style scoped>
.voice-toast {
  position: fixed;
  top: 74px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 60;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: min(560px, calc(100vw - 32px));
  padding: 9px 14px;
  border-radius: 999px;
  background: rgba(16, 24, 40, 0.94);
  color: #fff;
  font-size: 12.5px;
  line-height: 1.5;
  box-shadow: 0 18px 36px -22px rgba(16, 24, 40, 0.9);
}

.voice-toast--warn {
  background: rgba(147, 55, 13, 0.96);
}

.voice-toast__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #7b8cff;
  flex-shrink: 0;
}

.voice-toast--warn .voice-toast__dot {
  background: #ffb37a;
}

.voice-toast__text {
  min-width: 0;
}

.voice-toast__undo {
  flex-shrink: 0;
  font-size: 11.5px;
  color: rgba(255, 255, 255, 0.66);
  border-left: 1px solid rgba(255, 255, 255, 0.24);
  padding-left: 8px;
}

.toast-enter-active,
.toast-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translate(-50%, -6px);
}

@media (max-width: 640px) {
  .voice-toast {
    top: auto;
    bottom: 148px;
    font-size: 12px;
  }
}
</style>
