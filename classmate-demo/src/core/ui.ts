import { reactive } from 'vue'

/**
 * 全局界面状态：主入口相位、命令面板、Agent 对话、麦克风 / 朗读开关、反馈条。
 * 麦克风开关与 Agent 面板的录音状态共用：真实采集由 AgentPanel 里的 Web Speech API 负责，
 * 不可用时面板会禁用麦克风并说明，不会假装在识别。
 */
export type OrbPhase = 'idle' | 'listening' | 'thinking' | 'speaking'
export type Tone = 'info' | 'warn'

const wideScreen = typeof window !== 'undefined' && window.matchMedia('(min-width: 961px)').matches

export const ui = reactive({
  paletteOpen: false,
  /** Agent 对话：桌面常驻，窄屏默认收起 */
  agentOpen: wideScreen,
  /** 主入口长按时自增，Agent 面板据此开始一次语音输入 */
  voiceRequest: 0,
  orbPhase: 'idle' as OrbPhase,
  /** 麦克风开关（含录音指示） */
  micOn: false,
  /** 朗读开关：false 表示已静音，默认静音 */
  speakOn: false,
  feedback: '',
  tone: 'info' as Tone,
})

let feedbackTimer: number | undefined

/** 反馈条：听到 → 做到 → 可撤销，三种信息共用同一条 */
export function notify(text: string, tone: Tone = 'info') {
  ui.feedback = text
  ui.tone = tone
  window.clearTimeout(feedbackTimer)
  feedbackTimer = window.setTimeout(() => {
    ui.feedback = ''
  }, 3600)
}

export function openPalette() {
  ui.paletteOpen = true
}

export function closePalette() {
  ui.paletteOpen = false
}

export function openAgent() {
  ui.agentOpen = true
}

export function closeAgent() {
  ui.agentOpen = false
}

export function toggleAgent() {
  ui.agentOpen = !ui.agentOpen
}

/** 主入口长按 → 打开对话并发起一次语音输入 */
export function requestVoice() {
  ui.agentOpen = true
  ui.voiceRequest += 1
}

export function toggleMic() {
  ui.micOn = !ui.micOn
  if (ui.micOn) {
    notify('麦克风已开启，在 Agent 面板里按住说话')
  } else {
    notify('麦克风已关闭，不再采集声音')
  }
}

export function toggleSpeak() {
  ui.speakOn = !ui.speakOn
  notify(ui.speakOn ? '朗读已开启（TTS 尚未接入）' : '已静音，只保留文字反馈')
}

/** 「停止」安全键：本地立即执行，不等任何识别结果 */
export function stopAllMedia() {
  document.querySelectorAll<HTMLMediaElement>('video, audio').forEach((media) => media.pause())
  ui.orbPhase = 'idle'
}
