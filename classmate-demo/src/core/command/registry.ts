import { computed, ref } from 'vue'
import { notify } from '@/core/ui'
import type { CommandArgs, CommandDef, Trigger, UndoFn } from './types'

/**
 * 极简命令注册表：
 * - 全局命令一次注册、常驻；页面命令在 setup 里注册、卸挂时注销；
 * - 界面按钮、命令面板、语音（后续）都走 dispatch，保证三条入口行为一致；
 * - 写状态的动作可以返回撤销函数，由右下角「撤销」安全键统一回退。
 */
const byId = new Map<string, CommandDef>()
const commands = ref<CommandDef[]>([])

const undoStack = ref<{ label: string; run: UndoFn }[]>([])
export const canUndo = computed(() => undoStack.value.length > 0)
export const lastUndoLabel = computed(() => undoStack.value[undoStack.value.length - 1]?.label ?? '')

/** 供对话面板判断「这一次执行是否新增了可撤销动作」 */
export function undoDepth() {
  return undoStack.value.length
}

let last = { key: '', at: 0 }

export function register(def: CommandDef): string {
  byId.set(def.id, def)
  commands.value = [...byId.values()]
  return def.id
}

export function unregister(id: string) {
  if (!byId.delete(id)) return
  commands.value = [...byId.values()]
}

export const allCommands = computed(() => commands.value)

export async function dispatch(id: string, args: CommandArgs = {}, trigger: Trigger = 'tap'): Promise<void> {
  const def = byId.get(id)
  if (!def) {
    notify(`未注册的命令：${id}`, 'warn')
    return
  }
  if (def.when && !def.when()) {
    notify(`「${def.title}」现在还不能执行`, 'warn')
    return
  }
  // 语音触发写状态的动作必须落成一次点击确认；本轮没有 ASR，只有面板与按钮会走到这里
  if (trigger === 'voice' && (def.confirm === 'always' || def.confirm === 'voice')) {
    notify(`「${def.title}」会改变学习记录，请点击确认`, 'warn')
    return
  }
  const key = `${id}:${JSON.stringify(args)}`
  const now = Date.now()
  if (key === last.key && now - last.at < 600) return
  last = { key, at: now }

  const undo = await def.run(args)
  if (typeof undo === 'function') {
    undoStack.value.push({ label: def.title, run: undo })
  }
}

export function undoLast(): boolean {
  const entry = undoStack.value.pop()
  if (!entry) {
    notify('没有可以撤销的操作', 'warn')
    return false
  }
  entry.run()
  notify(`已撤销：${entry.label}`)
  return true
}

/** 撤销栈是页面级的：路由切换后清空，避免撤销到已卸载组件里的状态 */
export function clearUndo() {
  undoStack.value = []
}
