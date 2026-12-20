<script setup lang="ts">
import { canUndo, dispatch, lastUndoLabel } from '@/core/command/registry'
import { ui } from '@/core/ui'

/**
 * 安全键：必须保留的实体控件，不交给语音。
 * 停止（视频/朗读）、麦克风（含录音指示）、撤销、静音。
 * 「返回」不作为额外悬浮键——面包屑已覆盖，且主入口短按可归位。
 */
const actions = [
  { id: 'system.stop', label: '停止', title: '停止播放 / 打断' },
  { id: 'system.mic', label: '麦克风', title: '麦克风开关（含录音指示）' },
  { id: 'system.undo', label: '撤销', title: '撤销上一步' },
  { id: 'system.mute', label: '静音', title: '静音 / 朗读开关' },
] as const
</script>

<template>
  <div class="dock" :class="{ 'dock--shift': ui.agentOpen }" role="toolbar" aria-label="安全控件">
    <button
      v-for="action in actions"
      :key="action.id"
      type="button"
      class="dock__btn"
      :class="{ 'dock__btn--on': action.id === 'system.mic' && ui.micOn }"
      :title="action.id === 'system.undo' ? `撤销：${lastUndoLabel || '暂无可撤销操作'}` : action.title"
      :aria-pressed="action.id === 'system.mic' ? ui.micOn : undefined"
      :disabled="action.id === 'system.undo' && !canUndo"
      @click="dispatch(action.id)"
    >
      <span
        v-if="action.id === 'system.mic' && ui.micOn"
        class="dock__rec"
        :class="{ pulse: ui.orbPhase === 'listening' }"
      ></span>
      <template v-if="action.id === 'system.mute'">{{ ui.speakOn ? '静音' : '已静音' }}</template>
      <template v-else-if="action.id === 'system.mic'">
        {{ ui.orbPhase === 'listening' ? '录音中' : ui.micOn ? '麦克风开' : '麦克风' }}
      </template>
      <template v-else>{{ action.label }}</template>
    </button>
  </div>
</template>

<style scoped>
.dock {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 41;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid var(--line);
  box-shadow: 0 14px 30px -20px rgba(16, 24, 40, 0.55);
  backdrop-filter: blur(10px);
}

.dock__btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--ink-2);
  border-radius: 999px;
  padding: 6px 11px;
  font-size: 12px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}

.dock__btn:hover:not(:disabled) {
  background: var(--brand-soft);
  color: var(--brand-deep);
}

.dock__btn:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

.dock__btn--on {
  background: var(--danger-soft);
  color: #b42318;
  border-color: #f6c9c5;
}

.dock__rec {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--danger);
}

@media (min-width: 961px) {
  .dock--shift {
    right: 360px;
  }
}

@media (max-width: 640px) {
  .dock {
    right: 50%;
    transform: translateX(50%);
    bottom: 12px;
  }
  .dock__btn {
    padding: 6px 9px;
    font-size: 11.5px;
  }
}
</style>
