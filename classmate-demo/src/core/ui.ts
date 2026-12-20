import { reactive } from 'vue'

/**
 * 全局界面状态：主入口相位、命令面板、麦克风 / 朗读开关、反馈条。
 * 说明：本轮只做「主入口 + 命令注册接口」，不接 ASR；
 * 因此 micOn 只表示开关与录音指示，orbPhase 进入 listening 后不会真的采音。
 */
export type OrbPhase = 'idle' | 'listening' | 'thinking' | 'speaking'
export type Tone = 'info' | 'warn'

export const ui = reactive({
  paletteOpen: false,
  orbPhase: 'idle' as OrbPhase,
  /** 麦克风开关（含录音指示），默认关闭 */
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

export function toggleMic() {
  ui.micOn = !ui.micOn
  if (ui.micOn) {
    notify('麦克风已开启（本轮只注册语音命令接口，未接 ASR）')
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
