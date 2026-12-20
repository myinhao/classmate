import router from '@/router'
import {
  canUndo,
  lastUndoLabel,
  undoLast,
} from './registry'
import type { CommandDef } from './types'
import {
  notify,
  openAgent,
  openPalette,
  stopAllMedia,
  toggleAgent,
  toggleMic,
  toggleSpeak,
  ui,
} from '@/core/ui'

/**
 * 常驻命令：导航、系统与安全动作。
 * 顶部导航从 6 项收到 3 项后，首页 / 搜题 / demo 说明都由主入口或命令面板承担，
 * 这里就是它们的落点。
 */
export const globalCommands: CommandDef[] = [
  {
    id: 'nav.home',
    title: '回到首页',
    group: '导航',
    utterances: ['首页', '回首页', '回到首页'],
    run: () => router.push('/'),
  },
  {
    id: 'nav.course',
    title: '看课程 / 看大纲',
    group: '导航',
    utterances: ['看课程', '看大纲', '课程目录'],
    run: () => router.push('/course'),
  },
  {
    id: 'nav.practice',
    title: '去刷题',
    group: '导航',
    utterances: ['刷题', '去刷题', '拍照识题'],
    run: () => router.push('/practice'),
  },
  {
    id: 'nav.review',
    title: '今天要复习什么',
    group: '导航',
    utterances: ['复习', '今天要复习什么'],
    run: () => router.push('/review'),
  },
  {
    id: 'nav.search',
    title: 'Agent 搜题 / 出题',
    group: '导航',
    utterances: ['搜题', '出题', '找同类题'],
    run: () => router.push('/search'),
  },
  {
    id: 'nav.about',
    title: 'demo 说明（技术说明）',
    group: '系统',
    utterances: ['技术说明', '这个 demo 怎么做的'],
    run: () => router.push('/about'),
  },
  {
    id: 'agent.toggle',
    title: '打开 / 收起 Agent 对话',
    group: '系统',
    utterances: ['打开对话', '收起对话', '叫出助手', '关掉对话'],
    run: () => toggleAgent(),
  },
  {
    id: 'agent.ask',
    title: '对 Agent 说一句',
    group: '系统',
    utterances: ['问助手', '我要提问'],
    run: () => openAgent(),
  },
  {
    id: 'system.palette',
    title: '打开命令面板',
    group: '系统',
    utterances: ['你能做什么', '打开面板'],
    run: () => openPalette(),
  },
  {
    id: 'system.stop',
    title: '停止播放 / 打断',
    group: '安全',
    utterances: ['停', '别念了', '暂停'],
    run: () => {
      stopAllMedia()
      notify('已停止播放与朗读')
    },
  },
  {
    id: 'system.mic',
    title: '麦克风开关',
    group: '安全',
    utterances: ['打开麦克风', '关闭麦克风'],
    run: () => toggleMic(),
  },
  {
    id: 'system.mute',
    title: '静音 / 朗读开关',
    group: '安全',
    utterances: ['静音', '别出声'],
    run: () => toggleSpeak(),
  },
  {
    id: 'system.undo',
    title: '撤销上一步',
    group: '安全',
    utterances: ['撤销', '上一步撤销', '退回去'],
    when: () => canUndo.value,
    run: () => {
      undoLast()
    },
  },
  {
    id: 'system.state',
    title: '现在能做什么（读状态）',
    group: '系统',
    utterances: ['现在到哪了', '还有什么没做'],
    run: () => {
      const hint = canUndo.value ? `；最近一步「${lastUndoLabel.value}」可撤销` : ''
      notify(`当前：${router.currentRoute.value.path}${hint}${ui.speakOn ? '' : '；已静音'}`)
    },
  },
]
