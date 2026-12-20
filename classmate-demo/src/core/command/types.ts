/**
 * 命令定义：界面按钮、命令面板、语音（后续接入）三条入口共用同一张表。
 * 这样「按钮文案 / 面板标题 / 语音反馈用词」天然一致，不会各自漂移。
 */

export type Trigger = 'tap' | 'voice' | 'palette' | 'shortcut'

export type CommandArgs = Record<string, unknown>

/** 执行后返回的函数会压入撤销栈，用于回退这一次动作 */
export type UndoFn = () => void

export interface CommandDef {
  id: string
  /** 按钮文案 / 面板标题 / 反馈用词，三者同源 */
  title: string
  /** 语音别名：本轮只登记，供后续 ASR 意图匹配使用 */
  utterances?: string[]
  /** 面板分组 */
  group?: string
  /** 直接复用页面现有的 disabled 条件 */
  when?: () => boolean
  /** voice：语音触发必须点击确认；always：任何触发都视为已确认 */
  confirm?: 'never' | 'voice' | 'always'
  run: (args: CommandArgs) => void | UndoFn | Promise<void | UndoFn>
}
